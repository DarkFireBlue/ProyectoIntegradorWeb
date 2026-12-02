// Tablero de misiones: lista, crear/editar/eliminar, completar con celebración y progreso del día
import { DecimalPipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { PlanHoras } from '../../modelos/horas.model';
import { Insignia } from '../../modelos/insignia.model';
import { Dificultad, Mision, ResultadoCompletar } from '../../modelos/mision.model';
import { AuthService } from '../../servicios/auth.service';
import { ConfetiService } from '../../servicios/confeti.service';
import { ConfirmacionService } from '../../servicios/confirmacion.service';
import { mensajeDeError } from '../../servicios/errores';
import { FeedbackService } from '../../servicios/feedback.service';
import { GamificacionService } from '../../servicios/gamificacion.service';
import { HorasService } from '../../servicios/horas.service';
import { MarcoService } from '../../servicios/marco.service';
import { MisionService } from '../../servicios/mision.service';

@Component({
  selector: 'app-tablero',
  imports: [ReactiveFormsModule, DecimalPipe],
  templateUrl: './tablero.html',
  styleUrl: './tablero.css',
  host: { '(document:keydown.escape)': 'escape()' },
})
export class Tablero implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly misionService = inject(MisionService);
  private readonly horasService = inject(HorasService);
  private readonly confeti = inject(ConfetiService);
  private readonly feedback = inject(FeedbackService);
  private readonly confirmar = inject(ConfirmacionService);
  private readonly auth = inject(AuthService);
  protected readonly juego = inject(GamificacionService);
  protected readonly marcos = inject(MarcoService);

  protected readonly usuario = this.auth.usuario;
  protected readonly progreso = computed(() => {
    const u = this.usuario();
    return u ? this.juego.progreso(u) : null;
  });
  protected readonly iniciales = computed(() => this.juego.iniciales(this.usuario()?.nombre));

  // Gráfica de pastel
  protected readonly plan = signal<PlanHoras | null>(null);
  protected readonly grafica = computed(() => {
    const plan = this.plan();
    return plan?.definido ? this.horasService.datosGraficaHoras(plan) : null;
  });
  protected readonly consejoHoras = computed(() => {
    const plan = this.plan();
    const formatoHoras = (horas: number) => new Intl.NumberFormat('es-MX', { maximumFractionDigits: 2 }).format(horas);
    if (plan?.diaCompleto && plan.definido && plan.horasExceso > 0) {
      return {
        estado: 'extraordinario',
        icono: '/iconos/1_fuego.png',
        titulo: '¡Logro extraordinario!',
        texto: `La estimación superaba tus horas libres por ${formatoHoras(plan.horasExceso)} h y aun así completaste todo. ¡Superaste el plan!`
      };
    }
    if (plan?.diaCompleto) {
      return {
        estado: 'completado',
        icono: plan.completoAntes ? '/iconos/2_trofeo.png' : '/iconos/3_confeti.png',
        titulo: plan.completoAntes ? '¡Día redondo!' : '¡Día completado!',
        texto: plan.completoAntes
          ? `Terminaste todo y te quedan ${formatoHoras(plan.horasSobrantes)} h libres. Descansa: te lo ganaste. El tiempo que cuidas también te cuida.`
          : 'Terminaste todas tus misiones. Cada paso que diste hoy merece celebrarse.'
      };
    }
    const pendientes = plan?.misionesPendientes.length ?? 0;
    if (pendientes > 0) {
      return {
        estado: 'pendiente',
        icono: '/iconos/4_cohete.png',
        titulo: '¡Un paso más!',
        texto: `Te ${pendientes === 1 ? 'falta' : 'faltan'} ${pendientes} ${pendientes === 1 ? 'misión' : 'misiones'}. Ve a tu ritmo: cada avance cuenta.`
      };
    }
    return {
      estado: 'pendiente',
      icono: '/iconos/5_estrellas.png',
      titulo: '¡Vamos a empezar!',
      texto: 'Elige una misión pequeña y da el primer paso. Tú puedes.'
    };
  });
  protected readonly mensajeHorasVisible = signal(false);
  protected readonly horasTexto = signal('');
  protected readonly guardandoHoras = signal(false);
  protected readonly errorHoras = signal('');

  protected readonly misiones = signal<Mision[]>([]);
  protected readonly cargandoMisiones = signal(false);
  protected readonly errorMisiones = signal('');
  protected readonly completando = signal<ReadonlySet<number>>(new Set<number>());
  protected readonly recien = signal<number | null>(null);
  protected readonly resultado = signal<ResultadoCompletar | null>(null);

  protected readonly hechasHoy = computed(() => this.misiones().filter(m => m.completadaHoy).length);
  protected readonly progresoMisionesHoy = computed(() => {
    const total = this.misiones().length;
    return total ? Math.round(this.hechasHoy() / total * 100) : 0;
  });
  protected readonly modalMision = signal(false);
  protected readonly edicion = signal<Mision | null>(null);
  protected readonly guardandoMision = signal(false);
  protected readonly errorMision = signal('');
  protected readonly formMision = this.fb.nonNullable.group({
    titulo: ['', [Validators.required, Validators.maxLength(100)]],
    descripcion: ['', [Validators.maxLength(255)]],
    dificultad: ['media' as Dificultad],
  });

  protected cargarMisiones(): void {
    this.cargandoMisiones.set(true);
    this.errorMisiones.set('');
    this.misionService.listar().subscribe({
      next: lista => { this.misiones.set(lista); this.cargandoMisiones.set(false); this.programarAnillos(); },
      error: e => {
        this.errorMisiones.set(mensajeDeError(e, 'No se pudieron cargar tus misiones.'));
        this.cargandoMisiones.set(false);
      },
    });
  }

  protected completar(mision: Mision): void {
    if (mision.completadaHoy || this.completando().has(mision.id)) return;
    this.marcarEnCurso(mision.id, true);
    this.misionService.completar(mision.id).subscribe({
      next: r => {
        this.reemplazarMision(r.mision);
        this.auth.actualizarUsuario(r.usuario);
        this.resultado.set(r);
        if (r.plan) this.plan.set(r.plan);
        if (r.plan?.diaCompleto) this.confeti.lanzar(150);
        else if (r.subioNivel || r.habitoFormado) this.confeti.lanzar();
        this.programarAnillos();
        setTimeout(() => this.animarInsignias(r.insigniasNuevas[0]));
        this.marcarEnCurso(mision.id, false);
        this.recien.set(mision.id);
        setTimeout(() => this.recien.set(null), 1400);
      },
      error: e => {
        this.marcarEnCurso(mision.id, false);
        if (e?.status === 409) this.reemplazarMision({ ...mision, completadaHoy: true });
        this.feedback.error(mensajeDeError(e, 'No se pudo completar la misión.'));
      },
    });
  }

  // Giro de la insignia nueva en el canvas: usa su imagen y, si no carga, el trofeo local
  private animarInsignias(insignia?: Insignia): void {
    if (!insignia || typeof document === 'undefined') return;
    const canvas = document.querySelector<HTMLCanvasElement>('.insignia-canvas');
    const contexto = canvas?.getContext('2d');
    if (!canvas || !contexto) return;
    canvas.width = 180;
    canvas.height = 100;

    const girar = (dibujo: () => void) => {
      const inicio = performance.now();
      const cuadro = (ahora: number) => {
        const progreso = Math.min(1, (ahora - inicio) / 900);
        contexto.clearRect(0, 0, 180, 100);
        contexto.save();
        contexto.translate(90, 50);
        contexto.scale(Math.max(.05, Math.abs(Math.cos(progreso * Math.PI * 2))), 1);
        dibujo();
        contexto.restore();
        if (progreso < 1) requestAnimationFrame(cuadro);
      };
      requestAnimationFrame(cuadro);
    };

    const imagen = new Image();
    imagen.onload = () => girar(() => contexto.drawImage(imagen, -40, -40, 80, 80));
    imagen.onerror = () => {
      const respaldo = new Image();
      respaldo.onload = () => girar(() => contexto.drawImage(respaldo, -40, -40, 80, 80));
      respaldo.onerror = () => console.error('No se pudo cargar el símbolo de respaldo de insignia:', respaldo.src);
      respaldo.src = '/iconos/2_trofeo.png';
    };
    imagen.src = this.juego.imagenInsignia(insignia);
  }

  // Anillo de avance hacia los 21 días de cada hábito, dibujado en canvas
  private programarAnillos(): void {
    setTimeout(() => this.dibujarAnillos());
  }

  private dibujarAnillos(): void {
    if (typeof document === 'undefined') return;
    const dpr = window.devicePixelRatio || 1;
    const lado = 56;
    const centro = lado / 2;
    document.querySelectorAll<HTMLCanvasElement>('.anillo-habito').forEach(canvas => {
      const dias = Number(canvas.dataset['dias'] ?? 0);
      const formado = canvas.dataset['formado'] === 'true';
      const diasTexto = Number.isFinite(dias) ? String(Math.max(0, Math.floor(dias))) : '0';
      const contexto = canvas.getContext('2d');
      if (!contexto) return;
      canvas.width = lado * dpr;
      canvas.height = lado * dpr;
      contexto.scale(dpr, dpr);
      const meta = formado
        ? 1
        : (Number.isFinite(dias) ? Math.max(0, Math.min(1, dias / this.juego.metaHabito)) : 0);
      const inicio = performance.now();
      const dibujar = (ahora: number) => {
        const avance = Math.min(1, (ahora - inicio) / 600) * meta;
        contexto.clearRect(0, 0, lado, lado);
        contexto.lineWidth = 6;
        contexto.lineCap = 'round';
        contexto.strokeStyle = '#FFEDD5';
        contexto.beginPath();
        contexto.arc(centro, centro, 23, 0, Math.PI * 2);
        contexto.stroke();
        if (avance > 0) {
          contexto.strokeStyle = formado ? '#D4A017' : '#EA580C';
          contexto.beginPath();
          contexto.arc(centro, centro, 23, -Math.PI / 2, -Math.PI / 2 + avance * Math.PI * 2);
          contexto.stroke();
        }
        contexto.fillStyle = formado ? '#A16207' : '#292524';
        contexto.font = `800 ${Math.min(15, 42 / diasTexto.length)}px Inter, system-ui, sans-serif`;
        contexto.textAlign = 'center';
        contexto.textBaseline = 'middle';
        contexto.fillText(diasTexto, centro, centro + 1);
        if (ahora - inicio < 600) requestAnimationFrame(dibujar);
      };
      requestAnimationFrame(dibujar);
    });
  }

  protected abrirCrearMision(): void {
    this.edicion.set(null);
    this.errorMision.set('');
    this.formMision.controls.dificultad.enable();
    this.formMision.reset({ titulo: '', descripcion: '', dificultad: 'media' });
    this.modalMision.set(true);
  }

  protected abrirEditarMision(m: Mision): void {
    this.edicion.set(m);
    this.errorMision.set('');
    this.formMision.controls.dificultad.disable();
    this.formMision.reset({ titulo: m.titulo, descripcion: m.descripcion ?? '', dificultad: m.dificultad });
    this.modalMision.set(true);
  }

  protected puedeEliminarMision(m: Mision): boolean {
    return this.habitoLogrado(m) || (!m.completadaHoy && (m.mejorRacha ?? 0) === 0);
  }

  protected diasHabito(m: Mision): number {
    const racha = m.rachaHabito ?? 0;
    const mejorRacha = m.mejorRacha ?? 0;
    return this.habitoLogrado(m) ? Math.max(racha, mejorRacha) : racha;
  }

  protected habitoLogrado(m: Mision): boolean {
    return !!m.habitoFormado
      || Math.max(m.rachaHabito ?? 0, m.mejorRacha ?? 0) >= this.juego.metaHabito;
  }

  protected cerrarModalMision(): void {
    if (!this.guardandoMision()) this.modalMision.set(false);
  }

  protected elegirDificultad(d: Dificultad): void {
    this.formMision.controls.dificultad.setValue(d);
  }

  protected guardarMision(): void {
    if (this.guardandoMision()) return;
    if (this.formMision.invalid || !this.formMision.controls.titulo.value.trim()) {
      this.formMision.markAllAsTouched();
      return;
    }
    const { titulo, descripcion, dificultad } = this.formMision.getRawValue();
    const editando = this.edicion();
    this.guardandoMision.set(true);
    this.errorMision.set('');

    const peticion = editando
      ? this.misionService.editar(editando.id, { titulo: titulo.trim(), descripcion: descripcion.trim() || null })
      : this.misionService.crear({ titulo: titulo.trim(), descripcion: descripcion.trim() || null, dificultad });
    peticion.subscribe({
      next: mision => {
        if (editando) {
          this.reemplazarMision(mision);
          this.feedback.exito('Misión actualizada');
        } else {
          this.misiones.update(lista => [mision, ...lista]);
          this.cargarPlan();
          this.feedback.exito('Misión creada');
        }
        this.programarAnillos();
        this.guardandoMision.set(false);
        this.modalMision.set(false);
      },
      error: e => {
        this.guardandoMision.set(false);
        this.errorMision.set(mensajeDeError(e, 'No se pudo guardar la misión.'));
      },
    });
  }

  protected pedirEliminarMision(m: Mision): void {
    if (!this.puedeEliminarMision(m)) {
      this.feedback.error('No puedes eliminar esta misión hasta completar los 21 días de hábito.');
      return;
    }
    this.confirmar.pedir({
      titulo: 'Eliminar misión',
      texto: `¿Eliminar "${m.titulo}"? Tus días cumplidos y tu racha se conservan.`,
      boton: 'Eliminar',
      peligro: true,
      accion: () => this.misionService.eliminar(m.id).subscribe({
        next: () => {
          this.misiones.update(lista => lista.filter(x => x.id !== m.id));
          this.cargarPlan();
          this.feedback.exito('Misión eliminada');
          this.confirmar.cerrar();
        },
        error: e => this.confirmar.fallo(e, 'No se pudo eliminar la misión.'),
      }),
    });
  }

  private reemplazarMision(m: Mision): void {
    this.misiones.update(lista => lista.map(x => (x.id === m.id ? m : x)));
  }

  private marcarEnCurso(id: number, activo: boolean): void {
    this.completando.update(conjunto => {
      const nuevo = new Set(conjunto);
      if (activo) nuevo.add(id); else nuevo.delete(id);
      return nuevo;
    });
  }


  ngOnInit(): void {
    this.cargarMisiones();
    this.cargarPlan();
  }

  // Escape cierra primero la celebración y luego el formulario de misión
  protected escape(): void {
    if (this.resultado()) this.resultado.set(null);
    else if (this.modalMision()) this.cerrarModalMision();
  }

  // Horas libres
  private cargarPlan(): void {
    this.horasService.plan().subscribe({
      next: plan => this.mostrarPlan(plan),
      error: () => this.plan.set(null),
    });
  }

  private mostrarPlan(plan: PlanHoras): void {
    this.plan.set(plan);
    this.horasTexto.set(plan.definido ? String(plan.horasLibres) : '');
  }

  protected guardarHoras(): void {
    const horas = Number(this.horasTexto().replace(',', '.'));
    if (this.horasTexto().trim() === '' || !Number.isFinite(horas) || horas < 0 || horas > 24 || (horas * 4) % 1 !== 0) {
      this.errorHoras.set('Escribe un número entre 0 y 24, en pasos de 0.25 (por ejemplo 2.5).');
      return;
    }
    this.errorHoras.set('');
    this.guardandoHoras.set(true);
    this.horasService.definir(horas).subscribe({
      next: plan => {
        this.mostrarPlan(plan);
        this.guardandoHoras.set(false);
        this.feedback.exito('Horas libres guardadas');
      },
      error: e => {
        this.guardandoHoras.set(false);
        this.errorHoras.set(mensajeDeError(e, 'No se pudieron guardar las horas.'));
      },
    });
  }
}
