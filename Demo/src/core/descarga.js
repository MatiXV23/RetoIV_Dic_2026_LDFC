/** Descarga de archivos generados en el navegador. */

/**
 * Descarga un PDF. El nombre del archivo se arma con las partes: `["Planilla", "La Mecánica"]` → `planilla-la-mecanica.pdf`.
 * @param {Uint8Array} pdf
 * @param {(string | number)[]} partesNombre
 */
export function descargarPdf(pdf, partesNombre) {
  const nombre = partesNombre
    .join("-")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const url = URL.createObjectURL(new Blob([pdf], { type: "application/pdf" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `${nombre}.pdf`;
  link.click();
  // Se libera después, para no cortar la descarga.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
