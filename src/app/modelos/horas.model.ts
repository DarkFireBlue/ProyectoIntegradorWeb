// Plan de horas del día para la gráfica de pastel (horas libres vs. misiones)

export type ClaveSegmento = 'completadas' | 'pendientes' | 'libre';
export interface SegmentoHoras { clave: ClaveSegmento; horas: number; }
export interface MisionPendienteHoras { id: number; titulo: string; dificultad: string; horas: number; }
export interface PlanHoras {
  fecha: string; definido: boolean; horasLibres: number;
  horasCompletadas: number; horasPendientes: number; horasSobrantes: number; horasExceso: number;
  diaCompleto: boolean; completoAntes: boolean; misionesCompletadas: number; misionesPendientes: MisionPendienteHoras[];
  segmentos: SegmentoHoras[];
}
