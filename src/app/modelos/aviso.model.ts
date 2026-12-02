export interface Aviso {
  id: number;
  tipo: 'exito' | 'error' | 'info';
  mensaje: string;
}
