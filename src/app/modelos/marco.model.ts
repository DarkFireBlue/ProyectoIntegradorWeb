// Catálogo de marcos que se compran con XP

import { MarcoPerfil, Usuario } from './usuario.model';

export interface MarcoCatalogo {
  clave: MarcoPerfil; nombre: string; categoria: string; rareza: string; costo: number;
  comprado: boolean; equipado: boolean; puedeComprar: boolean; nivelTrasCompra: number | null; bajaNivel: boolean;
}
export interface CatalogoMarcos { xp: number; nivel: number; equipado: MarcoPerfil; marcos: MarcoCatalogo[]; }
export interface ResultadoCompraMarco {
  marco: MarcoPerfil; costo: number; nivelAnterior: number; nivelNuevo: number; bajoNivel: boolean; usuario: Usuario;
}
