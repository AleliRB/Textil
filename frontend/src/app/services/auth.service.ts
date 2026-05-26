import { Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap, catchError, throwError } from 'rxjs';
import { User, JwtResponseDto, UserLoginDto, UserRegisterDto, TokenRefreshRequestDto, TokenRefreshResponseDto, PasswordResetRequestDto, PasswordResetConfirmDto } from '../types';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private apiUrl = `${environment.apiUrl}/auth`;

  // Reactive Signals for global state
  currentUser = signal<User | null>(null);
  isAuthenticated = signal<boolean>(false);

  isAdmin = computed(() => this.currentUser()?.role === 'ROLE_ADMIN');

  constructor(private http: HttpClient) {
    this.autoLogin();
  }

  // Retrieve JWT access token securely
  getAccessToken(): string | null {
    return localStorage.getItem('access_token');
  }

  // Retrieve JWT refresh token securely
  getRefreshToken(): string | null {
    return localStorage.getItem('refresh_token');
  }

  register(dto: UserRegisterDto): Observable<any> {
    return this.http.post(`${this.apiUrl}/register`, dto);
  }

  login(dto: UserLoginDto): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/login`, dto).pipe(
      tap((res) => {
        this.saveTokens(res.token, res.refreshToken);
        const user: User = {
          id: res.id,
          name: res.name,
          email: res.email,
          role: res.role
        };
        localStorage.setItem('user_profile', JSON.stringify(user));
        this.currentUser.set(user);
        this.isAuthenticated.set(true);
      })
    );
  }

  logout(): void {
    const token = this.getAccessToken();
    const headers = { 'Authorization': `Bearer ${token}` };
    
    // Call server logout to invalidate refresh token
    this.http.post(`${this.apiUrl}/logout`, {}, { headers }).subscribe({
      next: () => this.clearSession(),
      error: () => this.clearSession()
    });
  }

  forgotPassword(email: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/forgot-password`, { email });
  }

  resetPassword(confirmDto: PasswordResetConfirmDto): Observable<any> {
    return this.http.post(`${this.apiUrl}/reset-password`, confirmDto);
  }

  // Automatically refresh access token using refresh token rotation
  refreshSession(): Observable<any> {
    const refreshToken = this.getRefreshToken();
    if (!refreshToken) {
      this.clearSession();
      return throwError(() => new Error('No refresh token available'));
    }

    return this.http.post<any>(`${this.apiUrl}/refresh`, { refreshToken }).pipe(
      tap((res) => {
        this.saveTokens(res.token, res.refreshToken || refreshToken);
      }),
      catchError((err) => {
        this.clearSession();
        return throwError(() => err);
      })
    );
  }

  // Get Auth Headers helper for other services
  getAuthHeaders(): { Authorization: string } {
    const token = this.getAccessToken();
    return {
      Authorization: token ? `Bearer ${token}` : ''
    };
  }

  private autoLogin(): void {
    const token = this.getAccessToken();
    const userProfile = localStorage.getItem('user_profile');

    if (token && userProfile) {
      try {
        const user = JSON.parse(userProfile);
        this.currentUser.set(user);
        this.isAuthenticated.set(true);
      } catch (e) {
        this.clearSession();
      }
    }
  }

  private saveTokens(accessToken: string, refreshToken: string): void {
    localStorage.setItem('access_token', accessToken);
    localStorage.setItem('refresh_token', refreshToken);
  }

  private clearSession(): void {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('user_profile');
    this.currentUser.set(null);
    this.isAuthenticated.set(false);
  }
}
