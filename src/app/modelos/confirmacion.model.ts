export interface Confirmacion {
  titulo: string;
  texto: string;
  boton: string;
  peligro: boolean;
  motivo?: boolean;
  accion: () => void;
}
