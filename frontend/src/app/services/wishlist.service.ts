import { Injectable, signal, effect } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Wishlist, Product } from '../types';
import { AuthService } from './auth.service';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class WishlistService {
  private apiUrl = `${environment.apiUrl}/wishlist`;

  // Reactive Signal for wishlist items
  wishlistSignal = signal<Wishlist[]>([]);

  constructor(private http: HttpClient, private authService: AuthService) {
    effect(() => {
      if (this.authService.isAuthenticated()) {
        this.syncLocalWishlistWithServer();
        this.fetchWishlistFromServer();
      } else {
        this.loadWishlistFromLocalStorage();
      }
    });
  }

  fetchWishlist(): void {
    if (this.authService.isAuthenticated()) {
      this.fetchWishlistFromServer();
    } else {
      this.loadWishlistFromLocalStorage();
    }
  }

  fetchWishlistFromServer(): void {
    this.http.get<Wishlist[]>(this.apiUrl, {
      headers: this.authService.getAuthHeaders()
    }).subscribe({
      next: (items) => this.wishlistSignal.set(items),
      error: () => this.loadWishlistFromLocalStorage()
    });
  }

  toggleFavorite(product: Product): void {
    if (this.authService.isAuthenticated()) {
      const exists = this.wishlistSignal().some(item => item.product.id === product.id);

      if (exists) {
        this.http.delete(`${this.apiUrl}/${product.id}`, {
          headers: this.authService.getAuthHeaders()
        }).subscribe(() => {
          this.wishlistSignal.update(items => items.filter(item => item.product.id !== product.id));
        });
      } else {
        this.http.post<Wishlist>(`${this.apiUrl}/${product.id}`, {}, {
          headers: this.authService.getAuthHeaders()
        }).subscribe(newItem => {
          this.wishlistSignal.update(items => [...items, newItem]);
        });
      }
    } else {
      // Guest local storage toggle
      let list = this.getOrCreateLocalWishlist();
      const idx = list.findIndex(item => item.product.id === product.id);
      if (idx !== -1) {
        list.splice(idx, 1);
      } else {
        list.push({
          id: Date.now(), // Mock ID
          product
        });
      }
      this.saveLocalWishlist(list);
    }
  }

  isFavorite(productId: number): boolean {
    return this.wishlistSignal().some(item => item.product.id === productId);
  }

  // --- Guest Local Storage Helpers ---
  private getOrCreateLocalWishlist(): Wishlist[] {
    const local = localStorage.getItem('local_wishlist');
    if (local) {
      try {
        return JSON.parse(local);
      } catch (e) {}
    }
    return [];
  }

  private saveLocalWishlist(wishlist: Wishlist[]): void {
    localStorage.setItem('local_wishlist', JSON.stringify(wishlist));
    this.wishlistSignal.set(wishlist);
  }

  private loadWishlistFromLocalStorage(): void {
    this.wishlistSignal.set(this.getOrCreateLocalWishlist());
  }

  private syncLocalWishlistWithServer(): void {
    const local = localStorage.getItem('local_wishlist');
    if (!local || !this.authService.isAuthenticated()) return;
    try {
      const items = JSON.parse(local) as Wishlist[];
      if (items.length > 0) {
        items.forEach(item => {
          this.http.post<Wishlist>(`${this.apiUrl}/${item.product.id}`, {}, {
            headers: this.authService.getAuthHeaders()
          }).subscribe(() => {
            this.fetchWishlistFromServer();
          });
        });
        localStorage.removeItem('local_wishlist');
      }
    } catch (e) {}
  }
}
