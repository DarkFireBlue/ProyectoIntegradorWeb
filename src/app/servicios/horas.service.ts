// Horas libres por día y plan para la gráfica de pastel
import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { PlanHoras } from '../modelos/horas.model';
import { API_URL } from './api-url';

const ETIQUETAS: Record<PlanHoras['segmentos'][number]['clave'], string> = {
  completadas: 'Completadas',
  pendientes: 'Por hacer',
  libre: 'Libres',
};

@Injectable({ providedIn: 'root' })
export class HorasService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_URL}/horas`;

  plan(fecha?: string): Observable<PlanHoras> {
    return this.http.get<PlanHoras>(this.url, { params: fecha ? new HttpParams().set('fecha', fecha) : undefined });
  }
  definir(horas: number, fecha?: string): Observable<PlanHoras> {
    return this.http.put<PlanHoras>(this.url, { horas, ...(fecha ? { fecha } : {}) });
  }

  datosGraficaHoras(plan: PlanHoras) {
    const segmentos = plan.segmentos.filter(segmento => segmento.horas > 0);
    const total = segmentos.reduce((suma, segmento) => suma + segmento.horas, 0);
    let acumulado = 0;
    const trozos = segmentos.map(segmento => {
      const porcentaje = (segmento.horas / total) * 100;
      const trozo = {
        clave: segmento.clave,
        dash: `${porcentaje} ${100 - porcentaje}`,
        offset: -acumulado,
      };
      acumulado += porcentaje;
      return trozo;
    });

    return {
      leyenda: plan.segmentos.map(segmento => ({
        clave: segmento.clave,
        etiqueta: ETIQUETAS[segmento.clave],
        horas: segmento.horas,
      })),
      trozos,
      resumen: `Horas libres ${plan.horasLibres}. Completadas ${plan.horasCompletadas}, por hacer ${plan.horasPendientes}, sobrantes ${plan.horasSobrantes}.`,
    };
  }
}
