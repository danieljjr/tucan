import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth-guard';
import { cashierGuard } from './core/guards/cashier-guard';
import { loggedInGuard } from './core/guards/logged-in-guard';

export const routes: Routes = [
  {
    // Shell público: header/nav persistente, solo cambia el contenido
    path: '',
    loadComponent: () =>
      import('./pages/main-layout/main-layout.page').then((m) => m.MainLayoutPage),
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./pages/home/home.page').then((m) => m.HomePage),
      },
      {
        path: 'sorteos',
        loadComponent: () =>
          import('./pages/sorteos/sorteos.page').then((m) => m.SorteosPage),
      },
      {
        path: 'contacto',
        loadComponent: () =>
          import('./pages/contacto/contacto.page').then((m) => m.ContactoPage),
      },
      {
        path: 'historial',
        canActivate: [loggedInGuard],
        loadComponent: () =>
          import('./pages/historial/historial.page').then((m) => m.HistorialPage),
      },
    ],
  },
  {
    path: 'newPassword/:token',
    loadComponent: () =>
      import('./pages/new-password/new-password.page').then((m) => m.NewPasswordPage),
  },
  {
    path: 'bingo-game',
    loadComponent: () =>
      import('./pages/bingo-game/bingo-game.page').then((m) => m.BingoGamePage),
  },
  {
    path: 'backoffice',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./pages/backoffice/backoffice.page').then((m) => m.BackofficePage),
    children: [
      {
        path: '',
        redirectTo: 'usuarios',
        pathMatch: 'full',
      },
      {
        path: 'usuarios',
        canActivate: [cashierGuard],
        loadComponent: () =>
          import('./pages/backoffice/pages/users/users.page').then((m) => m.UsersPage),
      },
      {
        path: 'sorteos',
        canActivate: [cashierGuard],
        loadComponent: () =>
          import('./pages/backoffice/pages/raffles/raffles.page').then((m) => m.RafflesPage),
      },
      {
        path: 'reportes',
        canActivate: [cashierGuard],
        loadComponent: () =>
          import('./pages/backoffice/pages/reports/reports.page').then((m) => m.ReportsPage),
      },
      {
        path: 'banners',
        canActivate: [cashierGuard],
        loadComponent: () =>
          import('./pages/backoffice/pages/banners/banners.page').then((m) => m.BannersPage),
      },
      {
        path: 'clientes',
        loadComponent: () =>
          import('./pages/backoffice/pages/clients/clients.page').then((m) => m.ClientsPage),
      },
      {
        path: 'cartones',
        canActivate: [cashierGuard],
        loadComponent: () =>
          import('./pages/backoffice/pages/bingo-cards/bingo-cards.page').then((m) => m.BingoCardsPage),
      },
      {
        path: 'sorteo-form',
        canActivate: [cashierGuard],
        loadComponent: () =>
          import('./pages/backoffice/pages/raffle-form/raffle-form.page').then((m) => m.RaffleFormPage),
      },
      {
        path: 'asignar-sorteo',
        loadComponent: () =>
          import('./pages/backoffice/pages/assign-raffle/assign-raffle.page').then((m) => m.AssignRafflePage),
      },
      {
        path: 'ver-cartones',
        loadComponent: () =>
          import('./pages/backoffice/pages/client-cartones/client-cartones.page').then((m) => m.ClientCartonesPage),
      },
      {
        path: 'consola',
        loadComponent: () =>
          import('./pages/backoffice/pages/consola/consola.page').then((m) => m.ConsolaPage),
      },
      {
        path: 'game-console/:raffleUuid',
        loadComponent: () =>
          import('./pages/backoffice/pages/consola/game-console/game-console.page').then((m) => m.GameConsolePage),
      },
    ],
  },
];
