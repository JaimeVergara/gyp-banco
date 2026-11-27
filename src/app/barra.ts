import { Component, inject, input } from '@angular/core';
import { Icono } from './icono';
import { Banco } from './banco';
import { Menu } from './menu-lateral';

@Component({
  selector: 'app-barra',
  imports: [Icono],
  template: `
    <header class="barra">
      <button class="icono-btn menu-btn" (click)="menu.alternar()" aria-label="Abrir menú" [attr.aria-expanded]="menu.abierto()">
        <app-icono nombre="menu" />
      </button>
      <div class="barra-titulo">
        <strong>{{ titulo() }}</strong>
        @if (subtitulo()) {
          <span>{{ subtitulo() }}</span>
        }
      </div>
      @if (banco.demo()) {
        <span class="insignia demo">Demo</span>
      }
    </header>
  `,
})
export class Barra {
  protected banco = inject(Banco);
  protected menu = inject(Menu);

  readonly titulo = input.required<string>();
  readonly subtitulo = input<string | null>();
}
