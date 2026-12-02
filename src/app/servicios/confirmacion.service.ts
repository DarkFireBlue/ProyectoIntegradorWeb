// Ventana de confirmación compartida (eliminar, cancelar suscripción, activar/desactivar cuenta)
import { Injectable, inject, signal } from '@angular/core';
import { Confirmacion } from '../modelos/confirmacion.model';
import { mensajeDeError } from './errores';
import { FeedbackService } from './feedback.service';

@Injectable({ providedIn: 'root' })
export class ConfirmacionService {
  private readonly feedback = inject(FeedbackService);
  readonly actual = signal<Confirmacion | null>(null);
  readonly procesando = signal(false);
  readonly motivo = signal('');

  pedir(c: Confirmacion): void { this.motivo.set(''); this.actual.set(c); }

  ejecutar(): void {
    const c = this.actual();
    if (!c || this.procesando()) return;
    this.procesando.set(true);
    c.accion();
  }

  cerrar(): void {
    this.procesando.set(false);
    this.actual.set(null);
  }

  fallo(e: unknown, defecto: string): void {
    this.feedback.error(mensajeDeError(e, defecto));
    this.cerrar();
  }
}
