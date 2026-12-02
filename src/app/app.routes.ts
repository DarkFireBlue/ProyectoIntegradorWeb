// Rutas: informativa pública, acceso, suscripción y módulos protegidos por guards
import { Routes } from '@angular/router';
import { Informativa } from './componentes/pagina/informativa/informativa';
import { Sesion } from './componentes/sesion/sesion';
import { Suscripcion } from './componentes/pagina/subscripcion/subscripcion';
import { Tablero } from './componentes/tablero/tablero';
import { Perfil } from './componentes/pagina/perfil/perfil';
import { Ranking } from './componentes/pagina/rankeo/rankeo';
import { Calendario } from './componentes/pagina/calendario/calendario';
import { Admin } from './componentes/pagina/admin/admin';
import { authGuard } from '../guard/auth-guard';
import { roleGuard } from '../guard/role-guard';
import { suscripcionGuard } from '../guard/suscripcion-guard';

export const routes: Routes = [
  { path: '', component: Informativa, title: 'Phonova' },
  { path: 'acceso', component: Sesion, title: 'Iniciar sesión' },
  { path: 'login', redirectTo: 'acceso' },
  { path: 'restablecer', component: Sesion, title: 'Restablecer contraseña' },
  {
    path: 'suscripcion',
    component: Suscripcion,
    canActivate: [authGuard],
    title: 'Suscripción'
  },
  {
    path: 'tablero',
    component: Tablero,
    canActivate: [authGuard, suscripcionGuard],
    title: 'Tablero de misiones'
  },
  {
    path: 'perfil',
    component: Perfil,
    canActivate: [authGuard, suscripcionGuard],
    title: 'Perfil e insignias'
  },
  {
    path: 'ranking',
    component: Ranking,
    canActivate: [authGuard, suscripcionGuard],
    title: 'Ranking'
  },
  {
    path: 'calendario',
    component: Calendario,
    canActivate: [authGuard, suscripcionGuard],
    title: 'Calendario'
  },
  {
    path: 'admin',
    component: Admin,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['admin'] },
    title: 'Panel de administración'
  },
  { path: '**', redirectTo: '' }
];
