// Catálogo de marcos, compatibilidad con marcos antiguos y búsqueda por clave.
const COSTO_POR_RAREZA = {
    'Común': 150, 'Poco Común': 300, 'Raro': 600, 'Épico': 1000, 'Legendario': 1800, 'Mítico': 2500,
    'Evento': 900, 'Otoño': 900, 'Invierno': 900, 'Primavera': 900,
    'PRO': 2000, 'VIP': 2500, 'Ultra': 3200, 'Limitado': 4000
};

const baseMarcos = [
    ['bronze', 'Bronce Iniciado', 'niveles', 'Común'],
    ['silver', 'Plata Veterano', 'niveles', 'Poco Común'],
    ['gold', 'Oro Campeón', 'niveles', 'Raro'],
    ['platinum', 'Platino Élite', 'niveles', 'Épico'],
    ['solar-flame', 'Llama Solar', 'elementales', 'Épico'],
    ['glacial-frost', 'Escarcha Glacial', 'elementales', 'Épico'],
    ['ancient-forest', 'Bosque Ancestral', 'elementales', 'Raro'],
    ['voltaic-storm', 'Tormenta Voltaica', 'elementales', 'Legendario'],
    ['synthwave', 'Neón Synthwave', 'cyberpunk', 'Épico'],
    ['matrix-circuit', 'Circuito Matrix', 'cyberpunk', 'Raro'],
    ['holo-prism', 'Prisma Holográfico', 'cyberpunk', 'Legendario'],
    ['tactical-hud', 'Radar Táctico HUD', 'cyberpunk', 'Épico'],
    ['sovereign-crown', 'Corona Soberana', 'realeza', 'Legendario'],
    ['seraph-wings', 'Alas de Serafín', 'realeza', 'Mítico'],
    ['imperial-laurel', 'Laurel Imperial', 'realeza', 'Épico'],
    ['crimson-dragon', 'Dragón Carmesí', 'realeza', 'Legendario'],
    ['galactic-eclipse', 'Eclipse Galáctico', 'eventos', 'Evento'],
    ['spectral-halloween', 'Calabaza Espectral', 'eventos', 'Otoño'],
    ['winter-star', 'Estrella Invernal', 'eventos', 'Invierno'],
    ['sakura-blossom', 'Pétalos de Sakura', 'eventos', 'Primavera'],
    ['vip-diamond', 'Diamante Phonova Pro', 'vip', 'PRO'],
    ['vip-obsidian', 'Obsidiana & Oro', 'vip', 'VIP'],
    ['vip-cosmic', 'Aura Cósmica', 'vip', 'Ultra'],
    ['vip-genesis', 'Fundador Génesis', 'vip', 'Limitado']
];

const CATALOGO = baseMarcos.map(([clave, nombre, categoria, rareza]) => ({
    clave, nombre, categoria, rareza, costo: COSTO_POR_RAREZA[rareza]
}));

const LEGADO = ['bronce', 'plata', 'oro', 'esmeralda', 'cafe', 'llama'];
const porClave = clave => CATALOGO.find(m => m.clave === clave) || null;

module.exports = { CATALOGO, LEGADO, porClave };
