import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Order, OrderStatus } from '../types';
import { AuthService } from './auth.service';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class OrderService {
  private apiUrl = `${environment.apiUrl}/orders`;

  constructor(private http: HttpClient, private authService: AuthService) {}

  checkout(shippingAddress: string, paymentMethod: string, couponCode?: string): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/checkout`, { shippingAddress, paymentMethod, couponCode }, {
      headers: this.authService.getAuthHeaders()
    });
  }

  getOrderHistory(): Observable<Order[]> {
    return this.http.get<Order[]>(this.apiUrl, {
      headers: this.authService.getAuthHeaders()
    });
  }

  getOrderById(id: number): Observable<Order> {
    return this.http.get<Order>(`${this.apiUrl}/${id}`, {
      headers: this.authService.getAuthHeaders()
    });
  }

  trackOrderByNumber(orderNumber: string): Observable<Order> {
    return this.http.get<Order>(`${this.apiUrl}/track/${orderNumber}`);
  }

  // Admin actions
  getAllOrders(): Observable<Order[]> {
    return this.http.get<Order[]>(`${this.apiUrl}/admin`, {
      headers: this.authService.getAuthHeaders()
    });
  }

  updateOrderStatus(orderId: number, status: OrderStatus, trackingNumber?: string): Observable<Order> {
    let params: any = { status };
    if (trackingNumber) params.trackingNumber = trackingNumber;

    return this.http.put<Order>(`${this.apiUrl}/admin/${orderId}/status`, {}, {
      headers: this.authService.getAuthHeaders(),
      params
    });
  }
}
