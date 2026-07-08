import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RafflesPage } from './raffles.page';

describe('RafflesPage', () => {
  let component: RafflesPage;
  let fixture: ComponentFixture<RafflesPage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(RafflesPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
