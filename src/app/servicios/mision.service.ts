//envia y recibe datos de misiones, como crear, editar, eliminar y completar misiones.

import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Mision, MisionEditForm, MisionForm, ResultadoCompletar } from '../modelos/mision.model';
import { API_URL } from './api-url';
@Injectable({ providedIn: 'root' })
export class MisionService {
  private readonly http = inject(HttpClient); private readonly url = `${API_URL}/misiones`;
  listar(): Observable<Mision[]> { return this.http.get<Mision[]>(this.url); }
  crear(d: MisionForm): Observable<Mision> { return this.http.post<Mision>(this.url, d); }
  editar(id: number, d: MisionEditForm): Observable<Mision> { return this.http.put<Mision>(`${this.url}/${id}`, d); }
  eliminar(id: number): Observable<void> { return this.http.delete<void>(`${this.url}/${id}`); }
  completar(id: number): Observable<ResultadoCompletar> { return this.http.post<ResultadoCompletar>(`${this.url}/${id}/completar`, {}); }
}
