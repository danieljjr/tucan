import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-tucan-button',
  standalone: true,
  templateUrl: './tucan-button.component.html',
  styleUrls: ['./tucan-button.component.scss'],
})
export class TucanButtonComponent {
  @Input() variant: 'yellow' | 'green' | 'outline' = 'yellow';
  @Input() label = 'Button';
}
