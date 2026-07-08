import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';

import { TucanButtonComponent } from './tucan-button.component';

describe('TucanButtonComponent', () => {
  let component: TucanButtonComponent;
  let fixture: ComponentFixture<TucanButtonComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [TucanButtonComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(TucanButtonComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
