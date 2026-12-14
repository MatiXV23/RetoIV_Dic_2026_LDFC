CREATE FUNCTION cargo_antes_de_insertar() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.monto_restante := NEW.monto;
  RETURN NEW;
END
$$;

CREATE FUNCTION cargo_antes_de_actualizar() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.unidad <> OLD.unidad AND EXISTS (
    SELECT 1 FROM movimiento m WHERE m.cargo_id = OLD.id AND m.anulacion_fecha IS NULL
  ) THEN
    RAISE EXCEPTION 'El cargo tiene pagos: anulalos antes de cambiar la unidad.' USING ERRCODE = 'check_violation';
  END IF;
  NEW.monto_restante := saldo_cargo(NEW.id, NEW.monto);
  RETURN NEW;
END
$$;

CREATE FUNCTION no_se_borra() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Los registros de % no se borran: anulalos.', TG_TABLE_NAME USING ERRCODE = 'restrict_violation';
END
$$;

CREATE FUNCTION movimiento_antes_de_insertar() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  c cargo%ROWTYPE;
  v_valor numeric;
  v_saldo_pesos numeric;
BEGIN
  NEW.cotizacion := NULL;
  NEW.monto_cancelado := NULL;
  IF NEW.cargo_id IS NULL OR NEW.anulacion_fecha IS NOT NULL THEN
    RETURN NEW;
  END IF;

  SELECT * INTO c FROM cargo WHERE id = NEW.cargo_id FOR UPDATE;
  IF NOT FOUND OR c.anulacion_fecha IS NOT NULL THEN
    RAISE EXCEPTION 'El cargo no existe o está anulado.' USING ERRCODE = 'check_violation';
  END IF;
  IF NEW.tipo <> 'ingreso' THEN
    RAISE EXCEPTION 'Para pagar un cargo registrá un ingreso.' USING ERRCODE = 'check_violation';
  END IF;
  IF NEW.fecha < c.fecha THEN
    RAISE EXCEPTION 'El pago no puede ser anterior al cargo.' USING ERRCODE = 'check_violation';
  END IF;

  v_valor := valor_unidad(c.unidad, NEW.fecha);
  IF v_valor IS NULL THEN
    RAISE EXCEPTION 'No hay valor de la % para esa fecha. Cargalo en Temporada.', c.unidad USING ERRCODE = 'check_violation';
  END IF;

  v_saldo_pesos := round(c.monto_restante * v_valor, 2);
  IF NEW.monto > v_saldo_pesos THEN
    RAISE EXCEPTION 'El pago supera el saldo pendiente del cargo. Revisá el monto.' USING ERRCODE = 'check_violation';
  END IF;

  IF c.unidad = 'UYU' THEN
    NEW.monto_cancelado := NEW.monto;
  ELSE
    NEW.cotizacion := v_valor;
    NEW.monto_cancelado := CASE WHEN NEW.monto >= v_saldo_pesos THEN c.monto_restante ELSE NEW.monto / v_valor END;
  END IF;
  RETURN NEW;
END
$$;

CREATE FUNCTION movimiento_antes_de_actualizar() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF (NEW.tipo, NEW.fecha, NEW.monto, NEW.cargo_id, NEW.cotizacion, NEW.monto_cancelado)
     IS DISTINCT FROM (OLD.tipo, OLD.fecha, OLD.monto, OLD.cargo_id, OLD.cotizacion, OLD.monto_cancelado) THEN
    RAISE EXCEPTION 'El importe de un movimiento no se cambia: anulalo y registrá otro.' USING ERRCODE = 'check_violation';
  END IF;
  IF OLD.anulacion_fecha IS NOT NULL AND NEW.anulacion_fecha IS NULL THEN
    RAISE EXCEPTION 'Un movimiento anulado no se puede restituir: registrá otro.' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END
$$;

CREATE FUNCTION movimiento_actualiza_cargo() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.cargo_id IS NOT NULL THEN
    UPDATE cargo SET monto_restante = saldo_cargo(id, monto) WHERE id = NEW.cargo_id;
  END IF;
  RETURN NULL;
END
$$;

CREATE FUNCTION multa_genera_cargo() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO cargo (equipo_temporada_id, multa_id, concepto, unidad, monto, origen, fecha)
  SELECT s.equipo_temporada_id,
         NEW.sancion_id,
         CASE
           WHEN s.origen = 'multa-rojas' THEN 'Multa por expulsados'
           WHEN s.motivo IS NOT NULL THEN 'Multa: ' || s.motivo
           ELSE 'Multa'
         END,
         NEW.unidad,
         NEW.monto,
         'multa',
         s.fecha
  FROM sancion s
  WHERE s.id = NEW.sancion_id;
  RETURN NULL;
END
$$;

CREATE FUNCTION anular_cargos_del_origen() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_TABLE_NAME = 'multa' THEN
    UPDATE cargo SET anulacion_motivo = 'Se eliminó la multa', anulacion_fecha = now()
    WHERE multa_id = OLD.sancion_id AND anulacion_fecha IS NULL;
  ELSIF TG_TABLE_NAME = 'pase' THEN
    UPDATE cargo SET anulacion_motivo = 'Se eliminó el pase', anulacion_fecha = now()
    WHERE pase_id = OLD.id AND anulacion_fecha IS NULL;
  ELSE
    UPDATE cargo SET anulacion_motivo = 'Se eliminó la inscripción', anulacion_fecha = now()
    WHERE jugador_id = OLD.jugador_id AND equipo_temporada_id = OLD.equipo_temporada_id AND anulacion_fecha IS NULL;
  END IF;
  RETURN OLD;
END
$$;

CREATE TRIGGER cargo_antes_de_insertar BEFORE INSERT ON cargo
  FOR EACH ROW EXECUTE FUNCTION cargo_antes_de_insertar();
CREATE TRIGGER cargo_antes_de_actualizar BEFORE UPDATE ON cargo
  FOR EACH ROW EXECUTE FUNCTION cargo_antes_de_actualizar();
CREATE TRIGGER cargo_no_se_borra BEFORE DELETE ON cargo
  FOR EACH ROW EXECUTE FUNCTION no_se_borra();

CREATE TRIGGER movimiento_antes_de_insertar BEFORE INSERT ON movimiento
  FOR EACH ROW EXECUTE FUNCTION movimiento_antes_de_insertar();
CREATE TRIGGER movimiento_antes_de_actualizar BEFORE UPDATE ON movimiento
  FOR EACH ROW EXECUTE FUNCTION movimiento_antes_de_actualizar();
CREATE TRIGGER movimiento_actualiza_cargo AFTER INSERT OR UPDATE OF anulacion_fecha ON movimiento
  FOR EACH ROW EXECUTE FUNCTION movimiento_actualiza_cargo();
CREATE TRIGGER movimiento_no_se_borra BEFORE DELETE ON movimiento
  FOR EACH ROW EXECUTE FUNCTION no_se_borra();

CREATE TRIGGER multa_genera_cargo AFTER INSERT ON multa
  FOR EACH ROW EXECUTE FUNCTION multa_genera_cargo();
CREATE TRIGGER multa_anula_cargo BEFORE DELETE ON multa
  FOR EACH ROW EXECUTE FUNCTION anular_cargos_del_origen();
CREATE TRIGGER pase_anula_cargo BEFORE DELETE ON pase
  FOR EACH ROW EXECUTE FUNCTION anular_cargos_del_origen();
CREATE TRIGGER inscripcion_anula_cargos BEFORE DELETE ON inscripcion
  FOR EACH ROW EXECUTE FUNCTION anular_cargos_del_origen();
