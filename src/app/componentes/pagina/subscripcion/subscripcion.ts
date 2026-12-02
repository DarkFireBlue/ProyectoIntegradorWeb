// Pantalla de suscripción: crea la orden de PayPal, captura el pago al regresar y celebra la activación
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Usuario } from '../../../modelos/usuario.model';
import { AuthService } from '../../../servicios/auth.service';
import { ConfetiService } from '../../../servicios/confeti.service';
import { mensajeDeError } from '../../../servicios/errores';
import { GamificacionService } from '../../../servicios/gamificacion.service';
import { LegalService } from '../../../servicios/legal.service';
import { SuscripcionService } from '../../../servicios/suscripcion.service';

type Fase = 'inicio' | 'redirigiendo' | 'procesando' | 'exito' | 'pendiente' | 'error' | 'cancelado';

@Component({
  selector: 'app-suscripcion',
  imports: [RouterLink],
  templateUrl: './subscripcion.html',
  styleUrl: './subscripcion.css',
})
export class Suscripcion implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly suscripcionService = inject(SuscripcionService);
  private readonly confeti = inject(ConfetiService);
  protected readonly auth = inject(AuthService);
  protected readonly legal = inject(LegalService);
  protected readonly juego = inject(GamificacionService);

  protected readonly fase = signal<Fase>('inicio');
  protected readonly mensaje = signal('');
  protected readonly aceptaTerminos = signal(false);
  protected readonly errorAceptacion = signal('');
  protected readonly beneficios = this.juego.beneficiosPlan;

  private usuarioConfirmado: Usuario | null = null;

  ngOnInit(): void {
    const params = this.route.snapshot.queryParamMap;
    const cancelado = params.get('cancel');
    const ordenId = params.get('token');   // PayPal regresa con ?token=<id de la orden>

    if (cancelado || ordenId) this.router.navigate([], { queryParams: {}, replaceUrl: true });

    if (cancelado) this.fase.set('cancelado');
    else if (ordenId) this.capturar(ordenId);
    else if (this.auth.tieneAcceso()) this.router.navigateByUrl(this.auth.rutaInicial());
  }

  protected cambiarAceptacion(evento: Event): void {
    const aceptado = (evento.target as HTMLInputElement).checked;
    this.aceptaTerminos.set(aceptado);
    if (aceptado) this.errorAceptacion.set('');
  }

  protected pagar(): void {
    if (!this.aceptaTerminos()) {
      this.errorAceptacion.set('Debes aceptar los términos y condiciones para continuar al pago.');
      return;
    }
    this.errorAceptacion.set('');
    this.mensaje.set('');
    this.fase.set('redirigiendo');
    const origen = window.location.origin;
    this.suscripcionService.crearOrden({
      urlRetorno: `${origen}/suscripcion`,
      urlCancelacion: `${origen}/suscripcion?cancel=1`,
    }).subscribe({
      next: orden => { window.location.href = orden.urlAprobacion; },
      error: e => {
        this.mensaje.set(mensajeDeError(e, 'No se pudo iniciar el pago con PayPal.'));
        this.fase.set('error');
      },
    });
  }

  // Revisa de nuevo si PayPal ya confirmó un pago que estaba en revisión
  protected verificar(): void {
    this.auth.refrescar().subscribe({
      next: usuario => {
        if (usuario.suscripcionActiva) this.exito(usuario);
        else this.mensaje.set('Tu pago sigue en revisión. Te avisaremos por correo cuando se confirme.');
      },
      error: e => this.mensaje.set(mensajeDeError(e)),
    });
  }

  protected continuar(): void {
    if (this.usuarioConfirmado) this.auth.actualizarUsuario(this.usuarioConfirmado);
    this.router.navigateByUrl(this.auth.rutaInicial());
  }

  private capturar(ordenId: string): void {
    this.fase.set('procesando');
    this.suscripcionService.capturarOrden(ordenId).subscribe({
      next: r => {
        this.mensaje.set(r.mensaje);
        if (r.estado === 'APROBADO') this.exito(r.usuario);
        else this.fase.set(r.estado === 'PENDIENTE' ? 'pendiente' : 'error');
      },
      error: e => {
        this.mensaje.set(mensajeDeError(e, 'No se pudo confirmar el pago con PayPal.'));
        this.fase.set('error');
      },
    });
  }

  // Pago confirmado: se muestra la pantalla de éxito con confeti
  private exito(usuario: Usuario): void {
    this.usuarioConfirmado = usuario;
    this.fase.set('exito');
    this.confeti.lanzar();
  }
}
