import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';

import { SidebarCardComponent } from './sidebar-card.component';

describe('SidebarCardComponent', () => {
  let component: SidebarCardComponent;
  let fixture: ComponentFixture<SidebarCardComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [SidebarCardComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(SidebarCardComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
