import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';

export interface ReportEntry {
  uuid: string;
  raffle: string;
  raffleUuid: string;
  date: string;
  comission: number | null;
  customer: string;
  customerUuid: string;
  amount: number;
}

@Injectable({ providedIn: 'root' })
export class ReportService {
  private readonly base = `${environment.apiUrl}`;

  constructor(private http: HttpClient) {}

  getByUserAndDate(
    cashierUuid: string,
    startDate: string,
    endDate: string,
  ): Observable<ReportEntry[]> {
    return this.http.get<ReportEntry[]>(`${this.base}/report/get-by-user-and-date`, {
      params: { cashierUuid, startDate, endDate },
    });
  }
}
