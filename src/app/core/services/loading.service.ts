import { Injectable } from '@angular/core';
import { LoadingController } from '@ionic/angular/standalone';

@Injectable({ providedIn: 'root' })
export class LoadingService {

  private loader?: HTMLIonLoadingElement;
  private count = 0;
  private showPromise?: Promise<void>;

  constructor(private loadingCtrl: LoadingController) {}

  show(message = ''): void {
    this.count++;
    if (this.count === 1) {
      this.showPromise = this.create(message);
    }
  }

  hide(): void {
    this.count = Math.max(0, this.count - 1);
    if (this.count === 0) {
      this.dismiss();
    }
  }

  private async create(message: string): Promise<void> {
    try {
      this.loader = await this.loadingCtrl.create({
        message,
        spinner: 'bubbles',
        cssClass: 'tucan-loading',
        backdropDismiss: false,
      });
      await this.loader.present();
    } catch {
      this.loader = undefined;
    }
  }

  private async dismiss(): Promise<void> {
    try {
      await this.showPromise;
    } catch { /* ignorar error de creación */ }

    try {
      await this.loadingCtrl.dismiss();
    } catch { /* ya cerrado o nunca se abrió */ }

    this.loader = undefined;
    this.showPromise = undefined;
  }
}
