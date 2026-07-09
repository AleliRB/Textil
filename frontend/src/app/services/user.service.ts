import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { User, Order } from '../types';
import { AuthService } from './auth.service';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class UserService {
  private apiUrl = `${environment.apiUrl}/users`;

  constructor(private http: HttpClient, private authService: AuthService) {}

  getUsers(): Observable<User[]> {
    return this.http.get<User[]>(this.apiUrl, {
      headers: this.authService.getAuthHeaders()
    });
  }

  getUserById(id: number): Observable<User> {
    return this.http.get<User>(`${this.apiUrl}/${id}`, {
      headers: this.authService.getAuthHeaders()
    });
  }

  getUserOrders(id: number): Observable<Order[]> {
    return this.http.get<Order[]>(`${this.apiUrl}/${id}/orders`, {
      headers: this.authService.getAuthHeaders()
    });
  }

  updateUser(id: number, userDetails: Partial<User>): Observable<User> {
    return this.http.put<User>(`${this.apiUrl}/${id}`, userDetails, {
      headers: this.authService.getAuthHeaders()
    });
  }

  blockUser(id: number): Observable<User> {
    return this.http.post<User>(`${this.apiUrl}/${id}/block`, {}, {
      headers: this.authService.getAuthHeaders()
    });
  }

  unblockUser(id: number): Observable<User> {
    return this.http.post<User>(`${this.apiUrl}/${id}/unblock`, {}, {
      headers: this.authService.getAuthHeaders()
    });
  }

  deleteUser(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`, {
      headers: this.authService.getAuthHeaders()
    });
  }
}
