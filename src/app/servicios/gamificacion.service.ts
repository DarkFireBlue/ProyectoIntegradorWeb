// Se encarga de la lógica de gamificación, como la asignación de XP, niveles y insignias.

import { Injectable } from '@angular/core';
import { Insignia } from '../modelos/insignia.model';
import { Dificultad, OpcionDificultad } from '../modelos/mision.model';
import { MarcoPerfil, ProgresoNivel, Usuario } from '../modelos/usuario.model';

@Injectable({ providedIn: 'root' })
export class GamificacionService {
  readonly appNombre = 'Phonova';
  readonly nivelMaximo = 10;
  readonly precioSuscripcion = 299;
  readonly nivelFoto = 6;
  readonly nivelNombre = 3;
  readonly metaHabito = 21;
  readonly beneficiosPlan = [
    'Misiones con dificultad y XP',
    'Niveles, insignias y racha',
    'Calendario, horas libres y ranking',
    'Marcos de perfil que compras con XP',
    'Recordatorios por correo',
  ];
  // Las imágenes de insignias van en public/insignias/<número>.png; el número es el id de la insignia
  readonly extensionInsignias = 'png';

  // Horas por dificultad: deben coincidir con HORAS_POR_DIFICULTAD del backend
  readonly dificultades: OpcionDificultad[] = [
    { valor: 'facil', etiqueta: 'Fácil', xp: 10, horas: 1 / 6 },
    { valor: 'media', etiqueta: 'Media', xp: 20, horas: 1 },
    { valor: 'dificil', etiqueta: 'Difícil', xp: 30, horas: 3 },
  ];

  readonly categoriasMarco = [
    { id: 'all', nombre: 'Todos (25)' },
    { id: 'niveles', nombre: 'Básicos' },
    { id: 'elementales', nombre: 'Elementales' },
    { id: 'cyberpunk', nombre: 'Cyberpunk' },
    { id: 'realeza', nombre: 'Realeza' },
    { id: 'eventos', nombre: 'Eventos' },
    { id: 'vip', nombre: 'VIP' },
  ] as const;

  readonly marcos: { clave: MarcoPerfil; nombre: string; categoria: string; rareza: string }[] = [
    { clave: 'ninguno', nombre: 'Sin marco', categoria: 'niveles', rareza: 'Base' },
    // Básicos
    { clave: 'bronze', nombre: 'Bronce Iniciado', categoria: 'niveles', rareza: 'Común' },
    { clave: 'silver', nombre: 'Plata Veterano', categoria: 'niveles', rareza: 'Poco Común' },
    { clave: 'gold', nombre: 'Oro Campeón', categoria: 'niveles', rareza: 'Raro' },
    { clave: 'platinum', nombre: 'Platino Élite', categoria: 'niveles', rareza: 'Épico' },
    // Elementales
    { clave: 'solar-flame', nombre: 'Llama Solar', categoria: 'elementales', rareza: 'Épico' },
    { clave: 'glacial-frost', nombre: 'Escarcha Glacial', categoria: 'elementales', rareza: 'Épico' },
    { clave: 'ancient-forest', nombre: 'Bosque Ancestral', categoria: 'elementales', rareza: 'Raro' },
    { clave: 'voltaic-storm', nombre: 'Tormenta Voltaica', categoria: 'elementales', rareza: 'Legendario' },
    // Cyberpunk
    { clave: 'synthwave', nombre: 'Neón Synthwave', categoria: 'cyberpunk', rareza: 'Épico' },
    { clave: 'matrix-circuit', nombre: 'Circuito Matrix', categoria: 'cyberpunk', rareza: 'Raro' },
    { clave: 'holo-prism', nombre: 'Prisma Holográfico', categoria: 'cyberpunk', rareza: 'Legendario' },
    { clave: 'tactical-hud', nombre: 'Radar Táctico HUD', categoria: 'cyberpunk', rareza: 'Épico' },
    // Legendary
    { clave: 'sovereign-crown', nombre: 'Corona Soberana', categoria: 'realeza', rareza: 'Legendario' },
    { clave: 'seraph-wings', nombre: 'Alas de Serafín', categoria: 'realeza', rareza: 'Mítico' },
    { clave: 'imperial-laurel', nombre: 'Laurel Imperial', categoria: 'realeza', rareza: 'Épico' },
    { clave: 'crimson-dragon', nombre: 'Dragón Carmesí', categoria: 'realeza', rareza: 'Legendario' },
    // Estacionales
    { clave: 'galactic-eclipse', nombre: 'Eclipse Galáctico', categoria: 'eventos', rareza: 'Evento' },
    { clave: 'spectral-halloween', nombre: 'Calabaza Espectral', categoria: 'eventos', rareza: 'Otoño' },
    { clave: 'winter-star', nombre: 'Estrella Invernal', categoria: 'eventos', rareza: 'Invierno' },
    { clave: 'sakura-blossom', nombre: 'Pétalos de Sakura', categoria: 'eventos', rareza: 'Primavera' },
    // Suscripción
    { clave: 'vip-diamond', nombre: 'Diamante Phonova Pro', categoria: 'vip', rareza: 'PRO' },
    { clave: 'vip-obsidian', nombre: 'Obsidiana & Oro', categoria: 'vip', rareza: 'VIP' },
    { clave: 'vip-cosmic', nombre: 'Aura Cósmica', categoria: 'vip', rareza: 'Ultra' },
    { clave: 'vip-genesis', nombre: 'Fundador Génesis', categoria: 'vip', rareza: 'Limitado' },
  ];

  readonly estilosTarjeta = [
    { clave: 'card-style-default', nombre: 'Estándar' },
    { clave: 'card-style-cyber', nombre: 'Cyberpunk' },
    { clave: 'card-style-royal', nombre: 'Realeza' },
    { clave: 'card-style-elemental', nombre: 'Elemental' },
    { clave: 'card-style-vip', nombre: 'VIP Cósmico' },
  ] as const;

  imagenInsignia(i: Pick<Insignia, 'id'>): string { return `insignias/${i.id}.${this.extensionInsignias}`; }

  xpDeDificultad(d: Dificultad): number { return this.dificultades.find(x => x.valor === d)?.xp ?? 0; }
  etiquetaDificultad(d: Dificultad): string { return this.dificultades.find(x => x.valor === d)?.etiqueta ?? d; }
  textoTiempoEstimado(horas: number): string { return horas < 1 ? `${Math.round(horas * 60)} min` : `${horas} h`; }

  xpAcumuladaParaNivel(n: number): number { return 50 * n * (n - 1); }
  nivelDesdeXp(xp: number): number { let n = 1; while (n < this.nivelMaximo && xp >= this.xpAcumuladaParaNivel(n + 1)) n++; return n; }

  progreso(u: Pick<Usuario, 'xp'>): ProgresoNivel {
    const xp = Math.max(0, u.xp);
    const nivel = this.nivelDesdeXp(xp);
    const necesaria = nivel >= this.nivelMaximo ? 0 : this.xpAcumuladaParaNivel(nivel + 1) - this.xpAcumuladaParaNivel(nivel);
    const enNivel = xp - this.xpAcumuladaParaNivel(nivel);
    return { nivel, xpEnNivel: enNivel, xpNecesaria: necesaria, xpFaltante: Math.max(0, necesaria - enNivel), porcentaje: necesaria ? Math.min(100, Math.round((enNivel / necesaria) * 100)) : 100 };
  }

  // "Alex Rivera" -> "AR"
  iniciales(nombre: string | null | undefined): string {
    const partes = (nombre ?? '').trim().split(/\s+/).filter(Boolean);
    if (!partes.length) return '?';
    return (partes[0][0] + (partes[1]?.[0] ?? '')).toUpperCase();
  }

  inicial(nombre: string | null | undefined): string {
    return this.iniciales(nombre);
  }

  puedeCambiarFoto(nivel: number): boolean { return nivel >= this.nivelFoto; }
  puedeCambiarNombre(nivel: number): boolean { return nivel >= this.nivelNombre; }
}
