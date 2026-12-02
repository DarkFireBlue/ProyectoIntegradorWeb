// Shell de la aplicación: barra superior, router-outlet y ventanas compartidas (confirmación, legales, avisos)
import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { AuthService } from './servicios/auth.service';
import { ConfirmacionService } from './servicios/confirmacion.service';
import { FeedbackService } from './servicios/feedback.service';
import { GamificacionService } from './servicios/gamificacion.service';
import { LegalService } from './servicios/legal.service';
import { MarcoService } from './servicios/marco.service';

// Rutas sin barra: la informativa y el acceso traen su propio encabezado
const SIN_BARRA = ['/', '/acceso', '/restablecer'];

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrl: './app.css',
  host: { '(document:keydown.escape)': 'escape()' },
})
export class App {
  private readonly router = inject(Router);
  protected readonly auth = inject(AuthService);
  protected readonly legal = inject(LegalService);
  protected readonly feedback = inject(FeedbackService);
  protected readonly confirmar = inject(ConfirmacionService);
  protected readonly juego = inject(GamificacionService);
  protected readonly marcos = inject(MarcoService);

  protected readonly usuario = this.auth.usuario;
  private readonly ruta = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map(e => e.urlAfterRedirects.split('?')[0]),
    ),
    { initialValue: this.router.url.split('?')[0] },
  );
  protected readonly conBarra = computed(() => this.auth.autenticado() && !SIN_BARRA.includes(this.ruta()));
  protected readonly mostrarPieLegal = computed(() => this.ruta() !== '/suscripcion');

  protected readonly iniciales = computed(() => this.juego.iniciales(this.usuario()?.nombre));
  protected readonly nombreCorto = computed(() => {
    const partes = (this.usuario()?.nombre ?? '').trim().split(/\s+/).filter(Boolean);
    return partes.length > 1 ? `${partes[0]} ${partes[1][0]}.` : (partes[0] ?? '');
  });
  protected readonly menu = computed(() => this.auth.esAdmin()
    ? [
        { ruta: '/perfil', etiqueta: 'Perfil' },
        { ruta: '/ranking', etiqueta: 'Ranking' },
        { ruta: '/admin', etiqueta: 'Administración' },
      ]
    : [
        { ruta: '/tablero', etiqueta: 'Tablero' },
        { ruta: '/calendario', etiqueta: 'Calendario' },
        { ruta: '/perfil', etiqueta: 'Perfil' },
        { ruta: '/ranking', etiqueta: 'Ranking' },
      ]);

  protected cerrarSesion(): void {
    this.auth.cerrarSesion();
    this.router.navigateByUrl('/');
  }

  // Escape cierra lo que esté abierto, de arriba hacia abajo
  protected escape(): void {
    if (this.legal.documentoActivo()) this.legal.cerrar();
    else if (this.confirmar.actual()) this.confirmar.cerrar();
    else {
      const avisos = this.feedback.avisos();
      const ultimoAviso = avisos[avisos.length - 1];
      if (ultimoAviso) this.feedback.descartar(ultimoAviso.id);
    }
  }
}
