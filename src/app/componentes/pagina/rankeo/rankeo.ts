// Ranking de personas por nivel y XP, con la posición del usuario
import { DecimalPipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { PerfilPublicoRanking, PosicionRanking, RespuestaRanking } from '../../../modelos/ranking.model';
import { mensajeDeError } from '../../../servicios/errores';
import { GamificacionService } from '../../../servicios/gamificacion.service';
import { MarcoService } from '../../../servicios/marco.service';
import { RankingService } from '../../../servicios/ranking.service';

@Component({
  selector: 'app-ranking',
  imports: [DecimalPipe],
  templateUrl: './rankeo.html',
  styleUrl: './rankeo.css',
  host: { '(document:keydown.escape)': 'cerrarPerfil()' },
})
export class Ranking implements OnInit {
  private readonly rankingService = inject(RankingService);
  protected readonly juego = inject(GamificacionService);
  protected readonly marcos = inject(MarcoService);

  protected readonly ranking = signal<RespuestaRanking | null>(null);
  protected readonly cargandoRanking = signal(false);
  protected readonly errorRanking = signal('');
  protected readonly modalPerfil = signal(false);
  protected readonly cargandoPerfil = signal(false);
  protected readonly errorPerfil = signal('');
  protected readonly perfilPublico = signal<PerfilPublicoRanking | null>(null);
  private solicitudPerfil = 0;
  protected readonly miFila = computed(() => this.ranking()?.posiciones.find(p => p.esYo) ?? null);
  protected readonly xpParaSubir = computed(() => {
    const yo = this.miFila();
    if (!yo || yo.posicion <= 1) return null;
    const arriba = this.ranking()?.posiciones.find(p => p.posicion === yo.posicion - 1);
    return arriba ? Math.max(0, arriba.xp - yo.xp) : null;
  });

  protected cargarRanking(): void {
    this.cargandoRanking.set(true);
    this.errorRanking.set('');
    this.rankingService.obtener().subscribe({
      next: r => { this.ranking.set(r); this.cargandoRanking.set(false); },
      error: e => {
        this.errorRanking.set(mensajeDeError(e, 'No se pudo cargar el ranking.'));
        this.cargandoRanking.set(false);
      },
    });
  }

  protected abrirPerfil(persona: PosicionRanking): void {
    const solicitud = ++this.solicitudPerfil;
    this.modalPerfil.set(true);
    this.cargandoPerfil.set(true);
    this.errorPerfil.set('');
    this.perfilPublico.set(null);
    this.rankingService.perfil(persona.id).subscribe({
      next: perfil => {
        if (solicitud !== this.solicitudPerfil) return;
        this.perfilPublico.set(perfil);
        this.cargandoPerfil.set(false);
      },
      error: e => {
        if (solicitud !== this.solicitudPerfil) return;
        this.errorPerfil.set(mensajeDeError(e, 'No se pudo cargar el perfil.'));
        this.cargandoPerfil.set(false);
      },
    });
  }

  protected cerrarPerfil(): void {
    this.solicitudPerfil++;
    this.modalPerfil.set(false);
    this.cargandoPerfil.set(false);
  }

  ngOnInit(): void {
    this.cargarRanking();
  }
}
