//informacion sobre el usuario, incluyendo su perfil, progreso, estadísticas y suscripción.

export type Rol = 'usuario' | 'admin';

export interface Usuario {
  id: number;
  nombre: string;
  correo: string;
  rol: Rol;
  activo: boolean;
  foto: string | null;
  marco: MarcoPerfil;
  xp: number;
  nivel: number;
  racha: number;
  suscripcionActiva: boolean;
}

export interface DatosPerfil {
  nombre: string;
  foto: string | null;
  marco: MarcoPerfil;
}

export type MarcoPerfil =
  | 'ninguno'
  | 'bronce' | 'plata' | 'oro' | 'esmeralda' | 'cafe' | 'llama'
  | 'bronze' | 'silver' | 'gold' | 'platinum'
  | 'solar-flame' | 'glacial-frost' | 'ancient-forest' | 'voltaic-storm'
  | 'synthwave' | 'matrix-circuit' | 'holo-prism' | 'tactical-hud'
  | 'sovereign-crown' | 'seraph-wings' | 'imperial-laurel' | 'crimson-dragon'
  | 'galactic-eclipse' | 'spectral-halloween' | 'winter-star' | 'sakura-blossom'
  | 'vip-diamond' | 'vip-obsidian' | 'vip-cosmic' | 'vip-genesis';

export interface ProgresoNivel {
  nivel: number;
  xpEnNivel: number;
  xpNecesaria: number;
  xpFaltante: number;
  porcentaje: number;
}

export interface Estadisticas {
  misionesCompletadas: number;
  diasCumplidos: number;
  rachaMax: number;
  xpTotal: number;
}
