//recibe y envía datos del ranking de usuarios, como posiciones, puntajes y estadísticas.

import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { PerfilPublicoRanking, RespuestaRanking } from '../modelos/ranking.model';
import { API_URL } from './api-url';
@Injectable({ providedIn: 'root' })
export class RankingService {
  private readonly http = inject(HttpClient);
  obtener(limite = 50): Observable<RespuestaRanking> { return this.http.get<RespuestaRanking>(`${API_URL}/ranking`, { params: new HttpParams().set('limite', limite) }); }
  perfil(id: number): Observable<PerfilPublicoRanking> { return this.http.get<PerfilPublicoRanking>(`${API_URL}/ranking/${id}`); }
}
