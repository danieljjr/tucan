import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class JackpotService {
  private current = 125875.50;

  getJackpot(): Observable<number> {
    this.current += Math.floor(Math.random() * 1000) + 1;
    return of(this.current);
  }
}
