import { Injectable } from '@angular/core';
import { ToastController } from '@ionic/angular/standalone';

@Injectable({ providedIn: 'root' })
export class ToastService {

  constructor(private toastCtrl: ToastController) {}

  async success(message: string): Promise<void> {
    await this.show(message, 'checkmark-circle-outline', 'tucan-toast tucan-toast--success');
  }

  async error(message: string): Promise<void> {
    await this.show(message, 'alert-circle-outline', 'tucan-toast tucan-toast--error');
  }

  async info(message: string): Promise<void> {
    await this.show(message, 'information-circle-outline', 'tucan-toast tucan-toast--info');
  }

  private async show(message: string, icon: string, cssClass: string): Promise<void> {
    const toast = await this.toastCtrl.create({
      message,
      duration: 3000,
      icon,
      position: 'top',
      cssClass,
      buttons: [{ icon: 'close-outline', role: 'cancel', side: 'end' }],
    });
    await toast.present();
  }
}
