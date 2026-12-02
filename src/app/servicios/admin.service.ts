//Manda y recibe datos de la administración. Se encarga de la gestión de usuarios y misiones.

import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { MisionAdmin, UsuarioAdmin } from '../modelos/admin.model';
import { API_URL } from './api-url';
@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly http = inject(HttpClient); private readonly url = `${API_URL}/admin`;
  usuarios(): Observable<UsuarioAdmin[]> { return this.http.get<UsuarioAdmin[]>(`${this.url}/usuarios`); }
  cambiarEstadoUsuario(id: number, activo: boolean): Observable<UsuarioAdmin> { return this.http.patch<UsuarioAdmin>(`${this.url}/usuarios/${id}`, { activo }); }
  misiones(): Observable<MisionAdmin[]> { return this.http.get<MisionAdmin[]>(`${this.url}/misiones`); }
  eliminarMision(id: number, motivo?: string): Observable<void> { return this.http.delete<void>(`${this.url}/misiones/${id}`, { body: motivo ? { motivo } : {} }); }
}
