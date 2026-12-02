// Muestra mensajes de feedback al usuario acerca de sus acciones y el estado de la aplicación.

import { Injectable, signal } from '@angular/core';
import { Aviso } from '../modelos/aviso.model';
import { ResultadoCompletar } from '../modelos/mision.model';

@Injectable({ providedIn: 'root' })
export class FeedbackService {
  readonly avisos = signal<Aviso[]>([]);
  private id = 0;

  exito(texto: string): void { this.agregar('exito', texto); }
  error(texto: string): void { this.agregar('error', texto); }
  info(texto: string): void { this.agregar('info', texto); }
  procesarCompletado(resultado: ResultadoCompletar): void {
    this.exito(`Misión completada: +${resultado.xpGanada} XP`);
    if (resultado.subioNivel) this.info(`¡Subiste al nivel ${resultado.usuario.nivel}!`);
    if (resultado.rachaIncrementada) this.info(`Racha de ${resultado.usuario.racha} días`);
    for (const insignia of resultado.insigniasNuevas) {
      this.info(`Nueva insignia: ${insignia.nombre}`);
    }
  }
  descartar(id: number): void { this.avisos.update(a => a.filter(x => x.id !== id)); }

  private agregar(tipo: Aviso['tipo'], mensaje: string): void {
    const id = ++this.id;
    this.avisos.update(a => [...a, { id, tipo, mensaje }]);
    setTimeout(() => this.descartar(id), 5000);
  }
}
