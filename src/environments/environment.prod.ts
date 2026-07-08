export const environment = {
  production: true,
  // Relativo: Netlify hace de proxy hacia Heroku (ver netlify.toml).
  // Mismo origen que el front → sin CORS y cookies first-party.
  apiUrl: '/api',
  firebase: {
    apiKey: 'AIzaSyCR1cudxe8MlUVOrNbmukHRu5JDw_ErRFg',
    authDomain: 'tucan-de-oro-32245.firebaseapp.com',
    projectId: 'tucan-de-oro-32245',
    storageBucket: 'tucan-de-oro-32245.firebasestorage.app',
    messagingSenderId: '723637283411',
    appId: '1:723637283411:web:adc9a9b02cd878397174a6',
    measurementId: 'G-509RF09SC4',
  },
  firebaseVapidKey: 'BIbhaIi5j0EVxMSil3LNpG3q_D0ghFs9Dc2bMh8qkQzu6OfFODLgrUacTulbTsC0tER4LpIA66Coptapf7gxZ8E',
};
