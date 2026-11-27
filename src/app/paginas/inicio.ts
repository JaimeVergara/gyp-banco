import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Barra } from '../barra';
import { ListaMovimientos } from '../lista-movimientos';
import { Alumno, Banco, formatoGyp, iniciales, Movimiento, Resumen, tono } from '../banco';

@Component({
  selector: 'app-inicio',
  imports: [RouterLink, Barra, ListaMovimientos],
  template: `
    <app-barra titulo="Banco GYP" [subtitulo]="banco.usuario()" />
    <main class="contenido">
      <section class="hero">
        <small>GYP Dollars en circulación</small>
        <strong>{{ resumen() ? gyp(resumen()!.circulacion) : '—' }}</strong>
        <div class="hero-datos">
          <span><b>{{ resumen()?.alumnos ?? '–' }}</b> alumnos</span>
          <span><b>+{{ resumen()?.entregadoHoy ?? 0 }}</b> entregados hoy</span>
          <span><b>{{ resumen()?.movimientosHoy ?? '–' }}</b> movimientos hoy</span>
        </div>
      </section>
      @if (error()) {
        <p class="error">{{ error() }}</p>
      }

      @if (top().length) {
        <h2 class="seccion">Top ahorradores</h2>
        <ol class="ranking tarjeta">
          @for (a of top(); track a.id; let i = $index) {
            <li>
              <a [routerLink]="['/t', a.codigo]">
                <span class="puesto" [class.oro]="i === 0">{{ i + 1 }}</span>
                <span class="avatar chico" [style.--h]="tono(a.codigo)">{{ iniciales(a.nombre) }}</span>
                <span class="ranking-nombre">{{ a.nombre }}<small class="tenue">{{ a.curso }}</small></span>
                <strong>{{ gyp(a.saldo) }}</strong>
              </a>
            </li>
          }
        </ol>
      }

      <h2 class="seccion">Últimos movimientos</h2>
      <app-lista-movimientos [movimientos]="recientes()" />
    </main>
  `,
})
export class Inicio implements OnInit {
  protected banco = inject(Banco);
  protected gyp = formatoGyp;
  protected iniciales = iniciales;
  protected tono = tono;

  readonly resumen = signal<Resumen | null>(null);
  readonly alumnos = signal<Alumno[]>([]);
  readonly recientes = signal<Movimiento[]>([]);
  readonly error = signal('');
  readonly top = computed(() =>
    this.alumnos()
      .filter((a) => a.activo && a.saldo > 0)
      .sort((a, b) => b.saldo - a.saldo)
      .slice(0, 5),
  );

  async ngOnInit() {
    try {
      const [resumen, alumnos, recientes] = await Promise.all([
        this.banco.resumen(),
        this.banco.listarAlumnos(),
        this.banco.movimientos({ limite: 5 }),
      ]);
      this.resumen.set(resumen);
      this.alumnos.set(alumnos);
      this.recientes.set(recientes);
    } catch (e) {
      this.error.set(`No se pudieron cargar los datos: ${(e as Error).message}`);
    }
  }
}
