import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';

import { RaffleFormDialogComponent } from './raffle-form-dialog.component';

describe('RaffleFormDialogComponent', () => {
  let component: RaffleFormDialogComponent;
  let fixture: ComponentFixture<RaffleFormDialogComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [RaffleFormDialogComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(RaffleFormDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
