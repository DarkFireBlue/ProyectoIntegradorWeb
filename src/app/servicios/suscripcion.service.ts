//sabe de la suscripción del usuario, incluyendo la creación de órdenes de pago, captura de pagos y cancelación de suscripciones.

import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { OrdenPago, ResultadoPago, SolicitudOrden, Suscripcion } from '../modelos/suscripcion.model';
import { API_URL } from './api-url';
@Injectable({ providedIn: 'root' })
export class SuscripcionService {
  private readonly http = inject(HttpClient); private readonly url = `${API_URL}/suscripcion`;
  obtener(): Observable<Suscripcion> { return this.http.get<Suscripcion>(this.url); }
  crearOrden(d: SolicitudOrden): Observable<OrdenPago> { return this.http.post<OrdenPago>(`${this.url}/orden`, d); }
  capturarOrden(ordenId: string): Observable<ResultadoPago> { return this.http.post<ResultadoPago>(`${this.url}/capturar`, { ordenId }); }
  cancelar(): Observable<Suscripcion> { return this.http.post<Suscripcion>(`${this.url}/cancelar`, {}); }
}
