import { Component, effect, inject, input, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icono } from '../icono';
import { TarjetaGyp } from '../tarjeta-gyp';
import { Alumno, Banco, formatoGyp } from '../banco';

type Estado = 'cargando' | 'listo' | 'no-existe' | 'error';

/**
 * Vista del ALUMNO: solo muestra su tarjeta y el saldo total.
 * No tiene botones ni formularios para cambiar nada; además la base de datos
 * solo le permite leer (función ver_tarjeta) y rechaza cualquier escritura.
 */
@Component({
  selector: 'app-mi-tarjeta',
  imports: [RouterLink, Icono, TarjetaGyp],
  template: `
    <main class="vista-alumno">
      <header class="va-cabecera">
        <span class="logo"><app-icono nombre="moneda" /></span>
        <strong>Banco GYP</strong>
      </header>

      @switch (estado()) {
        @case ('cargando') {
          <div class="tarjeta-gyp esqueleto"></div>
          <p class="va-ayuda">Leyendo tu tarjeta…</p>
        }
        @case ('no-existe') {
          <div class="estado-vacio">
            <span class="sello rojo"><app-icono nombre="x" /></span>
            <h1>Tarjeta no registrada</h1>
            <p class="tenue">Esta etiqueta no pertenece a ningún alumno. Pregúntale a tu profesor.</p>
          </div>
        }
        @case ('error') {
          <div class="estado-vacio">
            <span class="sello rojo"><app-icono nombre="alerta" /></span>
            <h1>Sin conexión</h1>
            <p class="tenue">Revisa internet y vuelve a acercar tu tarjeta.</p>
            <button class="btn primario" (click)="cargar()">Reintentar</button>
          </div>
        }
        @case ('listo') {
          <p class="va-saludo">Hola, <b>{{ primerNombre() }}</b> 👋</p>
          <app-tarjeta-gyp [alumno]="alumno()!" />

          <section class="tarjeta va-total" [class.bloqueada]="!alumno()!.activo">
            <small>Tu saldo total</small>
            <strong>{{ gyp(alumno()!.saldo) }}</strong>
            <span class="tenue">GYP Dollars</span>
            @if (!alumno()!.activo) {
              <p class="error">Tu tarjeta está bloqueada. Habla con tu profesor.</p>
            }
          </section>

          <p class="va-ayuda">
            <app-icono nombre="reloj" /> Actualizado {{ hora() }}
            <button class="enlace" (click)="cargar()">Actualizar</button>
          </p>
        }
      }

      <a class="va-profe" [routerLink]="['/login']" [queryParams]="{ volver: '/t/' + codigo() }">¿Eres profesor? Ingresar</a>
    </main>
  `,
})
export class MiTarjeta {
  private banco = inject(Banco);
  protected gyp = formatoGyp;

  readonly codigo = input.required<string>();
  readonly estado = signal<Estado>('cargando');
  readonly alumno = signal<Alumno | null>(null);
  readonly hora = signal('');
  protected primerNombre = () => this.alumno()?.nombre.split(' ')[0] ?? '';

  constructor() {
    effect(() => {
      this.codigo();
      untracked(() => this.cargar());
    });
  }

  async cargar() {
    this.estado.set('cargando');
    try {
      const alumno = await this.banco.verTarjeta(this.codigo());
      this.alumno.set(alumno);
      this.estado.set(alumno ? 'listo' : 'no-existe');
      this.hora.set(new Date().toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' }));
    } catch {
      this.estado.set('error');
    }
  }
}
