// Panel de administración: usuarios (activar/desactivar) y misiones (eliminar), con búsqueda
import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { MisionAdmin, UsuarioAdmin } from '../../../modelos/admin.model';
import { AdminService } from '../../../servicios/admin.service';
import { AuthService } from '../../../servicios/auth.service';
import { ConfirmacionService } from '../../../servicios/confirmacion.service';
import { mensajeDeError } from '../../../servicios/errores';
import { FeedbackService } from '../../../servicios/feedback.service';
import { GamificacionService } from '../../../servicios/gamificacion.service';

type PestanaAdmin = 'usuarios' | 'misiones';
type FiltroDificultad = 'todas' | MisionAdmin['dificultad'];
type FiltroFechaCreacion = 'todas' | '7dias' | '30dias';

@Component({
  selector: 'app-admin',
  imports: [DatePipe],
  templateUrl: './admin.html',
  styleUrl: './admin.css',
})
export class Admin implements OnInit {
  private readonly adminService = inject(AdminService);
  private readonly feedback = inject(FeedbackService);
  private readonly confirmar = inject(ConfirmacionService);
  protected readonly usuario = inject(AuthService).usuario;
  protected readonly juego = inject(GamificacionService);

  protected readonly pestanaAdmin = signal<PestanaAdmin>('usuarios');
  protected readonly busqueda = signal('');
  protected readonly filtroDificultad = signal<FiltroDificultad>('todas');
  protected readonly filtroFechaCreacion = signal<FiltroFechaCreacion>('todas');
  protected readonly usuariosAdmin = signal<UsuarioAdmin[]>([]);
  protected readonly misionesAdmin = signal<MisionAdmin[]>([]);
  protected readonly cargandoAdmin = signal(false);
  protected readonly errorAdmin = signal('');

  protected readonly usuariosFiltrados = computed(() => {
    const q = this.normalizar(this.busqueda());
    return this.usuariosAdmin().filter(u => !q || this.normalizar(`${u.nombre} ${u.correo}`).includes(q));
  });
  protected readonly misionesFiltradas = computed(() => {
    const q = this.normalizar(this.busqueda());
    const dificultad = this.filtroDificultad();
    const periodo = this.filtroFechaCreacion();
    const limiteFecha = periodo === 'todas' ? null : Date.now() - (periodo === '7dias' ? 7 : 30) * 24 * 60 * 60 * 1000;
    return this.misionesAdmin().filter(m =>
      (!q || this.normalizar(`${m.titulo} ${m.usuarioNombre} ${m.usuarioCorreo}`).includes(q)) &&
      (dificultad === 'todas' || m.dificultad === dificultad) &&
      (limiteFecha === null || new Date(m.creadaEn).getTime() >= limiteFecha)
    );
  });

  protected cargarAdmin(): void {
    this.cargandoAdmin.set(true);
    this.errorAdmin.set('');
    let pendientes = 2;
    const terminar = () => { if (--pendientes === 0) this.cargandoAdmin.set(false); };
    const fallar = (e: unknown) => {
      this.errorAdmin.set(mensajeDeError(e, 'No se pudo cargar la información del panel.'));
      terminar();
    };
    this.adminService.usuarios().subscribe({ next: u => { this.usuariosAdmin.set(u); terminar(); }, error: fallar });
    this.adminService.misiones().subscribe({ next: m => { this.misionesAdmin.set(m); terminar(); }, error: fallar });
  }

  protected cambiarPestanaAdmin(p: PestanaAdmin): void {
    this.pestanaAdmin.set(p);
    this.busqueda.set('');
    this.filtroDificultad.set('todas');
    this.filtroFechaCreacion.set('todas');
  }

  protected esMiCuenta(u: UsuarioAdmin): boolean {
    return u.id === this.usuario()?.id;
  }

  protected pedirCambioEstado(u: UsuarioAdmin): void {
    this.confirmar.pedir({
      titulo: u.activo ? 'Desactivar cuenta' : 'Reactivar cuenta',
      texto: u.activo
        ? `${u.nombre} ya no podrá iniciar sesión ni aparecerá en el ranking.`
        : `${u.nombre} volverá a poder iniciar sesión.`,
      boton: u.activo ? 'Desactivar' : 'Reactivar',
      peligro: u.activo,
      accion: () => this.adminService.cambiarEstadoUsuario(u.id, !u.activo).subscribe({
        next: actualizado => {
          this.usuariosAdmin.update(lista => lista.map(x => (x.id === actualizado.id ? actualizado : x)));
          this.feedback.exito(actualizado.activo ? 'Cuenta reactivada' : 'Cuenta desactivada');
          this.confirmar.cerrar();
        },
        error: e => this.confirmar.fallo(e, 'No se pudo cambiar el estado de la cuenta.'),
      }),
    });
  }

  protected pedirEliminarMisionAdmin(m: MisionAdmin): void {
    this.confirmar.pedir({
      titulo: 'Eliminar misión',
      texto: `¿Eliminar "${m.titulo}" de ${m.usuarioNombre}? Esta acción no se puede deshacer y se le avisará por correo.`,
      boton: 'Eliminar',
      peligro: true,
      motivo: true,
      accion: () => this.adminService.eliminarMision(m.id, this.confirmar.motivo().trim() || undefined).subscribe({
        next: () => {
          this.misionesAdmin.update(lista => lista.filter(x => x.id !== m.id));
          this.feedback.exito('Misión eliminada');
          this.confirmar.cerrar();
        },
        error: e => this.confirmar.fallo(e, 'No se pudo eliminar la misión.'),
      }),
    });
  }

  private normalizar(texto: string): string {
    return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  }

  ngOnInit(): void {
    this.cargarAdmin();
  }
}
