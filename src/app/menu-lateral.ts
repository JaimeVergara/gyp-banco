import { Component, inject, Injectable, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter, map } from 'rxjs';
import { Icono } from './icono';
import { Banco } from './banco';

/** Estado del menú (abierto/cerrado) compartido entre la barra y el menú. */
@Injectable({ providedIn: 'root' })
export class Menu {
  readonly abierto = signal(false);
  alternar() {
    this.abierto.update((v) => !v);
  }
  cerrar() {
    this.abierto.set(false);
  }
}

/** Pantallas sin menú: login y la vista del alumno. */
export function rutaConMenu(url: string): boolean {
  const ruta = url.split('?')[0].replace(/^\/?#?/, '/');
  return !ruta.startsWith('/login') && !ruta.startsWith('/mi/');
}

@Component({
  selector: 'app-menu-lateral',
  imports: [RouterLink, RouterLinkActive, Icono],
  host: { '(document:keydown.escape)': 'menu.cerrar()' },
  template: `
    <div class="menu-fondo" [class.visible]="menu.abierto()" (click)="menu.cerrar()" aria-hidden="true"></div>
    <nav class="menu-lateral" [class.abierto]="menu.abierto()" aria-label="Menú principal">
      <div class="menu-cabecera">
        <span class="logo"><app-icono nombre="moneda" /></span>
        <div class="menu-cuenta">
          <strong>Banco GYP</strong>
          <span>{{ banco.usuario() }}</span>
        </div>
        <button class="icono-btn menu-cerrar" (click)="menu.cerrar()" aria-label="Cerrar menú">
          <app-icono nombre="x" />
        </button>
      </div>

      <div class="menu-cuerpo">
        <a class="menu-item" routerLink="/" routerLinkActive="activo" [routerLinkActiveOptions]="{ exact: true }" (click)="menu.cerrar()">
          <app-icono nombre="inicio" /> Inicio
        </a>

        <p class="menu-seccion">Dar GYP Dollars</p>
        <div class="menu-item info">
          <app-icono nombre="nfc" />
          <div>
            <span>Tarjeta NFC</span>
            <small>Acerca el teléfono a la tarjeta y toca el aviso</small>
          </div>
        </div>
        <a class="menu-item" routerLink="/escanear" routerLinkActive="activo" (click)="menu.cerrar()">
          <app-icono nombre="qr" />
          <div>
            <span>Escanear QR</span>
            <small>Para teléfonos sin NFC</small>
          </div>
        </a>

        <p class="menu-seccion">Administrar</p>
        <a class="menu-item" routerLink="/alumnos" routerLinkActive="activo" (click)="menu.cerrar()">
          <app-icono nombre="personas" />
          <div>
            <span>Alumnos y tarjetas</span>
            <small>Agregar, URL NFC, QR, reponer</small>
          </div>
        </a>
        <a class="menu-item" routerLink="/movimientos" routerLinkActive="activo" (click)="menu.cerrar()">
          <app-icono nombre="lista" />
          <div>
            <span>Movimientos</span>
            <small>Historial de abonos y cargos</small>
          </div>
        </a>
      </div>

      <div class="menu-pie">
        @if (banco.demo()) {
          <span class="insignia demo">Modo demo</span>
        }
        <button class="menu-item salir" (click)="salir()"><app-icono nombre="salir" /> Cerrar sesión</button>
      </div>
    </nav>
  `,
})
export class MenuLateral {
  protected banco = inject(Banco);
  protected menu = inject(Menu);
  private router = inject(Router);

  constructor() {
    // Al navegar (ej: leer una tarjeta) el menú se cierra solo.
    this.router.events.pipe(filter((e) => e instanceof NavigationEnd)).subscribe(() => this.menu.cerrar());
  }

  async salir() {
    this.menu.cerrar();
    await this.banco.salir();
    this.router.navigateByUrl('/login');
  }
}

/** Señal con la URL actual, para saber si se muestra el menú. */
export function urlActual() {
  const router = inject(Router);
  return toSignal(
    router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
    ),
    { initialValue: '/login' } // sin menú hasta terminar la primera navegación,
  );
}

