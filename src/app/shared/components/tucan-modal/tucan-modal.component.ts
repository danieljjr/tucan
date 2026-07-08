import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-tucan-modal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './tucan-modal.component.html',
  styleUrls: ['./tucan-modal.component.scss'],
})
export class TucanModalComponent {
  @Input() title = '';
  @Input() submitLabel = '';
  @Input() shake = false;
  @Input() maxWidth = '460px';
  @Input() showBrand = false;
  @Output() closed = new EventEmitter<void>();
}
