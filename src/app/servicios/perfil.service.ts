// Se encarga de la gestión del perfil del usuario, incluyendo la visualización de información y la actualización de datos.

import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { CatalogoMarcos, ResultadoCompraMarco } from '../modelos/marco.model';
import { PerfilCompleto } from '../modelos/perfil.model';
import { DatosPerfil, Usuario } from '../modelos/usuario.model';
import { API_URL } from './api-url';
@Injectable({ providedIn: 'root' })
export class PerfilService {
  private readonly http = inject(HttpClient); private readonly url = `${API_URL}/perfil`;
  obtener(): Observable<PerfilCompleto> { return this.http.get<PerfilCompleto>(this.url); }
  marcos(): Observable<CatalogoMarcos> { return this.http.get<CatalogoMarcos>(`${this.url}/marcos`); }
  comprarMarco(clave: string, confirmar = false): Observable<ResultadoCompraMarco> { return this.http.post<ResultadoCompraMarco>(`${this.url}/marcos/${clave}/comprar`, { confirmar }); }
  actualizar(d: DatosPerfil): Observable<Usuario> { return this.http.put<Usuario>(this.url, d); }
}
