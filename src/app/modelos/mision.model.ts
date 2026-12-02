//informacion sobre las misiones del usuario, incluyendo su estado, dificultad, experiencia y hábitos.

import { Insignia } from './insignia.model';
import { PlanHoras } from './horas.model';
import { Usuario } from './usuario.model';

export type Dificultad = 'facil' | 'media' | 'dificil';
export interface OpcionDificultad { valor: Dificultad; etiqueta: string; xp: number; horas: number; }
export interface Mision {
  id: number; titulo: string; descripcion: string | null; dificultad: Dificultad;
  xp: number; completadaHoy: boolean; creadaEn: string;
  horasEstimadas?: number; rachaHabito?: number; mejorRacha?: number; habitoFormado?: boolean;
}
export interface MisionForm { titulo: string; descripcion: string | null; dificultad: Dificultad; }
export interface MisionEditForm { titulo: string; descripcion: string | null; }
export interface ResultadoCompletar {
  mision: Mision; xpGanada: number; usuario: Usuario; subioNivel: boolean;
  rachaIncrementada: boolean; insigniasNuevas: Insignia[]; habitoFormado?: boolean;
  nivelAnterior?: number; nivelNuevo?: number; rachaActual?: number; plan?: PlanHoras;
}
