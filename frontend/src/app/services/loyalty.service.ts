import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { LoyaltyStatus, PointsHistory } from '../types';
import { AuthService } from './auth.service';
import { environment } from '../../environments/environment';
 
@Injectable({
  providedIn: 'root'
})
export class LoyaltyService {
  private apiUrl = `${environment.apiUrl}/loyalty`;
 
  // Signal to store unlock notifications across page redirects
  pendingNotifications = signal<string[]>([]);
 
  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) {}
 
  getLoyaltyStatus(): Observable<LoyaltyStatus> {
    return this.http.get<LoyaltyStatus>(`${this.apiUrl}/status`, {
      headers: this.authService.getAuthHeaders()
    });
  }
 
  getPointsHistory(): Observable<PointsHistory[]> {
    return this.http.get<PointsHistory[]>(`${this.apiUrl}/history`, {
      headers: this.authService.getAuthHeaders()
    });
  }
 
  validateCoupon(code: string): Observable<{ code: string; discountPercentage: number; description: string }> {
    return this.http.get<{ code: string; discountPercentage: number; description: string }>(
      `${this.apiUrl}/validate-coupon`,
      {
        headers: this.authService.getAuthHeaders(),
        params: { code }
      }
    );
  }
 
  setPendingNotifications(notifications: string[]): void {
    this.pendingNotifications.set(notifications);
  }
 
  getAllCoupons(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/coupons`, {
      headers: this.authService.getAuthHeaders()
    });
  }
 
  clearPendingNotifications(): void {
    this.pendingNotifications.set([]);
  }
}
