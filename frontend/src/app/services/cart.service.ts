import { Injectable, signal, computed, effect } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { Cart, CartItem, Product } from '../types';
import { AuthService } from './auth.service';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class CartService {
  private apiUrl = `${environment.apiUrl}/cart`;

  // Reactive Signal for cart state
  cartSignal = signal<Cart | null>(null);

  // Computed signals for direct bindings in components
  cartItems = computed(() => this.cartSignal()?.cartItems || []);
  
  totalItems = computed(() => 
    this.cartItems().reduce((total, item) => total + item.quantity, 0)
  );

  totalPrice = computed(() => 
    this.cartItems().reduce((total, item) => total + (item.product.price * item.quantity), 0)
  );

  constructor(private http: HttpClient, private authService: AuthService) {
    // Sincronizar carrito cuando cambia el estado de autenticación
    effect(() => {
      if (this.authService.isAuthenticated()) {
        this.fetchCartFromServer();
      } else {
        this.loadCartFromLocalStorage();
      }
    });
  }

  // Fetch cart from backend MySQL
  fetchCartFromServer(): void {
    this.http.get<Cart>(this.apiUrl, {
      headers: this.authService.getAuthHeaders()
    }).subscribe({
      next: (cart) => {
        this.cartSignal.set(cart);
        // Save copy in local storage
        localStorage.setItem('local_cart', JSON.stringify(cart));
      },
      error: () => this.loadCartFromLocalStorage()
    });
  }

  // Sincronizar carrito local con backend al iniciar sesión
  syncLocalCartWithServer(): void {
    const localCartStr = localStorage.getItem('local_cart');
    if (!localCartStr || !this.authService.isAuthenticated()) return;

    try {
      const localCart = JSON.parse(localCartStr) as Cart;
      if (localCart.cartItems.length > 0) {
        // Sequentially upload local items to server
        localCart.cartItems.forEach(item => {
          this.http.post<Cart>(`${this.apiUrl}/items`, {
            productId: item.product.id,
            quantity: item.quantity
          }, {
            headers: this.authService.getAuthHeaders()
          }).subscribe(updatedCart => this.cartSignal.set(updatedCart));
        });
      }
    } catch (e) {
      // Clear malformed cart
    }
  }

  addItem(product: Product, quantity: number = 1): void {
    if (this.authService.isAuthenticated()) {
      // Backend POST
      this.http.post<Cart>(`${this.apiUrl}/items`, {
        productId: product.id,
        quantity
      }, {
        headers: this.authService.getAuthHeaders()
      }).subscribe(cart => this.cartSignal.set(cart));
    } else {
      // Guest local storage update
      let cart = this.getOrCreateLocalCart();
      const existing = cart.cartItems.find(item => item.product.id === product.id);

      if (existing) {
        existing.quantity += quantity;
      } else {
        cart.cartItems.push({
          id: Date.now(), // Mock ID
          product,
          quantity
        });
      }
      this.saveLocalCart(cart);
    }
  }

  updateQuantity(productId: number, quantity: number): void {
    if (this.authService.isAuthenticated()) {
      this.http.put<Cart>(`${this.apiUrl}/items`, {
        productId,
        quantity
      }, {
        headers: this.authService.getAuthHeaders()
      }).subscribe(cart => this.cartSignal.set(cart));
    } else {
      let cart = this.getOrCreateLocalCart();
      const existing = cart.cartItems.find(item => item.product.id === productId);
      if (existing) {
        existing.quantity = quantity;
        this.saveLocalCart(cart);
      }
    }
  }

  removeItem(productId: number): void {
    if (this.authService.isAuthenticated()) {
      this.http.delete<Cart>(`${this.apiUrl}/items/${productId}`, {
        headers: this.authService.getAuthHeaders()
      }).subscribe(cart => this.cartSignal.set(cart));
    } else {
      let cart = this.getOrCreateLocalCart();
      cart.cartItems = cart.cartItems.filter(item => item.product.id !== productId);
      this.saveLocalCart(cart);
    }
  }

  clear(): void {
    if (this.authService.isAuthenticated()) {
      this.http.delete(this.apiUrl, {
        headers: this.authService.getAuthHeaders()
      }).subscribe(() => {
        this.cartSignal.set({
          id: 0,
          cartItems: [],
          updatedAt: new Date().toISOString()
        });
      });
    } else {
      const emptyCart: Cart = {
        id: 0,
        cartItems: [],
        updatedAt: new Date().toISOString()
      };
      this.saveLocalCart(emptyCart);
    }
  }

  // --- Guest Local Storage Helpers ---
  private getOrCreateLocalCart(): Cart {
    const local = localStorage.getItem('local_cart');
    if (local) {
      try {
        return JSON.parse(local);
      } catch (e) {}
    }
    return {
      id: 0,
      cartItems: [],
      updatedAt: new Date().toISOString()
    };
  }

  private saveLocalCart(cart: Cart): void {
    localStorage.setItem('local_cart', JSON.stringify(cart));
    this.cartSignal.set(cart);
  }

  private loadCartFromLocalStorage(): void {
    const cart = this.getOrCreateLocalCart();
    this.cartSignal.set(cart);
  }
}
