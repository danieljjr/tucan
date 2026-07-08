import { Component } from '@angular/core';
import { IonicModule } from '@ionic/angular';
import { RouterModule } from '@angular/router';
import { MainHeaderComponent } from 'src/app/shared/components/main-header/main-header.component';

/**
 * Shell de la parte pública: mantiene el header/nav fijo y solo
 * cambia el contenido de la ruta hija en el router-outlet.
 */
@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [IonicModule, RouterModule, MainHeaderComponent],
  template: `
    <ion-content fullscreen>
      <main class="landing">
        <app-main-header />
        <router-outlet />
      </main>
    </ion-content>
  `,
  styleUrls: ['./main-layout.page.scss'],
})
export class MainLayoutPage {}
