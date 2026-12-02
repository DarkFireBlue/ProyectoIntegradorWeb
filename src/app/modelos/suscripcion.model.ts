//informacion sobre la suscripción del usuario, incluyendo su estado, precio, moneda y fechas de inicio y fin.

import { Usuario } from './usuario.model';
export type EstadoSuscripcion = 'sin_suscripcion' | 'pendiente' | 'activa' | 'cancelada' | 'vencida';
export interface Suscripcion { estado: EstadoSuscripcion; precio: number; moneda: string; fechaInicio: string | null; fechaFin: string | null; }
export interface SolicitudOrden { urlRetorno: string; urlCancelacion: string; }
export interface OrdenPago { id: string; urlAprobacion: string; }
export interface ResultadoPago { estado: string; mensaje: string; usuario: Usuario; }
