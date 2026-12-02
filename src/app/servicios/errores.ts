//Muestra los errores de la API de manera amigable para el usuario. 

import { HttpErrorResponse } from '@angular/common/http';
export function mensajeDeError(error: unknown, defecto = 'Ocurrió un error. Inténtalo de nuevo.'): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) return 'No se pudo conectar con el servidor. Revisa tu conexión.';
    return error.error?.mensaje || defecto;
  }
  return defecto;
}
