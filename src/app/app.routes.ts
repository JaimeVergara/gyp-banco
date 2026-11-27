import { inject } from '@angular/core';
import { CanActivateFn, Router, Routes } from '@angular/router';
import { Banco } from './banco';
import { Login } from './paginas/login';
import { Inicio } from './paginas/inicio';
import { Cobrar } from './paginas/cobrar';
import { Alumnos } from './paginas/alumnos';
import { Movimientos } from './paginas/movimientos';
import { MiTarjeta } from './paginas/mi-tarjeta';

// Sin sesión → login, recordando a dónde volver (ej: la tarjeta leída).
const conSesion: CanActivateFn = async (_ruta, estado) => {
  const router = inject(Router);
  if (await inject(Banco).haySesion()) return true;
  return router.createUrlTree(['/login'], { queryParams: { volver: estado.url } });
};

// La etiqueta abre …/#/t/CODIGO. Profesor con sesión → pantalla para dar/cobrar.
// Cualquier otra persona (el alumno) → su tarjeta en solo lectura.
const tarjetaSegunSesion: CanActivateFn = async (ruta) => {
  const router = inject(Router); // inject() debe ir antes de cualquier await
  if (await inject(Banco).haySesion()) return true;
  return router.createUrlTree(['/mi', ruta.paramMap.get('codigo')]);
};

export const routes: Routes = [
  { path: 'login', component: Login },
  { path: '', component: Inicio, canActivate: [conSesion] },
  { path: 't/:codigo', component: Cobrar, canActivate: [tarjetaSegunSesion] },
  { path: 'mi/:codigo', component: MiTarjeta },
  { path: 'alumnos', component: Alumnos, canActivate: [conSesion] },
  { path: 'movimientos', component: Movimientos, canActivate: [conSesion] },
  {
    path: 'escanear',
    loadComponent: () => import('./paginas/escanear').then((m) => m.Escanear),
    canActivate: [conSesion],
  },
  { path: '**', redirectTo: '' },
];
