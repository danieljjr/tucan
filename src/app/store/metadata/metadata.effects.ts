import { Injectable } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { forkJoin, of } from 'rxjs';
import { catchError, map, switchMap, withLatestFrom, filter } from 'rxjs/operators';

import { AppState } from '../app.state';
import { AuthActions } from '../auth/auth.actions';
import { MetadataActions } from './metadata.actions';
import { selectMetadataLoaded } from './metadata.selectors';
import { UserService } from 'src/app/core/services/user.service';
import { RaffleService } from 'src/app/core/services/raffle.service';
import { BingoCardService } from 'src/app/core/services/bingo-card.service';
import { BannerService } from 'src/app/core/services/banner.service';

@Injectable()
export class MetadataEffects {

  /** Carga la metadata cuando el usuario se autentica. No recarga si ya está en el store. */
  loadOnLogin$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AuthActions.setUser),
      withLatestFrom(this.store.select(selectMetadataLoaded)),
      filter(([, loaded]) => !loaded),
      switchMap(() =>
        forkJoin({
          userRoles:      this.userSvc.ensureRoles(),
          userStatuses:   this.userSvc.ensureStatuses(),
          raffleStatuses: this.raffleSvc.ensureStatuses(),
          winningTypes:   this.raffleSvc.ensureWinningTypes(),
          raffleTypes:    this.raffleSvc.ensureRaffleTypes(),
          bingoStatuses:  this.bingoCdSvc.ensureStatuses(),
          devices:        this.bannerSvc.getDevices(),
        }).pipe(
          map(data => MetadataActions.loadSuccess(data)),
          catchError(err =>
            of(MetadataActions.loadFailure({ error: err?.message ?? 'Error cargando metadata' }))
          )
        )
      )
    )
  );

  /** Limpia la metadata cuando el usuario cierra sesión */
  clearOnLogout$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AuthActions.clearUser),
      map(() => MetadataActions.clear())
    )
  );

  constructor(
    private actions$:   Actions,
    private store:      Store<AppState>,
    private userSvc:    UserService,
    private raffleSvc:  RaffleService,
    private bingoCdSvc: BingoCardService,
    private bannerSvc:  BannerService,
  ) {}
}
