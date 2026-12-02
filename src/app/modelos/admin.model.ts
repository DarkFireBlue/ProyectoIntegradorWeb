//informacion sobre el administrador y las misiones, incluyendo su identificación, nombre, correo electrónico, rol, estado de actividad, suscripción, nivel, experiencia, racha y fecha de creación.

import { Dificultad } from './mision.model';
import { Rol } from './usuario.model';
export interface UsuarioAdmin { id: number; nombre: string; correo: string; rol: Rol; activo: boolean; suscripcionActiva: boolean; nivel: number; xp: number; racha: number; creadoEn: string; }
export interface MisionAdmin { id: number; titulo: string; dificultad: Dificultad; usuarioId: number; usuarioNombre: string; usuarioCorreo: string; creadaEn: string; }
