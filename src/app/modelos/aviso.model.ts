//informacion de los avisos que se muestran en la aplicacion

export interface Aviso {
  id: number;
  tipo: 'exito' | 'error' | 'info';
  mensaje: string;
}
