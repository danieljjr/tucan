import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { initializeApp, getApps } from 'firebase/app';
import { getMessaging, getToken, onMessage, Messaging } from 'firebase/messaging';

import { environment } from 'src/environments/environment';

const FCM_TOKEN_KEY = 'tucan_fcm_token';

@Injectable({ providedIn: 'root' })
export class NotificationService {

  private readonly apiUrl = environment.apiUrl;
  private messaging: Messaging | null = null;

  constructor(private http: HttpClient) {
    this.initFirebase();
  }

  private initFirebase(): void {
    if (!getApps().length) {
      initializeApp(environment.firebase);
    }
    this.messaging = getMessaging();
    this.logIncomingMessages();
  }

  /** Log de TODO lo que llegue de Firebase (foreground y background) */
  private logIncomingMessages(): void {
    if (this.messaging) {
      onMessage(this.messaging, (payload) => {
        console.log('[FCM][foreground] Push recibido:', payload);
      });
    }

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', (event) => {
        if (event.data?.type === 'FCM_BG_MESSAGE') {
          console.log('[FCM][background→tab] Push recibido:', event.data.payload);
        }
      });
    }
  }

  async getFcmToken(): Promise<string | null> {
    try {
      if (!('serviceWorker' in navigator) || !('Notification' in window)) return null;
      if (!this.messaging) return null;

      const sw = await navigator.serviceWorker.register('/firebase-messaging-sw.js');
      await navigator.serviceWorker.ready;

      const permission = await Notification.requestPermission();
      if (permission !== 'granted') return null;

      return await getToken(this.messaging, {
        vapidKey: environment.firebaseVapidKey,
        serviceWorkerRegistration: sw,
      });
    } catch (error) {
      console.error('Error getting FCM token:', error);
      return null;
    }
  }

  getStoredToken(): string | null {
    return localStorage.getItem(FCM_TOKEN_KEY);
  }

  private storeToken(token: string): void {
    localStorage.setItem(FCM_TOKEN_KEY, token);
  }

  async syncToken(serverToken: string | null | undefined, userUuid: string): Promise<void> {
    const fcmToken = await this.getFcmToken();
    if (!fcmToken) return;

    if (fcmToken !== serverToken) {
      await firstValueFrom(this.setServerToken(fcmToken, userUuid));
      this.storeToken(fcmToken);
    }
  }

  private setServerToken(token: string, userUuid: string) {
    return this.http.post<void>(
      `${this.apiUrl}/auth/set-notification-token`,
      { token },
      {
        withCredentials: true,
        headers: { useruuid: userUuid },
      },
    );
  }
}
