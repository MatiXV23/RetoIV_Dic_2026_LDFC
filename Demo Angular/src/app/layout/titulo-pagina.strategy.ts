import { Injectable, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { SesionService } from '../core/auth/sesion.service';
import {
  NOMBRE_APP,
  buscarMetaRutaApp,
  buscarMetaRutaPublica,
  tituloDeRuta,
} from './rutas-meta';

@Injectable({ providedIn: 'root' })
export class TituloPaginaStrategy extends TitleStrategy {
  private readonly title = inject(Title);
  private readonly sesion = inject(SesionService);

  override updateTitle(snapshot: RouterStateSnapshot): void {
    const url = snapshot.url;
    if (url.startsWith('/entrar')) {
      this.title.setTitle(`Entrar · ${NOMBRE_APP}`);
      return;
    }
    const publica = buscarMetaRutaPublica(url);
    if (publica) {
      this.title.setTitle(`${publica.titulo} · ${NOMBRE_APP}`);
      return;
    }
    const appRuta = buscarMetaRutaApp(url);
    if (appRuta) {
      this.title.setTitle(`${tituloDeRuta(appRuta, this.sesion.usuario())} · ${NOMBRE_APP}`);
      return;
    }
    this.title.setTitle(NOMBRE_APP);
  }
}
