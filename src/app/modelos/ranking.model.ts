//informacion sobre el ranking de usuarios, incluyendo sus posiciones, puntajes y estadísticas.

import { MarcoPerfil } from './usuario.model';

export interface PosicionRanking { id: number; posicion: number; nombre: string; nivel: number; xp: number; esYo: boolean; }
export interface RespuestaRanking { posiciones: PosicionRanking[]; miPosicion: number | null; totalUsuarios: number; }
export interface PerfilPublicoRanking {
  id: number;
  nombre: string;
  foto: string | null;
  marco: MarcoPerfil;
  nivel: number;
  xp: number;
  racha: number;
  insignias: { id: number; nombre: string; descripcion: string }[];
}
