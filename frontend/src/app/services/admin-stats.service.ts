import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuthService } from './auth.service';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class AdminStatsService {
  private apiUrl = `${environment.apiUrl}/admin/stats`;

  constructor(private http: HttpClient, private authService: AuthService) {}

  getStats(): Observable<any> {
    return this.http.get<any>(this.apiUrl, {
      headers: this.authService.getAuthHeaders()
    });
  }
}
