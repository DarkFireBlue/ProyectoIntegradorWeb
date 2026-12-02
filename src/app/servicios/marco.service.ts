// Servicio para manejar la lógica del marco del perfil, que se utiliza para determinar la clase CSS correspondiente al marco seleccionado por el usuario.

import { Injectable } from '@angular/core';
import { MarcoPerfil } from '../modelos/usuario.model';

const LEGACY_MAP: Partial<Record<MarcoPerfil, string>> = {
  ninguno: 'none',
  bronce: 'bronze',
  plata: 'silver',
  oro: 'gold',
  llama: 'solar-flame',
  esmeralda: 'ancient-forest',
  cafe: 'bronze',
};

@Injectable({ providedIn: 'root' })
export class MarcoService {
  claseMarco(marco: MarcoPerfil): string {
    const id = LEGACY_MAP[marco] ?? marco;
    return `frame-${id === 'ninguno' ? 'none' : id}`;
  }
}
