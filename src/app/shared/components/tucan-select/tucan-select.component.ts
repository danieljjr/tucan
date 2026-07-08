import {
  Component, Input, Output, EventEmitter,
  OnInit, OnDestroy, ElementRef, HostListener,
  ChangeDetectionStrategy, ChangeDetectorRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';

export interface TucanSelectOption {
  value: string;
  label: string;
}

@Component({
  selector: 'app-tucan-select',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  templateUrl: './tucan-select.component.html',
  styleUrls: ['./tucan-select.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TucanSelectComponent implements OnInit, OnDestroy {
  @Input() options: TucanSelectOption[] = [];
  @Input() placeholder = 'Seleccionar';
  @Input() value = '';
  @Output() valueChange = new EventEmitter<string>();

  open = false;

  get selectedLabel(): string {
    if (!this.value) return this.placeholder;
    return this.options.find(o => o.value === this.value)?.label ?? this.placeholder;
  }

  get isDefault(): boolean {
    return !this.value;
  }

  constructor(
    private elRef: ElementRef,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {}
  ngOnDestroy(): void {}

  toggle(): void {
    this.open = !this.open;
    this.cdr.markForCheck();
  }

  select(option: TucanSelectOption): void {
    this.value = option.value;
    this.valueChange.emit(option.value);
    this.open = false;
    this.cdr.markForCheck();
  }

  @HostListener('document:click', ['$event'])
  onDocClick(e: MouseEvent): void {
    if (!this.elRef.nativeElement.contains(e.target)) {
      if (this.open) {
        this.open = false;
        this.cdr.markForCheck();
      }
    }
  }

  @HostListener('document:keydown.escape')
  onEsc(): void {
    if (this.open) {
      this.open = false;
      this.cdr.markForCheck();
    }
  }
}
