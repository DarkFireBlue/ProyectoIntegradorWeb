//revisa si el usuario tiene una sesión activa y si tiene permisos para acceder a la sección

import { inject } from '@angular/core';
import { CanActivateFn, Router, ActivatedRouteSnapshot } from '@angular/router';
import { AuthService } from '../app/servicios/auth.service';

// Guardian de permisos y roles: valida contra data['roles']
export const roleGuard: CanActivateFn = (route: ActivatedRouteSnapshot) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const rolesPermitidos = (route.data?.['roles'] as string[]) ?? [];

  if (!authService.estaAutenticado()) {
    return router.createUrlTree(['/acceso']);
  }

  // Si no se especificaron roles o el usuario tiene el rol permitido, permitir acceso
  if (rolesPermitidos.length === 0 || authService.tieneRol(rolesPermitidos)) {
    return true;
  }

  // Si está autenticado pero no tiene permisos para la sección
  return router.createUrlTree(['/']);
};

// Mantener alias por compatibilidad
export const roleguard = roleGuard;
