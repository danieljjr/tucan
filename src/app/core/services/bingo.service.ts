import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';

export interface CustomerBingoCard {
  uuid: string;
  raffleUuid?: string;
  raffleName?: string;
  /** "r1n1,r1n2,r1n3,r1n4,r1n5|r2n1,...|..." (5 rows × 5 cols, FREE en centro) */
  numbers?: string;
  bingoNumber?: number;
  // Campos visuales opcionales
  letterColor?: string;
  numberColor?: string;
  cellColor?: string;
  bgImgUrl?: string;
  freeImgUrl?: string;
  bgPositionX?: number;
  bgPositionY?: number;
  badgeBgColor?: string;
  badgeTextColor?: string;
  status?: string;
  statusUuid?: string;
  createdDate?: string;
}

@Injectable({ providedIn: 'root' })
export class BingoService {
  private readonly base = `${environment.apiUrl}`;

  constructor(private http: HttpClient) {}

  getCardsByCustomer(customerUuid: string): Observable<CustomerBingoCard[]> {
    return this.http.get<CustomerBingoCard[]>(
      `${this.base}/bingo/get-by-user`,
      { params: { customerUuid } }
    );
  }

  /** Cambia `qty` cartones del cliente en un sorteo (costo = changeAmount × qty) */
  getChangeBingo(customerUuid: string, raffleUuid: string, qty: number): Observable<void> {
    return this.http.post<void>(
      `${this.base}/bingo/get-change-bingo`,
      { customerUuid, raffleUuid, qty }
    );
  }
}
