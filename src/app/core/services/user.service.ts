import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, tap } from 'rxjs';
import { environment } from 'src/environments/environment';
import { AdminUser, CreateUserRequest, Role, UpdateUserRequest, UserStatus } from 'src/app/models/user.models';

export interface RegisterRequest {
  name: string;
  email: string;
  telephone: string;
}

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly base = `${environment.apiUrl}`;

  // ── Cache ──────────────────────────────────────────────
  private _roles:    Role[]       = [];
  private _statuses: UserStatus[] = [];
  // ───────────────────────────────────────────────────────

  constructor(private http: HttpClient) {}

  /** Devuelve roles desde cache; si no existen los carga y los guarda. */
  ensureRoles(): Observable<Role[]> {
    if (this._roles.length) return of(this._roles);
    return this.http.get<Role[]>(`${this.base}/user/roles`).pipe(
      tap((roles) => (this._roles = roles))
    );
  }

  /** Devuelve statuses desde cache; si no existen los carga y los guarda. */
  ensureStatuses(): Observable<UserStatus[]> {
    if (this._statuses.length) return of(this._statuses);
    return this.http.get<UserStatus[]>(`${this.base}/user/status`).pipe(
      tap((statuses) => (this._statuses = statuses))
    );
  }

  /** Limpia el cache (útil tras logout). */
  clearCache(): void {
    this._roles    = [];
    this._statuses = [];
  }

  getUsers(roleUuid?: string, statusUuid?: string): Observable<AdminUser[]> {
    const params: Record<string, string> = {};
    if (roleUuid)   params['role']   = roleUuid;
    if (statusUuid) params['status'] = statusUuid;
    return this.http.get<AdminUser[]>(`${this.base}/user/get-users`, { params });
  }

  getUser(uuid: string): Observable<AdminUser> {
    return this.http.get<AdminUser>(`${this.base}/user/`, { params: { user: uuid } });
  }

  createUser(body: CreateUserRequest): Observable<AdminUser> {
    return this.http.post<AdminUser>(`${this.base}/user/`, body);
  }

  updateUser(body: UpdateUserRequest): Observable<AdminUser> {
    return this.http.put<AdminUser>(`${this.base}/user/`, body);
  }

  deleteUser(uuid: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/user/`, { params: { uuid } });
  }

  /** @deprecated usa ensureRoles() para aprovechar el cache */
  getRoles(): Observable<Role[]> {
    return this.ensureRoles();
  }

  /** @deprecated usa ensureStatuses() para aprovechar el cache */
  getUserStatuses(): Observable<UserStatus[]> {
    return this.ensureStatuses();
  }

  getUsersByCashier(cashierUuid: string, statusUuid?: string): Observable<AdminUser[]> {
    const params: Record<string, string> = { cashierUuid };
    if (statusUuid) params['status'] = statusUuid;
    return this.http.get<AdminUser[]>(`${this.base}/user/get-users-by-cashier`, { params });
  }

  getUsersWaiting(): Observable<AdminUser[]> {
    return this.http.get<AdminUser[]>(`${this.base}/user/get-users-waiting`);
  }

  registerPublic(body: RegisterRequest): Observable<void> {
    return this.http.post<void>(`${this.base}/user/register`, body);
  }

  registerByUser(body: UpdateUserRequest): Observable<void> {
    return this.http.put<void>(`${this.base}/user/register`, body);
  }

  setUserImage(userUuid: string, file: File): Observable<{ imgUrl: string }> {
    const fd = new FormData();
    fd.append('fileData', file, file.name);
    fd.append('userUuidToSet', userUuid);
    return this.http.post<{ imgUrl: string }>(`${this.base}/user/set-image`, fd);
  }
}
