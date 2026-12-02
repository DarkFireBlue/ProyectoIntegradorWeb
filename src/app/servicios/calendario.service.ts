// Manda y recfibe datos del calendario. Se encarga de la sincronización con Google Calendar y de mantener el estado de la conexión.

import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { EstadoGoogleCalendar, RespuestaCalendario, ResultadoSincronizacion } from '../modelos/calendario.model';
import { API_URL } from './api-url';
@Injectable({ providedIn: 'root' })
export class CalendarioService {
  private readonly http = inject(HttpClient); private readonly url = `${API_URL}/calendario`;
  obtenerMes(anio: number, mes: number): Observable<RespuestaCalendario> { return this.http.get<RespuestaCalendario>(this.url, { params: new HttpParams().set('anio', anio).set('mes', mes) }); }
  estadoGoogle(): Observable<EstadoGoogleCalendar> { return this.http.get<EstadoGoogleCalendar>(`${this.url}/google/estado`); }
  urlAutorizacion(): Observable<{ url: string }> { return this.http.get<{ url: string }>(`${this.url}/google/autorizar`); }
  sincronizar(): Observable<ResultadoSincronizacion> { return this.http.post<ResultadoSincronizacion>(`${this.url}/google/sincronizar`, {}); }
  desconectar(): Observable<void> { return this.http.delete<void>(`${this.url}/google`); }
}
