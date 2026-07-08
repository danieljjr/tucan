import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';

export interface StartLiveRequest {
  broadCaster: string;
  raffleUuid:  string;
}

@Injectable({ providedIn: 'root' })
export class LiveService {
  private readonly base = `${environment.apiUrl}/live`;

  constructor(private http: HttpClient) {}

  start(payload: StartLiveRequest): Observable<void> {
    return this.http.post<void>(`${this.base}/start`, payload);
  }

  pause(raffleUuid: string, broadCaster: string): Observable<void> {
    return this.http.post<void>(`${this.base}/pause`, { raffleUuid, broadCaster });
  }

  close(raffleUuid: string, broadCaster: string): Observable<void> {
    return this.http.post<void>(`${this.base}/close`, { raffleUuid, broadCaster });
  }
}
