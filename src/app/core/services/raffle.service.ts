import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, tap } from 'rxjs';
import { environment } from 'src/environments/environment';
import { AssignBingoRequest, BallNumberRequest, Raffle, RaffleStatus, RaffleType, UpdateRaffleStateRequest, WinningType } from 'src/app/models/raffle.models';

@Injectable({ providedIn: 'root' })
export class RaffleService {
  private readonly base = `${environment.apiUrl}`;

  // ── Cache ──────────────────────────────────────────────
  private _statuses:     RaffleStatus[] = [];
  private _winningTypes: WinningType[]  = [];
  private _raffleTypes:  RaffleType[]   = [];
  // ───────────────────────────────────────────────────────

  constructor(private http: HttpClient) {}

  getRaffles(): Observable<Raffle[]> {
    return this.http.get<Raffle[]>(`${this.base}/raffle/get-list`);
  }

  getRafflesByType(): Observable<Raffle[]> {
    return this.http.get<Raffle[]>(`${this.base}/raffle/get-raffles-by-type`);
  }

  getRafflesByTime(): Observable<Raffle[]> {
    return this.http.get<Raffle[]>(`${this.base}/raffle/get-raffles-by-time`);
  }

  createRaffle(formData: FormData): Observable<Raffle> {
    return this.http.post<Raffle>(`${this.base}/raffle`, formData);
  }

  updateRaffle(formData: FormData): Observable<Raffle> {
    return this.http.put<Raffle>(`${this.base}/raffle`, formData);
  }

  deleteRaffle(uuid: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/raffle`, { params: { uuid } });
  }

  /** Cambia el estado del sorteo desde la consola (iniciar / pausar / cerrar) */
  updateState(payload: UpdateRaffleStateRequest): Observable<void> {
    return this.http.post<void>(`${this.base}/raffle/update-state`, payload);
  }

  /** Registra un número sorteado (dispara el push a los jugadores) */
  enterBallNumber(payload: BallNumberRequest): Observable<void> {
    return this.http.post<void>(`${this.base}/raffle/enter-ball-number`, payload);
  }

  /** Elimina un número sorteado ingresado por error */
  removeBallNumber(payload: BallNumberRequest): Observable<void> {
    return this.http.post<void>(`${this.base}/raffle/remove-ball-number`, payload);
  }

  ensureStatuses(): Observable<RaffleStatus[]> {
    if (this._statuses.length) return of(this._statuses);
    return this.http.get<RaffleStatus[]>(`${this.base}/raffle/status`).pipe(
      tap((s) => (this._statuses = s))
    );
  }

  ensureWinningTypes(): Observable<WinningType[]> {
    if (this._winningTypes.length) return of(this._winningTypes);
    return this.http.get<WinningType[]>(`${this.base}/raffle/get-winning-types`).pipe(
      tap((wt) => (this._winningTypes = wt))
    );
  }

  ensureRaffleTypes(): Observable<RaffleType[]> {
    if (this._raffleTypes.length) return of(this._raffleTypes);
    return this.http.get<RaffleType[]>(`${this.base}/raffle/types`).pipe(
      tap((rt) => (this._raffleTypes = rt))
    );
  }

  /** @deprecated usa ensureStatuses() */
  getRaffleStatuses(): Observable<RaffleStatus[]> {
    return this.ensureStatuses();
  }

  assignBingo(payload: AssignBingoRequest): Observable<void> {
    return this.http.post<void>(`${this.base}/bingo/assign`, payload);
  }

  clearCache(): void {
    this._statuses     = [];
    this._winningTypes = [];
    this._raffleTypes  = [];
  }
}
