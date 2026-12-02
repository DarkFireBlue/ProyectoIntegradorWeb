// Perfil: datos y progreso, insignias, suscripción (cancelar) y edición de nombre, foto y marco
import { DatePipe, DecimalPipe, NgTemplateOutlet } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CatalogoMarcos } from '../../../modelos/marco.model';
import { PerfilCompleto } from '../../../modelos/perfil.model';
import { Suscripcion } from '../../../modelos/suscripcion.model';
import { MarcoPerfil } from '../../../modelos/usuario.model';
import { AuthService } from '../../../servicios/auth.service';
import { ConfetiService } from '../../../servicios/confeti.service';
import { ConfirmacionService } from '../../../servicios/confirmacion.service';
import { mensajeDeError } from '../../../servicios/errores';
import { FeedbackService } from '../../../servicios/feedback.service';
import { GamificacionService } from '../../../servicios/gamificacion.service';
import { MarcoService } from '../../../servicios/marco.service';
import { PerfilService } from '../../../servicios/perfil.service';
import { SuscripcionService } from '../../../servicios/suscripcion.service';

const LADO_FOTO = 256;
const MAX_BYTES_FOTO = 2 * 1024 * 1024;

@Component({
  selector: 'app-perfil',
  imports: [DatePipe, DecimalPipe, NgTemplateOutlet, ReactiveFormsModule],
  templateUrl: './perfil.html',
  styleUrl: './perfil.css',
  host: { '(document:keydown.escape)': 'escape()' },
})
export class Perfil implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly perfilService = inject(PerfilService);
  private readonly suscripcionService = inject(SuscripcionService);
  private readonly feedback = inject(FeedbackService);
  private readonly confeti = inject(ConfetiService);
  private readonly confirmar = inject(ConfirmacionService);
  protected readonly auth = inject(AuthService);
  protected readonly juego = inject(GamificacionService);
  protected readonly marcos = inject(MarcoService);

  protected readonly usuario = this.auth.usuario;
  protected readonly progreso = computed(() => {
    const u = this.usuario();
    return u ? this.juego.progreso(u) : null;
  });
  protected readonly puedeEditarNombre = computed(() => {
    const u = this.usuario();
    return !!u && (u.rol === 'admin' || this.juego.puedeCambiarNombre(u.nivel));
  });
  protected readonly iniciales = computed(() => this.juego.iniciales(this.usuario()?.nombre));

  protected readonly perfil = signal<PerfilCompleto | null>(null);
  protected readonly suscripcion = signal<Suscripcion | null>(null);
  protected readonly suscripcionCargada = signal(false);
  protected readonly cargandoPerfil = signal(false);
  protected readonly errorPerfil = signal('');
  protected readonly insignias = computed(() => this.perfil()?.insignias ?? []);
  protected readonly desbloqueadas = computed(() => this.insignias().filter(i => i.desbloqueada).length);
  // Si la imagen de una insignia no carga, se muestra un emoticono
  protected readonly imagenesFallidas = signal<ReadonlySet<number>>(new Set<number>());

  protected readonly editandoPerfil = signal(false);
  protected readonly guardandoPerfil = signal(false);
  protected readonly procesandoFoto = signal(false);
  protected readonly errorEdicion = signal('');
  protected readonly fotoEdicion = signal<string | null>(null);
  protected readonly marcoEdicion = signal<MarcoPerfil>('ninguno');
  protected readonly categoriaMarco = signal<string>('all');
  // Catálogo con precios y qué marcos ya compró (se carga al abrir la edición)
  protected readonly catalogo = signal<CatalogoMarcos | null>(null);
  protected readonly marcosFiltrados = computed(() => {
    const cat = this.categoriaMarco();
    const info = new Map((this.catalogo()?.marcos ?? []).map(m => [m.clave, m]));
    return this.juego.marcos
      .filter(m => cat === 'all' || m.categoria === cat)
      .map(m => {
        const c = info.get(m.clave);
        const base = m.clave === 'ninguno';
        const comprado = base || this.auth.esAdmin() || !!c?.comprado;
        return { ...m, costo: c?.costo ?? 0, comprado, puedeComprar: !comprado && !!c?.puedeComprar,
                 bajaNivel: !!c?.bajaNivel, nivelTrasCompra: c?.nivelTrasCompra ?? null };
      });
  });
  protected readonly nombreEdicion = this.fb.nonNullable.control('', [Validators.required, Validators.maxLength(80)]);

  protected imagenFallida(id: number): void {
    this.imagenesFallidas.update(ids => new Set(ids).add(id));
  }

  protected cargarPerfil(): void {
    this.cargandoPerfil.set(true);
    this.errorPerfil.set('');
    this.perfilService.obtener().subscribe({
      next: p => { this.perfil.set(p); this.auth.actualizarUsuario(p.usuario); this.cargandoPerfil.set(false); },
      error: e => {
        this.errorPerfil.set(mensajeDeError(e, 'No se pudo cargar tu perfil.'));
        this.cargandoPerfil.set(false);
      },
    });
    if (!this.auth.esAdmin()) {
      this.suscripcionCargada.set(false);
      this.suscripcionService.obtener().subscribe({
        next: s => { this.suscripcion.set(s); this.suscripcionCargada.set(true); },
        error: () => { this.suscripcion.set(null); this.suscripcionCargada.set(true); },
      });
    }
  }

  protected abrirEdicionPerfil(): void {
    const u = this.usuario();
    if (!u) return;
    this.nombreEdicion.reset(u.nombre);
    if (this.puedeEditarNombre()) this.nombreEdicion.enable({ emitEvent: false });
    else this.nombreEdicion.disable({ emitEvent: false });
    this.fotoEdicion.set(u.foto);
    this.marcoEdicion.set(u.marco);
    this.errorEdicion.set('');
    this.editandoPerfil.set(true);
    this.cargarCatalogo();
  }

  // Escape cierra primero la confirmación de compra y luego la edición
  protected escape(): void {
    if (!this.confirmar.actual()) this.cerrarEdicionPerfil();
  }

  protected cerrarEdicionPerfil(): void {
    if (!this.guardandoPerfil()) this.editandoPerfil.set(false);
  }

  protected async elegirFoto(evento: Event): Promise<void> {
    const input = evento.target as HTMLInputElement;
    const archivo = input.files?.[0];
    if (!archivo) return;
    this.errorEdicion.set('');
    if (!archivo.type.startsWith('image/')) {
      this.errorEdicion.set('Elige un archivo de imagen (JPG o PNG).');
    } else if (archivo.size > MAX_BYTES_FOTO) {
      this.errorEdicion.set('La imagen pesa demasiado (máximo 2 MB).');
    } else {
      this.procesandoFoto.set(true);
      try {
        this.fotoEdicion.set(await this.reducirImagen(archivo));
      } catch {
        this.errorEdicion.set('No se pudo leer esa imagen. Prueba con otra.');
      } finally {
        this.procesandoFoto.set(false);
      }
    }
    input.value = '';
  }

  protected quitarFoto(): void {
    this.fotoEdicion.set(null);
  }

  protected guardarPerfil(): void {
    if (this.guardandoPerfil()) return;
    if (this.nombreEdicion.invalid || !this.nombreEdicion.value.trim()) {
      this.nombreEdicion.markAsTouched();
      return;
    }
    this.guardandoPerfil.set(true);
    this.errorEdicion.set('');
    this.perfilService.actualizar({
      nombre: this.nombreEdicion.value.trim(),
      foto: this.fotoEdicion(),
      marco: this.marcoEdicion(),
    }).subscribe({
      next: u => {
        this.auth.actualizarUsuario(u);
        this.feedback.exito('Perfil actualizado');
        this.guardandoPerfil.set(false);
        this.editandoPerfil.set(false);
      },
      error: e => {
        this.guardandoPerfil.set(false);
        this.errorEdicion.set(mensajeDeError(e, 'No se pudo guardar tu perfil.'));
      },
    });
  }

  protected pedirCancelarSuscripcion(): void {
    this.confirmar.pedir({
      titulo: 'Cancelar suscripción',
      texto: 'Ya no se te volverá a cobrar y conservarás el acceso hasta el final del periodo pagado.',
      boton: 'Cancelar suscripción',
      peligro: true,
      accion: () => this.suscripcionService.cancelar().subscribe({
        next: s => {
          this.suscripcion.set(s);
          this.feedback.info('Suscripción cancelada. Ya no se te volverá a cobrar.');
          this.confirmar.cerrar();
        },
        error: e => this.confirmar.fallo(e, 'No se pudo cancelar la suscripción.'),
      }),
    });
  }

  // Recorta al centro y reduce la foto para que pese poco al guardarla
  private async reducirImagen(archivo: File): Promise<string> {
    const imagen = await createImageBitmap(archivo);
    const lienzo = document.createElement('canvas');
    lienzo.width = LADO_FOTO;
    lienzo.height = LADO_FOTO;
    const ctx = lienzo.getContext('2d');
    if (!ctx) throw new Error('Sin contexto 2D');
    const lado = Math.min(imagen.width, imagen.height);
    ctx.drawImage(imagen, (imagen.width - lado) / 2, (imagen.height - lado) / 2, lado, lado, 0, 0, LADO_FOTO, LADO_FOTO);
    imagen.close();
    return lienzo.toDataURL('image/jpeg', 0.85);
  }


  ngOnInit(): void {
    this.cargarPerfil();
  }

  // ---- Marcos con XP ----
  private cargarCatalogo(): void {
    this.perfilService.marcos().subscribe({
      next: c => this.catalogo.set(c),
      error: e => this.errorEdicion.set(mensajeDeError(e, 'No se pudo cargar la tienda de marcos.')),
    });
  }

  // Un marco comprado se elige; uno que no, abre la confirmación de compra
  protected elegirMarco(m: { clave: MarcoPerfil; nombre: string; costo: number; comprado: boolean; puedeComprar: boolean; bajaNivel: boolean; nivelTrasCompra: number | null }): void {
    if (m.comprado) {
      this.marcoEdicion.set(m.clave);
      return;
    }
    const xp = this.catalogo()?.xp ?? this.usuario()?.xp ?? 0;
    if (!m.puedeComprar) {
      this.feedback.error(`Te faltan ${Math.max(0, m.costo - xp)} XP para comprar este marco.`);
      return;
    }
    const aviso = m.bajaNivel ? ` Esta compra te bajará del nivel ${this.catalogo()?.nivel} al nivel ${m.nivelTrasCompra}.` : '';
    this.confirmar.pedir({
      titulo: `Comprar “${m.nombre}”`,
      texto: `Se descontarán ${m.costo} XP de tu experiencia.${aviso}`,
      boton: `Comprar por ${m.costo} XP`,
      peligro: m.bajaNivel,
      accion: () => this.perfilService.comprarMarco(m.clave, m.bajaNivel).subscribe({
        next: r => {
          this.auth.actualizarUsuario(r.usuario);
          this.marcoEdicion.set(r.marco);
          this.cargarCatalogo();
          this.confirmar.cerrar();
          this.confeti.lanzar(60);
          this.feedback.exito(r.bajoNivel ? `Marco comprado. Ahora estás en el nivel ${r.nivelNuevo}.` : 'Marco comprado. Guarda el perfil para equiparlo.');
        },
        error: e => this.confirmar.fallo(e, 'No se pudo comprar el marco.'),
      }),
    });
  }
}
