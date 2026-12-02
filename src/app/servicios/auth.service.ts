// Se encarga de la autenticación y de mantener la sesión del usuario. Guarda el token JWT en localStorage y lo agrega a las peticiones HTTP.

import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal, computed } from '@angular/core';
import { Observable, firstValueFrom, map, tap } from 'rxjs';
import { Usuario } from '../modelos/usuario.model';
import { API_URL } from './api-url';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly tokenKey = 'pphix_token';
  readonly usuario = signal<Usuario | null>(null);
  readonly autenticado = computed(() => !!this.usuario() && !!this.obtenerToken());
  estaAutenticado(): boolean { return !!this.obtenerToken(); }
  obtenerToken(): string | null { return typeof localStorage === 'undefined' ? null : localStorage.getItem(this.tokenKey); }
  tieneAcceso(): boolean { return !!this.usuario()?.suscripcionActiva || this.esAdmin(); }
  esAdmin(): boolean { return this.usuario()?.rol === 'admin'; }
  tieneRol(roles: string[]): boolean { return !!this.usuario() && roles.includes(this.usuario()!.rol); }
  rutaInicial(): string {
    const usuario = this.usuario();
    if (usuario?.rol === 'admin') return '/admin';
    return usuario?.suscripcionActiva ? '/tablero' : '/';   // sin suscripción regresa a la informativa para decidir si paga
  }
  // Olvidé mi contraseña: el correo trae un enlace /restablecer?token=...
  olvide(correo: string): Observable<{ mensaje: string }> { return this.http.post<{ mensaje: string }>(`${API_URL}/sesion/olvide`, { correo }); }
  restablecer(token: string, contrasena: string): Observable<{ mensaje: string }> { return this.http.post<{ mensaje: string }>(`${API_URL}/sesion/restablecer`, { token, contrasena }); }
  // Recupera la sesión guardada antes de que arranque el router (si no hay red conserva el token)
  restaurar(): Promise<unknown> {
    if (!this.estaAutenticado()) return Promise.resolve();
    return firstValueFrom(this.refrescar()).catch((e: HttpErrorResponse) => { if (e.status !== 0) this.cerrarSesion(); });
  }
  login(datos: { correo: string; contrasena: string }): Observable<Usuario> {
    return this.http.post<{ token: string; usuario: Usuario }>(`${API_URL}/sesion/login`, datos).pipe(tap(r => this.guardar(r)), map(r => r.usuario));
  }
  registro(datos: { nombre: string; correo: string; contrasena: string }): Observable<Usuario> {
    return this.http.post<{ token: string; usuario: Usuario }>(`${API_URL}/sesion/registro`, datos).pipe(tap(r => this.guardar(r)), map(r => r.usuario));
  }
  refrescar(): Observable<Usuario> { return this.http.get<Usuario>(`${API_URL}/sesion/yo`).pipe(tap(u => this.usuario.set(u))); }
  actualizarUsuario(usuario: Usuario): void { this.usuario.set(usuario); }
  cerrarSesion(): void { if (typeof localStorage !== 'undefined') localStorage.removeItem(this.tokenKey); this.usuario.set(null); }
  private guardar(r: { token: string; usuario: Usuario }): void { if (typeof localStorage !== 'undefined') localStorage.setItem(this.tokenKey, r.token); this.usuario.set(r.usuario); }
}
