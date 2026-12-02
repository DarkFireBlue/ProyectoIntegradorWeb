//informacion de las confirmaciones que se muestran en la aplicacion

export interface Confirmacion {
  titulo: string;
  texto: string;
  boton: string;
  peligro: boolean;
  motivo?: boolean;
  accion: () => void;
}
