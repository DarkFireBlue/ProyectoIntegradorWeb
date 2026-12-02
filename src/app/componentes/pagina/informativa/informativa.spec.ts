import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Informativa } from './informativa';

describe('Informativa', () => {
  let component: Informativa;
  let fixture: ComponentFixture<Informativa>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Informativa],
    }).compileComponents();

    fixture = TestBed.createComponent(Informativa);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
