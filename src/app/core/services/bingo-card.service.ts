import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, tap } from 'rxjs';
import { environment } from 'src/environments/environment';
import { BingoCard, BingoDrawStatus } from 'src/app/models/bingo-card.models';

@Injectable({ providedIn: 'root' })
export class BingoCardService {
  private readonly base = `${environment.apiUrl}/bingo-draw`;

  // ── Cache ──────────────────────────────────────────────
  private _statuses: BingoDrawStatus[] = [];
  // ───────────────────────────────────────────────────────

  constructor(private http: HttpClient) {}

  getBingoCards(): Observable<BingoCard[]> {
    return this.http.get<BingoCard[]>(`${this.base}/get-list`);
  }

  createBingoCard(formData: FormData): Observable<BingoCard> {
    return this.http.post<BingoCard>(this.base, formData);
  }

  updateBingoCard(formData: FormData): Observable<BingoCard> {
    return this.http.put<BingoCard>(this.base, formData);
  }

  deleteBingoCard(uuid: string): Observable<void> {
    return this.http.delete<void>(this.base, { params: { uuid } });
  }

  ensureStatuses(): Observable<BingoDrawStatus[]> {
    if (this._statuses.length) return of(this._statuses);
    return this.http.get<BingoDrawStatus[]>(`${this.base}/bingo-draw-status`).pipe(
      tap((s) => (this._statuses = s))
    );
  }

  clearCache(): void {
    this._statuses = [];
  }
}
