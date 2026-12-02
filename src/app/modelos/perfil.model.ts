//informacion sobre el perfil del usuario, incluyendo su información personal, estadísticas y logros.

import { Insignia } from './insignia.model';
import { Estadisticas, Usuario } from './usuario.model';
export interface PerfilCompleto { usuario: Usuario; estadisticas: Estadisticas; insignias: Insignia[]; }
