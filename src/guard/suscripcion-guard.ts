// Revisa que haya suscripción activa; si no, regresa a la informativa para decidir si paga
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../app/servicios/auth.service';
export const suscripcionGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.tieneAcceso() ? true : inject(Router).createUrlTree(['/']);
};
