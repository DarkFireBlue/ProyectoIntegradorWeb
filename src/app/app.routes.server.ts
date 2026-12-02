import { RenderMode, ServerRoute } from '@angular/ssr';

// La sesión vive en el navegador (localStorage), por eso no se prerenderiza.
export const serverRoutes: ServerRoute[] = [{ path: '**', renderMode: RenderMode.Client }];
