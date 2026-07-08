import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { Banner, BannerDevice } from 'src/app/models/banner.models';

@Injectable({ providedIn: 'root' })
export class BannerService {
  private readonly base = `${environment.apiUrl}/banner`;

  constructor(private http: HttpClient) {}

  getBanners(): Observable<Banner[]> {
    return this.http.get<Banner[]>(`${this.base}/get-list`);
  }

  getDevices(): Observable<BannerDevice[]> {
    return this.http.get<BannerDevice[]>(`${this.base}/devices`);
  }

  createBanner(formData: FormData): Observable<Banner> {
    return this.http.post<Banner>(this.base, formData);
  }

  updateBanner(formData: FormData): Observable<Banner> {
    return this.http.put<Banner>(this.base, formData);
  }

  deleteBanner(uuid: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/`, { params: { uuid } });
  }
}
