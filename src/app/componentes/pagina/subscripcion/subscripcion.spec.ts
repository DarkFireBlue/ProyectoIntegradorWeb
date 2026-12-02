import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Suscripcion } from './subscripcion';

describe('Suscripcion', () => {
  let component: Suscripcion;
  let fixture: ComponentFixture<Suscripcion>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Suscripcion],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(Suscripcion);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
