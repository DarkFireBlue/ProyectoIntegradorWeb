// Agrega el token JWT. Si el servidor responde 401 se cierra la sesión; si responde 402 (sin suscripción)
// se marca la suscripción como inactiva y la app muestra sola la pantalla de pago.

import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { API_URL } from './api-url';
import { AuthService } from './auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const token = auth.obtenerToken();
  const tokenDeLaPeticion = token;
  const request = token && req.url.startsWith(API_URL)
    ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : req;

  return next(request).pipe(
    catchError((error: HttpErrorResponse) => {
      const esInicioOSesionNueva = req.url.endsWith('/sesion/login') || req.url.endsWith('/sesion/registro');
      const mismaSesion = tokenDeLaPeticion === auth.obtenerToken();
      if (error.status === 401 && !esInicioOSesionNueva && mismaSesion) auth.cerrarSesion();
      if (error.status === 402) auth.usuario.update(u => (u ? { ...u, suscripcionActiva: false } : u));
      return throwError(() => error);
    }),
  );
};
