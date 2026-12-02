import { TestBed } from '@angular/core/testing';
import { CanActivateFn } from '@angular/router';
import { suscripcionGuard } from './suscripcion-guard';

describe('suscripcionGuardGuard', () => {
  const executeGuard: CanActivateFn = (...guardParameters) =>
    TestBed.runInInjectionContext(() => suscripcionGuard(...guardParameters));

  beforeEach(() => {
    TestBed.configureTestingModule({});
  });

  it('should be created', () => {
    expect(executeGuard).toBeTruthy();
  });
});
