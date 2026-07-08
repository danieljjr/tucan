import { Component, Input, Output, EventEmitter, HostBinding, ViewEncapsulation } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-tucan-table-card',
  standalone: true,
  imports: [MatIconModule, FormsModule],
  templateUrl: './tucan-table-card.component.html',
  styleUrls: ['./tucan-table-card.component.scss'],
  encapsulation: ViewEncapsulation.None,
})
export class TucanTableCardComponent {
  // Evita que el atributo nativo "title" del browser muestre un tooltip en todo el componente
  @HostBinding('attr.title') protected readonly nativeTitle = null;

  @Input() title = '';
  @Input() description = '';
  @Input() newLabel = '';
  @Input() searchPlaceholder = 'Buscar...';
  @Output() newClicked = new EventEmitter<void>();
  @Output() searchChanged = new EventEmitter<string>();

  searchTerm = '';

  onSearch(): void {
    this.searchChanged.emit(this.searchTerm.trim().toLowerCase());
  }
}
