importScripts('https://www.gstatic.com/firebasejs/10.12.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.12.0/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: 'AIzaSyCR1cudxe8MlUVOrNbmukHRu5JDw_ErRFg',
  authDomain: 'tucan-de-oro-32245.firebaseapp.com',
  projectId: 'tucan-de-oro-32245',
  storageBucket: 'tucan-de-oro-32245.firebasestorage.app',
  messagingSenderId: '723637283411',
  appId: '1:723637283411:web:adc9a9b02cd878397174a6',
});

const messaging = firebase.messaging();

// Reenvía los mensajes data-only recibidos en background a las pestañas
// abiertas, para que el juego de bingo actualice bolitas y cartones.
messaging.onBackgroundMessage((payload) => {
  console.log('[FCM][service-worker] Push recibido en background:', payload);
  self.clients
    .matchAll({ type: 'window', includeUncontrolled: true })
    .then((clients) => {
      clients.forEach((client) =>
        client.postMessage({ type: 'FCM_BG_MESSAGE', payload })
      );
    });
});
