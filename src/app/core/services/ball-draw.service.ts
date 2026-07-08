import { Injectable, NgZone, OnDestroy } from '@angular/core';
import { Subject } from 'rxjs';
import { initializeApp, getApps } from 'firebase/app';
import { getMessaging, onMessage } from 'firebase/messaging';

import { environment } from 'src/environments/environment';

export interface BallDrawnEvent {
  raffleUuid: string | null;
  number: number;
}

/**
 * Canal de números sorteados vía Firebase Cloud Messaging.
 *
 * El backend envía un mensaje con data:
 *   { number: '42', raffleUuid: '<uuid>' }
 *
 * Cubre dos rutas de entrega:
 *  - App en foreground → onMessage de firebase/messaging
 *  - App en background → firebase-messaging-sw.js relé por postMessage
 */
@Injectable({ providedIn: 'root' })
export class BallDrawService implements OnDestroy {
  private readonly drawn$ = new Subject<BallDrawnEvent>();
  readonly drawnNumber$ = this.drawn$.asObservable();

  private unsubscribeOnMessage: (() => void) | null = null;
  private swListener: ((event: MessageEvent) => void) | null = null;
  private listening = false;

  constructor(private zone: NgZone) {}

  startListening(): void {
    if (this.listening) return;
    this.listening = true;

    // Foreground: la pestaña activa recibe el mensaje directamente
    try {
      if (!getApps().length) {
        initializeApp(environment.firebase);
      }
      this.unsubscribeOnMessage = onMessage(getMessaging(), payload =>
        this.handlePayload(payload.data)
      );
    } catch (error) {
      console.warn('[BallDraw] FCM foreground no disponible:', error);
    }

    // Background: firebase-messaging-sw.js reenvía el payload a las pestañas
    if ('serviceWorker' in navigator) {
      this.swListener = (event: MessageEvent) => {
        if (event.data?.type === 'FCM_BG_MESSAGE') {
          this.handlePayload(event.data.payload?.data);
        }
      };
      navigator.serviceWorker.addEventListener('message', this.swListener);
    }
  }

  stopListening(): void {
    this.unsubscribeOnMessage?.();
    this.unsubscribeOnMessage = null;

    if (this.swListener && 'serviceWorker' in navigator) {
      navigator.serviceWorker.removeEventListener('message', this.swListener);
      this.swListener = null;
    }

    this.listening = false;
  }

  private handlePayload(data?: Record<string, string>): void {
    if (!data || data['number'] == null) return;

    const number = Number(data['number']);
    if (!Number.isInteger(number) || number < 1) return;

    // Los callbacks de FCM corren fuera de la zona de Angular
    this.zone.run(() =>
      this.drawn$.next({ raffleUuid: data['raffleUuid'] ?? null, number })
    );
  }

  ngOnDestroy(): void {
    this.stopListening();
    this.drawn$.complete();
  }
}
