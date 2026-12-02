// Pantalla de acceso: iniciar sesión o crear cuenta; al terminar va a donde corresponde (informativa, tablero o admin)
import { Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../servicios/auth.service';
import { mensajeDeError } from '../../servicios/errores';
import { FeedbackService } from '../../servicios/feedback.service';
import { LegalService } from '../../servicios/legal.service';

type Modo = 'login' | 'registro' | 'olvide' | 'restablecer';

@Component({
  selector: 'app-sesion',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './sesion.html',
  styleUrl: './sesion.css',
})
export class Sesion {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly feedback = inject(FeedbackService);
  protected readonly legal = inject(LegalService);
  protected readonly token = this.route.snapshot.queryParamMap.get('token') ?? '';

  protected readonly modo = signal<Modo>('login');
  protected readonly cargando = signal(false);
  protected readonly error = signal('');
  protected readonly enviado = signal('');

  protected readonly form = this.fb.nonNullable.group({
    nombre: ['', [Validators.required, Validators.maxLength(80)]],
    correo: ['', [Validators.required, Validators.email, Validators.maxLength(120)]],
    contrasena: ['', [Validators.required]],
    repetir: ['', [Validators.required]],
    aceptoPrivacidad: [false, [Validators.requiredTrue]],
  });

  protected get noCoinciden(): boolean {
    const { contrasena, repetir } = this.form.getRawValue();
    return !!repetir && contrasena !== repetir;
  }

  constructor() {
    // La informativa manda a /acceso?modo=registro cuando se pulsa "Crear cuenta"
    const esRestablecer = this.route.snapshot.routeConfig?.path === 'restablecer';
    const modo = esRestablecer ? 'restablecer' : this.route.snapshot.queryParamMap.get('modo') === 'registro' ? 'registro' : 'login';
    this.aplicarModo(modo);
    if (!esRestablecer && this.auth.autenticado()) this.router.navigateByUrl(this.auth.rutaInicial());
  }

  protected cambiarModo(modo: Exclude<Modo, 'restablecer'>): void {
    if (modo === this.modo()) return;
    this.aplicarModo(modo);
    this.error.set('');
    this.enviado.set('');
  }

  protected enviar(): void {
    if (this.cargando()) return;
    this.error.set('');
    if (this.modo() === 'restablecer') {
      if (!this.token || this.form.invalid || this.noCoinciden) {
        this.form.markAllAsTouched();
        return;
      }
      this.cargando.set(true);
      this.auth.restablecer(this.token, this.form.getRawValue().contrasena).subscribe({
        next: r => {
          this.feedback.exito(r.mensaje);
          this.router.navigateByUrl('/acceso');
        },
        error: (e: HttpErrorResponse) => {
          this.cargando.set(false);
          this.error.set(mensajeDeError(e, 'No se pudo cambiar la contraseña.'));
        },
      });
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    if (this.modo() === 'olvide') {
      this.pedirEnlace();
      return;
    }

    const { nombre, correo, contrasena } = this.form.getRawValue();
    const correoLimpio = correo.trim().toLowerCase();
    const registro = this.modo() === 'registro';
    this.cargando.set(true);

    const peticion = registro
      ? this.auth.registro({ nombre: nombre.trim(), correo: correoLimpio, contrasena })
      : this.auth.login({ correo: correoLimpio, contrasena });

    peticion.subscribe({
      next: () => {
        this.cargando.set(false);
        if (registro) this.feedback.exito('Cuenta creada. Ahora decide si activas tu suscripción.');
        this.router.navigateByUrl(this.auth.rutaInicial());
      },
      error: (e: HttpErrorResponse) => {
        this.cargando.set(false);
        this.error.set(mensajeDeError(e, registro ? 'No se pudo crear la cuenta.' : 'No se pudo iniciar sesión.'));
      },
    });
  }

  // El backend responde igual exista o no el correo
  private pedirEnlace(): void {
    this.cargando.set(true);
    this.auth.olvide(this.form.getRawValue().correo.trim().toLowerCase()).subscribe({
      next: r => { this.cargando.set(false); this.enviado.set(r.mensaje); },
      error: (e: HttpErrorResponse) => {
        this.cargando.set(false);
        this.error.set(mensajeDeError(e, 'No se pudo enviar el correo. Inténtalo más tarde.'));
      },
    });
  }

  private aplicarModo(modo: Modo): void {
    this.modo.set(modo);
    const { nombre, correo, aceptoPrivacidad, contrasena, repetir } = this.form.controls;
    if (modo === 'restablecer') {
      nombre.disable();
      correo.disable();
      aceptoPrivacidad.disable();
      contrasena.enable();
      repetir.enable();
      contrasena.setValidators([Validators.required, Validators.minLength(8), Validators.maxLength(72)]);
      repetir.setValidators([Validators.required]);
      contrasena.updateValueAndValidity();
      repetir.updateValueAndValidity();
      return;
    }
    repetir.disable();
    if (modo === 'olvide') {
      nombre.disable();
      correo.enable();
      aceptoPrivacidad.disable();
      contrasena.disable();   // solo se pide el correo
      return;
    }
    contrasena.enable();
    correo.enable();
    if (modo === 'registro') {
      nombre.enable();
      aceptoPrivacidad.enable();
      contrasena.setValidators([Validators.required, Validators.minLength(8), Validators.maxLength(72)]);
    } else {
      nombre.disable();
      aceptoPrivacidad.disable();
      contrasena.setValidators([Validators.required]);
    }
    contrasena.updateValueAndValidity();
  }
}
