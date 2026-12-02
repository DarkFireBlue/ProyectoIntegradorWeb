// Página informativa: presenta la app, el plan y al equipo; es el punto de partida y a donde se regresa para decidir si se paga
import { Component, DestroyRef, ElementRef, afterNextRender, computed, inject, viewChild } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../servicios/auth.service';
import { GamificacionService } from '../../../servicios/gamificacion.service';
import { LegalService } from '../../../servicios/legal.service';

interface Orbe { x: number; y: number; r: number; vy: number; fase: number; texto: string; }

@Component({
  selector: 'app-informativa',
  imports: [RouterLink],
  templateUrl: './informativa.html',
  styleUrl: './informativa.css',
})
export class Informativa {
  private readonly router = inject(Router);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly destruir = inject(DestroyRef);
  private readonly lienzo = viewChild<ElementRef<HTMLCanvasElement>>('lienzo');
  protected readonly auth = inject(AuthService);
  protected readonly legal = inject(LegalService);
  protected readonly juego = inject(GamificacionService);

  protected readonly equipo = { nombre: 'Equipo Phonova', correo: 'Phonova@org.mx' };
  protected readonly pasos = [
    { titulo: 'Crea tus misiones', texto: 'Convierte lo que quieres lograr en misiones fáciles, medias o difíciles.' },
    { titulo: 'Gana XP y sube de nivel', texto: 'Cada misión suma experiencia, mantiene tu racha y desbloquea insignias.' },
    { titulo: 'Organiza tu tiempo', texto: 'Dinos tus horas libres y mira cómo se reparten con tus misiones.' },
  ];

  // Botón principal según el estado de la cuenta
  protected readonly accion = computed(() => {
    if (!this.auth.autenticado()) return { texto: 'Crear cuenta', ruta: '/acceso', params: { modo: 'registro' } as Record<string, string> };
    if (this.auth.esAdmin()) return { texto: 'Ir al panel', ruta: '/admin', params: {} as Record<string, string> };
    if (this.auth.tieneAcceso()) return { texto: 'Ir a mi tablero', ruta: '/tablero', params: {} as Record<string, string> };
    return { texto: 'Activar suscripción', ruta: '/suscripcion', params: {} as Record<string, string> };
  });
  protected readonly pendientePago = computed(() => this.auth.autenticado() && !this.auth.esAdmin() && !this.auth.tieneAcceso());

  constructor() {
    afterNextRender(() => {
      this.animarEntradas();
      this.animarOrbes();
    });
  }

  protected cerrarSesion(): void {
    this.auth.cerrarSesion();
    this.router.navigateByUrl('/');
  }

  // Los bloques con clase "rev" aparecen suavemente al entrar en pantalla
  private animarEntradas(): void {
    const bloques = this.host.nativeElement.querySelectorAll<HTMLElement>('.rev');
    if (typeof IntersectionObserver === 'undefined') {
      bloques.forEach(b => b.classList.add('visto'));
      return;
    }
    const observador = new IntersectionObserver(entradas => entradas.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('visto'); observador.unobserve(e.target); }
    }), { threshold: .15 });
    bloques.forEach(b => observador.observe(b));
    this.destruir.onDestroy(() => observador.disconnect());
  }

  // Burbujas de XP que suben flotando detrás del título
  private animarOrbes(): void {
    const canvas = this.lienzo()?.nativeElement;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const ancho = (canvas.width = canvas.clientWidth);
    const alto = (canvas.height = canvas.clientHeight);
    const textos = ['+10', '+20', '+30', '', '', ''];
    const orbes: Orbe[] = Array.from({ length: 14 }, (_, i) => ({
      x: Math.random() * ancho, y: Math.random() * alto, r: 10 + Math.random() * 22,
      vy: .25 + Math.random() * .6, fase: Math.random() * 6, texto: textos[i % textos.length],
    }));
    const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let cuadro = 0;
    const dibujar = (t: number) => {
      ctx.clearRect(0, 0, ancho, alto);
      for (const o of orbes) {
        if (!reducido) { o.y -= o.vy; if (o.y + o.r < 0) { o.y = alto + o.r; o.x = Math.random() * ancho; } }
        const x = o.x + Math.sin(t / 900 + o.fase) * 8;
        ctx.beginPath();
        ctx.arc(x, o.y, o.r, 0, Math.PI * 2);
        ctx.fillStyle = o.texto ? 'rgba(255,255,255,.28)' : 'rgba(255,255,255,.16)';
        ctx.fill();
        if (o.texto) {
          ctx.fillStyle = '#fff';
          ctx.font = `700 ${Math.round(o.r * .7)}px Inter, sans-serif`;
          ctx.textAlign = 'center';
          ctx.fillText(o.texto, x, o.y + o.r * .25);
        }
      }
      if (!reducido) cuadro = requestAnimationFrame(dibujar);
    };
    cuadro = requestAnimationFrame(dibujar);
    this.destruir.onDestroy(() => cancelAnimationFrame(cuadro));
  }
}
