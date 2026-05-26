import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { OrderService } from '../../services/order.service';
import { AuthService } from '../../services/auth.service';
import { Order } from '../../types';

@Component({
  selector: 'app-order-history',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  templateUrl: './order-history.component.html',
  styleUrl: './order-history.component.scss'
})
export class OrderHistoryComponent implements OnInit {
  orders = signal<Order[]>([]);
  isLoading = signal<boolean>(true);
  expandedOrders = signal<Set<number>>(new Set());

  // Guest Tracking fields
  trackCode = '';
  trackedOrder = signal<Order | null>(null);
  searchError = signal<string>('');
  isSearching = signal<boolean>(false);

  constructor(
    private orderService: OrderService,
    public authService: AuthService
  ) {}

  ngOnInit(): void {
    if (this.authService.isAuthenticated()) {
      this.fetchOrders();
    } else {
      this.isLoading.set(false);
    }
  }

  fetchOrders(): void {
    this.isLoading.set(true);
    this.orderService.getOrderHistory().subscribe({
      next: (hist) => {
        this.orders.set(hist);
        this.isLoading.set(false);
      },
      error: () => {
        this.orders.set([]);
        this.isLoading.set(false);
      }
    });
  }

  trackOrder(): void {
    if (!this.trackCode.trim()) return;

    this.isSearching.set(true);
    this.searchError.set('');
    this.trackedOrder.set(null);

    this.orderService.trackOrderByNumber(this.trackCode.trim().toUpperCase()).subscribe({
      next: (order) => {
        this.trackedOrder.set(order);
        this.isSearching.set(false);
      },
      error: (err) => {
        this.isSearching.set(false);
        this.searchError.set(err.error?.message || 'No se encontro ningun pedido con ese codigo.');
      }
    });
  }

  toggleOrder(orderId: number): void {
    const active = new Set(this.expandedOrders());
    if (active.has(orderId)) {
      active.delete(orderId);
    } else {
      active.add(orderId);
    }
    this.expandedOrders.set(active);
  }

  isExpanded(orderId: number): boolean {
    return this.expandedOrders().has(orderId);
  }
}
