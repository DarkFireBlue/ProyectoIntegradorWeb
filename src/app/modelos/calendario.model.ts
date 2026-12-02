//informacion sobre el calendario del usuario, incluyendo los días, eventos y rachas de cumplimiento.

export interface CeldaCalendario { fecha: string | null; dia: number | null; cumplido: boolean; total: number; maximo: number; hoy: boolean; horasLibres?: number; }
export interface RespuestaCalendario { anio: number; mes: number; dias: { fecha: string; total: number; maximo: number }[]; rachaActual?: number; rachaMax?: number; horasLibres?: { fecha: string; horas: number }[]; }
export interface EstadoGoogleCalendar { conectado: boolean; correoGoogle: string | null; }
export interface ResultadoSincronizacion { eventosCreados: number; }
