// Calendario mensual de días cumplidos y sincronización con Google Calendar
import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CeldaCalendario, EstadoGoogleCalendar, RespuestaCalendario } from '../../../modelos/calendario.model';
import { PlanHoras } from '../../../modelos/horas.model';
import { AuthService } from '../../../servicios/auth.service';
import { CalendarioService } from '../../../servicios/calendario.service';
import { mensajeDeError } from '../../../servicios/errores';
import { FeedbackService } from '../../../servicios/feedback.service';
import { HorasService } from '../../../servicios/horas.service';

const pad = (n: number): string => String(n).padStart(2, '0');

@Component({
  selector: 'app-calendario',
  imports: [DatePipe, DecimalPipe],
  templateUrl: './calendario.html',
  styleUrl: './calendario.css',
})
export class Calendario implements OnInit {
  private readonly calendarioService = inject(CalendarioService);
  private readonly feedback = inject(FeedbackService);
  private readonly horasService = inject(HorasService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  protected readonly usuario = inject(AuthService).usuario;

  private readonly ahora = new Date();
  private readonly hoyTexto = `${this.ahora.getFullYear()}-${pad(this.ahora.getMonth() + 1)}-${pad(this.ahora.getDate())}`;
  protected readonly diasSemana = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
  protected readonly anio = signal(this.ahora.getFullYear());
  protected readonly mes = signal(this.ahora.getMonth() + 1);
  protected readonly calendario = signal<RespuestaCalendario | null>(null);
  protected readonly cargandoCalendario = signal(false);
  protected readonly errorCalendario = signal('');
  protected readonly google = signal<EstadoGoogleCalendar | null>(null);
  protected readonly trabajandoGoogle = signal(false);

  protected readonly fechaMes = computed(() => new Date(this.anio(), this.mes() - 1, 1));
  protected readonly esMesActual = computed(() =>
    this.anio() === this.ahora.getFullYear() && this.mes() === this.ahora.getMonth() + 1);
  protected readonly diasCumplidosMes = computed(() => this.calendario()?.dias.filter(d => d.total > 0).length ?? 0);

  protected readonly diasTranscurridos = computed(() => {
    const total = new Date(this.anio(), this.mes(), 0).getDate();
    if (this.esMesActual()) return this.ahora.getDate();
    return new Date(this.anio(), this.mes() - 1, total) < this.ahora ? total : 0;
  });

  protected readonly celdas = computed<CeldaCalendario[]>(() => {
    const anio = this.anio();
    const mes = this.mes();
    const vacias = (new Date(anio, mes - 1, 1).getDay() + 6) % 7;   // la semana empieza en lunes
    const totales = new Map((this.calendario()?.dias ?? []).map(d => [d.fecha, d.total]));
    const libres = new Map((this.calendario()?.horasLibres ?? []).map(h => [h.fecha, h.horas]));
    const celdas: CeldaCalendario[] = [];
    for (let i = 0; i < vacias; i++) celdas.push({ dia: null, fecha: null, cumplido: false, total: 0, maximo: 0, hoy: false });
    for (let dia = 1; dia <= new Date(anio, mes, 0).getDate(); dia++) {
      const fecha = `${anio}-${pad(mes)}-${pad(dia)}`;
      const total = totales.get(fecha) ?? 0;
      const dato = this.calendario()?.dias.find(d => d.fecha === fecha);
      celdas.push({ dia, fecha, cumplido: total > 0, total, maximo: dato?.maximo ?? 0, hoy: fecha === this.hoyTexto, horasLibres: libres.get(fecha) });
    }
    return celdas;
  });

  // Calcula el rango de fechas de la racha actual (si es del mes actual y hay racha)
  protected readonly rangoRacha = computed(() => {
    const racha = this.usuario()?.racha ?? 0;
    if (!this.esMesActual() || racha < 1) return '';
    const hoyCumplido = (this.calendario()?.dias ?? []).some(d => d.fecha === this.hoyTexto && d.total > 0);
    const fin = new Date(this.ahora.getFullYear(), this.ahora.getMonth(), this.ahora.getDate() - (hoyCumplido ? 0 : 1));
    const ini = new Date(fin.getFullYear(), fin.getMonth(), fin.getDate() - (racha - 1));
    const nombreMes = (f: Date) => f.toLocaleDateString('es-MX', { month: 'long' });
    if (racha === 1) return `${fin.getDate()} de ${nombreMes(fin)}`;
    if (ini.getMonth() === fin.getMonth()) return `Del ${ini.getDate()} al ${fin.getDate()} de ${nombreMes(fin)}`;
    return `Del ${ini.getDate()} de ${nombreMes(ini)} al ${fin.getDate()} de ${nombreMes(fin)}`;
  });

  // Horas libres del día elegido 
  protected readonly diaElegido = signal<string | null>(null);
  protected readonly planDia = signal<PlanHoras | null>(null);
  protected readonly grafica = computed(() => {
    const plan = this.planDia();
    return plan?.definido ? this.horasService.datosGraficaHoras(plan) : null;
  });
  protected readonly horasTexto = signal('');
  protected readonly guardandoHoras = signal(false);
  protected readonly errorHoras = signal('');
  protected readonly tituloDia = computed(() => {
    const f = this.diaElegido();
    return f ? new Date(`${f}T00:00:00`).toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' }) : '';
  });

  protected elegirDia(c: CeldaCalendario): void {
    if (!c.fecha) return;
    this.diaElegido.set(c.fecha);
    this.planDia.set(null);
    this.errorHoras.set('');
    this.horasService.plan(c.fecha).subscribe({
      next: plan => this.mostrarPlanDia(plan),
      error: e => this.errorHoras.set(mensajeDeError(e, 'No se pudo cargar el día.')),
    });
  }

  protected guardarHoras(): void {
    const fecha = this.diaElegido();
    const horas = Number(this.horasTexto().replace(',', '.'));
    if (!fecha) return;
    if (this.horasTexto().trim() === '' || !Number.isFinite(horas) || horas < 0 || horas > 24 || (horas * 4) % 1 !== 0) {
      this.errorHoras.set('Escribe un número entre 0 y 24, en pasos de 0.25 (por ejemplo 2.5).');
      return;
    }
    this.errorHoras.set('');
    this.guardandoHoras.set(true);
    this.horasService.definir(horas, fecha).subscribe({
      next: plan => {
        this.mostrarPlanDia(plan);
        this.guardandoHoras.set(false);
        this.feedback.exito('Horas libres guardadas');
        this.cargarCalendario();
      },
      error: e => {
        this.guardandoHoras.set(false);
        this.errorHoras.set(mensajeDeError(e, 'No se pudieron guardar las horas.'));
      },
    });
  }

  private mostrarPlanDia(plan: PlanHoras): void {
    this.planDia.set(plan);
    this.horasTexto.set(plan.definido ? String(plan.horasLibres) : '');
  }

  // Google regresa a /calendario?google=conectado|error
  private avisarRetornoGoogle(): void {
    const resultado = this.route.snapshot.queryParamMap.get('google');
    if (!resultado) return;
    if (resultado === 'conectado') this.feedback.exito('Google Calendar conectado');
    else this.feedback.error('No se pudo conectar Google Calendar. Inténtalo de nuevo.');
    this.router.navigate([], { queryParams: {}, replaceUrl: true });
  }

  protected cambiarMes(delta: number): void {
    const f = new Date(this.anio(), this.mes() - 1 + delta, 1);
    this.anio.set(f.getFullYear());
    this.mes.set(f.getMonth() + 1);
    this.cargarCalendario();
  }

  protected cargarCalendario(): void {
    this.cargandoCalendario.set(true);
    this.errorCalendario.set('');
    this.calendarioService.obtenerMes(this.anio(), this.mes()).subscribe({
      next: d => {
        this.calendario.set(d);
        this.cargandoCalendario.set(false);
        setTimeout(() => this.animarAguaCalendario());
      },
      error: e => {
        this.errorCalendario.set(mensajeDeError(e, 'No se pudo cargar el calendario.'));
        this.cargandoCalendario.set(false);
      },
    });
  }

  protected etiquetaDia(c: CeldaCalendario): string {
    if (!c.dia) return '';
    const texto = new Date(this.anio(), this.mes() - 1, c.dia).toLocaleDateString('es-MX', { day: 'numeric', month: 'long' });
    return c.cumplido ? `${texto}: ${c.total} ${c.total === 1 ? 'misión completada' : 'misiones completadas'}` : `${texto}: sin misiones`;
  }

  protected progresoDia(celda: CeldaCalendario): number {
    return celda.maximo ? Math.min(1, celda.total / celda.maximo) : 0;
  }

  private animarAguaCalendario(): void {
    if (typeof document === 'undefined') return;
    document.querySelectorAll<HTMLCanvasElement>('.cal-agua').forEach(canvas => {
      const progreso = Number(canvas.dataset['progreso'] ?? 0);
      const contexto = canvas.getContext('2d');
      if (!contexto) return;
      canvas.width = 44;
      canvas.height = 44;
      const inicio = performance.now();
      const dibujar = (ahora: number) => {
        const avance = Math.min(1, (ahora - inicio) / 700) * progreso;
        contexto.clearRect(0, 0, 44, 44);
        contexto.beginPath();
        contexto.arc(22, 22, 20, 0, Math.PI * 2);
        contexto.clip();
        const altura = 44 * (1 - avance);
        contexto.fillStyle = 'rgba(248, 113, 113, 0.72)';
        contexto.beginPath();
        contexto.moveTo(0, altura);
        for (let x = 0; x <= 44; x++) contexto.lineTo(x, altura + Math.sin(x / 5 + ahora / 180) * 2);
        contexto.lineTo(44, 44);
        contexto.lineTo(0, 44);
        contexto.fill();
        if (ahora - inicio < 700) requestAnimationFrame(dibujar);
      };
      requestAnimationFrame(dibujar);
    });
  }

  private cargarEstadoGoogle(): void {
    this.calendarioService.estadoGoogle().subscribe({
      next: e => this.google.set(e),
      error: () => this.google.set({ conectado: false, correoGoogle: null }),
    });
  }

  protected conectarGoogle(): void {
    this.trabajandoGoogle.set(true);
    this.calendarioService.urlAutorizacion().subscribe({
      next: ({ url }) => { window.location.href = url; },
      error: e => {
        this.trabajandoGoogle.set(false);
        this.feedback.error(mensajeDeError(e, 'No se pudo iniciar la conexión con Google.'));
      },
    });
  }

  protected sincronizarGoogle(): void {
    this.trabajandoGoogle.set(true);
    this.calendarioService.sincronizar().subscribe({
      next: r => {
        this.trabajandoGoogle.set(false);
        if (r.eventosCreados === 0) {
          this.feedback.info('No hubo eventos nuevos que agregar. Solo se sincronizan días con misiones completadas de los últimos 30 días y no se duplican.');
        } else {
          this.feedback.exito(r.eventosCreados === 1 ? 'Se sincronizó 1 evento' : `Se sincronizaron ${r.eventosCreados} eventos`);
        }
      },
      error: e => {
        this.trabajandoGoogle.set(false);
        this.feedback.error(mensajeDeError(e, 'No se pudo sincronizar con Google Calendar.'));
      },
    });
  }

  protected desconectarGoogle(): void {
    this.trabajandoGoogle.set(true);
    this.calendarioService.desconectar().subscribe({
      next: () => {
        this.trabajandoGoogle.set(false);
        this.google.set({ conectado: false, correoGoogle: null });
        this.feedback.info('Google Calendar desconectado');
      },
      error: e => {
        this.trabajandoGoogle.set(false);
        this.feedback.error(mensajeDeError(e, 'No se pudo desconectar Google Calendar.'));
      },
    });
  }



  ngOnInit(): void {
    this.avisarRetornoGoogle();
    this.cargarCalendario();
    this.cargarEstadoGoogle();
  }
}
