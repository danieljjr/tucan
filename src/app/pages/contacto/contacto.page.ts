import { Component } from '@angular/core';
import { IonicModule } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { logoWhatsapp, personOutline, timeOutline } from 'ionicons/icons';

@Component({
  selector: 'app-contacto',
  standalone: true,
  imports: [IonicModule],
  templateUrl: './contacto.page.html',
  styleUrls: ['./contacto.page.scss'],
})
export class ContactoPage {
  // TODO: Obtener datos del cajero asignado al usuario desde el API
  cashierName = 'Tu Cajero Asignado';
  // TODO: Reemplazar con el número real del cajero
  cashierPhone = '50600000000';

  constructor() {
    addIcons({ logoWhatsapp, personOutline, timeOutline });
  }

  get whatsappUrl(): string {
    const text = encodeURIComponent('Hola! Necesito ayuda con mi cuenta de Tucán de Oro.');
    return `https://wa.me/${this.cashierPhone}?text=${text}`;
  }
}
