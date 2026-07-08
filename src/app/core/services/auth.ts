import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { Store } from '@ngrx/store';

import { environment } from 'src/environments/environment';
import { AuthUser, LoginRequest } from 'src/app/models/auth.models';
import { UserService } from './user.service';
import { NotificationService } from './notification.service';
import { AuthActions } from 'src/app/store/auth/auth.actions';
import { AppState } from 'src/app/store/app.state';

@Injectable({ providedIn: 'root' })
export class AuthService {

  private readonly USER_KEY = 'tucan_user';
  private readonly apiUrl   = environment.apiUrl;

  private currentUserSubject = new BehaviorSubject<AuthUser | null>(null);
  currentUser$ = this.currentUserSubject.asObservable();

  constructor(
    private http:             HttpClient,
    private userService:      UserService,
    private notificationSvc:  NotificationService,
    private store:            Store<AppState>,
  ) {
    this.loadUserFromStorage();
  }

  forgotPassword(body: { username: string; email: string }): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/auth/forgot-password`, body);
  }

  resetPassword(token: string, newPassword: string): Observable<void> {
    return this.http.put<void>(
      `${this.apiUrl}/auth/set-password`,
      { token, password: newPassword },
    );
  }

  login(
    body: LoginRequest
  ): Observable<AuthUser> {

    return this.http.post<AuthUser>(
      `${this.apiUrl}/auth/login`,
      body
    ).pipe(

      tap((user) => {
        this.setSession(user);
        this.notificationSvc.syncToken(user.notificationToken, user.uuid);
      })
    );
  }

  refreshToken(): Observable<void> {
    return this.http.post<void>(
      `${this.apiUrl}/auth/refresh-token`,
      {},
      { withCredentials: true }
    );
  }

  logout(): void {
    localStorage.removeItem(this.USER_KEY);
    this.currentUserSubject.next(null);
    this.userService.clearCache();
    this.store.dispatch(AuthActions.clearUser());
  }

  getToken(): string | null {
    return localStorage.getItem('tucan_token');
  }

  getUser(): AuthUser | null {

    return this.currentUserSubject.value;
  }

  isAuthenticated(): boolean {

    return !!this.getUser();
  }

  setSession(user: AuthUser): void {
    localStorage.setItem(this.USER_KEY, JSON.stringify(user));
    this.currentUserSubject.next(user);
    this.store.dispatch(AuthActions.setUser({ user }));
  }

  private loadUserFromStorage(): void {
    const raw = localStorage.getItem(this.USER_KEY);
    if (!raw) return;
    const user: AuthUser = JSON.parse(raw);
    this.currentUserSubject.next(user);
    this.store.dispatch(AuthActions.setUser({ user }));
  }
}