import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Notification } from '../types';
import { AuthService } from './auth.service';
import { environment } from '../../environments/environment';
 
@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  private apiUrl = `${environment.apiUrl}/notifications`;
 
  unreadCount = signal<number>(0);
 
  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) {}
 
  getNotifications(): Observable<Notification[]> {
    return this.http.get<Notification[]>(this.apiUrl, {
      headers: this.authService.getAuthHeaders()
    });
  }
 
  getUnreadCount(): Observable<{ unreadCount: number }> {
    return this.http.get<{ unreadCount: number }>(`${this.apiUrl}/unread-count`, {
      headers: this.authService.getAuthHeaders()
    });
  }
 
  markAsRead(id: number): Observable<Notification> {
    return this.http.post<Notification>(`${this.apiUrl}/${id}/read`, {}, {
      headers: this.authService.getAuthHeaders()
    });
  }
 
  markAllAsRead(): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/read-all`, {}, {
      headers: this.authService.getAuthHeaders()
    });
  }
 
  deleteNotification(id: number): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/${id}`, {
      headers: this.authService.getAuthHeaders()
    });
  }
 
  updateUnreadCount(): void {
    if (this.authService.isAuthenticated()) {
      this.getUnreadCount().subscribe({
        next: (res) => this.unreadCount.set(res.unreadCount),
        error: () => this.unreadCount.set(0)
      });
    } else {
      this.unreadCount.set(0);
    }
  }
}
