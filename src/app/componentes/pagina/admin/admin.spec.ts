import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { of } from 'rxjs';
import { MisionAdmin } from '../../../modelos/admin.model';
import { AdminService } from '../../../servicios/admin.service';
import { AuthService } from '../../../servicios/auth.service';
import { Admin } from './admin';

describe('Admin', () => {
  let component: Admin;
  let fixture: ComponentFixture<Admin>;
  const misiones: MisionAdmin[] = [
    { id: 1, titulo: 'Fácil reciente', dificultad: 'facil', usuarioId: 1, usuarioNombre: 'Ana', usuarioCorreo: 'ana@example.com', creadaEn: new Date().toISOString() },
    { id: 2, titulo: 'Difícil reciente', dificultad: 'dificil', usuarioId: 2, usuarioNombre: 'Luis', usuarioCorreo: 'luis@example.com', creadaEn: new Date().toISOString() },
    { id: 3, titulo: 'Difícil antigua', dificultad: 'dificil', usuarioId: 3, usuarioNombre: 'Eva', usuarioCorreo: 'eva@example.com', creadaEn: new Date(Date.now() - 40 * 24 * 60 * 60 * 1000).toISOString() },
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Admin],
      providers: [
        { provide: AdminService, useValue: { usuarios: () => of([]), misiones: () => of(misiones) } },
        { provide: AuthService, useValue: { usuario: signal(null) } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Admin);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('combines difficulty and creation-date quick filters', () => {
    const pestanaMisiones = fixture.nativeElement.querySelectorAll('[role="tab"]')[1] as HTMLButtonElement;
    pestanaMisiones.click();
    fixture.detectChanges();

    const botones = Array.from(fixture.nativeElement.querySelectorAll('.filtro-rapido')) as HTMLButtonElement[];
    botones.find(b => b.textContent?.trim() === 'Difícil')?.click();
    botones.find(b => b.textContent?.trim() === 'Últimos 7 días')?.click();
    fixture.detectChanges();

    const filas = Array.from(fixture.nativeElement.querySelectorAll('tbody tr')) as HTMLTableRowElement[];
    expect(filas.map(f => f.textContent).join(' ')).toContain('Difícil reciente');
    expect(filas.map(f => f.textContent).join(' ')).not.toContain('Difícil antigua');
    expect(filas.map(f => f.textContent).join(' ')).not.toContain('Fácil reciente');
  });
});
