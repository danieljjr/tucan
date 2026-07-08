import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';

import { BannerFormDialogComponent } from './banner-form-dialog.component';

describe('BannerFormDialogComponent', () => {
  let component: BannerFormDialogComponent;
  let fixture: ComponentFixture<BannerFormDialogComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [BannerFormDialogComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(BannerFormDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
