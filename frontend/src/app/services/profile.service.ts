import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { User, Address } from '../types';
import { AuthService } from './auth.service';
import { environment } from '../../environments/environment';
 
@Injectable({
  providedIn: 'root'
})
export class ProfileService {
  private apiUrl = `${environment.apiUrl}/profile`;
 
  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) {}
 
  getProfile(): Observable<User> {
    return this.http.get<User>(this.apiUrl, {
      headers: this.authService.getAuthHeaders()
    });
  }
 
  updateProfile(details: Partial<User>): Observable<User> {
    return this.http.put<User>(this.apiUrl, details, {
      headers: this.authService.getAuthHeaders()
    });
  }
 
  deleteAccount(): Observable<any> {
    return this.http.delete<any>(this.apiUrl, {
      headers: this.authService.getAuthHeaders()
    });
  }
 
  changePassword(currentPassword: string, newPassword: string): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/change-password`, { currentPassword, newPassword }, {
      headers: this.authService.getAuthHeaders()
    });
  }
 
  toggle2FA(): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/toggle-2fa`, {}, {
      headers: this.authService.getAuthHeaders()
    });
  }
 
  getAddresses(): Observable<Address[]> {
    return this.http.get<Address[]>(`${this.apiUrl}/addresses`, {
      headers: this.authService.getAuthHeaders()
    });
  }
 
  addAddress(address: Address): Observable<Address> {
    return this.http.post<Address>(`${this.apiUrl}/addresses`, address, {
      headers: this.authService.getAuthHeaders()
    });
  }
 
  updateAddress(id: number, address: Address): Observable<Address> {
    return this.http.put<Address>(`${this.apiUrl}/addresses/${id}`, address, {
      headers: this.authService.getAuthHeaders()
    });
  }
 
  deleteAddress(id: number): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/addresses/${id}`, {
      headers: this.authService.getAuthHeaders()
    });
  }
 
  setDefaultAddress(id: number): Observable<Address> {
    return this.http.put<Address>(`${this.apiUrl}/addresses/${id}/default`, {}, {
      headers: this.authService.getAuthHeaders()
    });
  }
}
