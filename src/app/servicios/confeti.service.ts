// Lluvia corta de confeti sobre toda la pantalla 
import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class ConfetiService {
  private readonly colores = ['#EA580C', '#F97316', '#FDBA74', '#fbf2e6', '#107735', '#cca507'];

  lanzar(cantidad = 90): void {
    if (typeof document === 'undefined' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const lienzo = document.createElement('canvas');
    lienzo.className = 'confeti';
    lienzo.width = window.innerWidth;
    lienzo.height = window.innerHeight;
    const ctx = lienzo.getContext('2d');
    if (!ctx) return;
    document.body.appendChild(lienzo);

    // Cada pieza sale del centro hacia arriba y cae con gravedad
    const piezas = Array.from({ length: cantidad }, () => ({
      x: lienzo.width / 2 + (Math.random() - .5) * 120,
      y: lienzo.height * .4,
      vx: (Math.random() - .5) * 10,
      vy: -Math.random() * 10 - 4,
      giro: Math.random() * 6,
      vg: (Math.random() - .5) * .4,
      lado: 6 + Math.random() * 6,
      color: this.colores[Math.floor(Math.random() * this.colores.length)],
    }));

    const DURACION = 2200;
    const inicio = performance.now();
    const cuadro = (ahora: number) => {
      const t = ahora - inicio;
      ctx.clearRect(0, 0, lienzo.width, lienzo.height);
      ctx.globalAlpha = Math.max(0, 1 - Math.max(0, t - 1400) / (DURACION - 1400));
      for (const p of piezas) {
        p.vy += .28; p.x += p.vx; p.y += p.vy; p.giro += p.vg;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.giro);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.lado / 2, -p.lado / 4, p.lado, p.lado / 2);
        ctx.restore();
      }
      if (t < DURACION) requestAnimationFrame(cuadro); else lienzo.remove();
    };
    requestAnimationFrame(cuadro);
  }
}
