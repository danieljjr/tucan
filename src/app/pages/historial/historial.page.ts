import { Component } from '@angular/core';
import { IonicModule } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { ticketOutline } from 'ionicons/icons';

@Component({
  selector: 'app-historial',
  standalone: true,
  imports: [IonicModule],
  templateUrl: './historial.page.html',
  styleUrls: ['./historial.page.scss'],
})
export class HistorialPage {
  constructor() {
    addIcons({ ticketOutline });
  }
}
