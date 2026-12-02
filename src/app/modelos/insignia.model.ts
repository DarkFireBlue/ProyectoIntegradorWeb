//insignias que el usuario puede obtener, incluyendo su código, nombre, descripción, icono, estado de desbloqueo, fecha de obtención y progreso hacia la meta.

export interface Insignia {
  id: number;
  codigo: string;
  nombre: string;
  descripcion: string;
  icono: string;
  desbloqueada: boolean;
  fechaObtencion: string | null;
  progreso: number;
  meta: number;
}
