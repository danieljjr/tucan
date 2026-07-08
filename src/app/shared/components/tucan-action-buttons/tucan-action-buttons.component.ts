import { Component, Input, Output, EventEmitter } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-tucan-action-buttons',
  standalone: true,
  imports: [MatIconModule, MatTooltipModule, CommonModule],
  templateUrl: './tucan-action-buttons.component.html',
  styleUrls: ['./tucan-action-buttons.component.scss'],
})
export class TucanActionButtonsComponent {
  @Input() showEdit = true;
  @Input() showDelete = true;
  @Output() edit = new EventEmitter<void>();
  @Output() delete = new EventEmitter<void>();
}
