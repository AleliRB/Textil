import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { OrderService } from '../../../services/order.service';
import { Order, OrderStatus } from '../../../types';

@Component({
  selector: 'app-orders',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './orders.component.html',
  styleUrl: './orders.component.scss'
})
export class OrdersComponent implements OnInit {
  isLoading = signal<boolean>(true);
  orders = signal<Order[]>([]);
  
  // Search & Filter
  searchQuery = signal<string>('');
  selectedStatus = signal<string>('');

  // Drawer / Details State
  isDrawerOpen = signal<boolean>(false);
  selectedOrder = signal<Order | null>(null);

  // Form fields
  formStatus = OrderStatus.PENDING;
  formTrackingNumber = '';

  constructor(private orderService: OrderService) {}

  ngOnInit(): void {
    this.fetchData();
  }

  fetchData(): void {
    this.isLoading.set(true);
    this.orderService.getAllOrders().subscribe({
      next: (ords) => {
        this.orders.set(ords);
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
      }
    });
  }

  openDispatchDrawer(order: Order): void {
    this.selectedOrder.set(order);
    this.formStatus = order.status;
    this.formTrackingNumber = order.trackingNumber || '';
    this.isDrawerOpen.set(true);
  }

  closeDrawer(): void {
    this.isDrawerOpen.set(false);
    this.selectedOrder.set(null);
    this.formTrackingNumber = '';
  }

  onUpdateDispatch(): void {
    if (!this.selectedOrder()) return;

    this.orderService.updateOrderStatus(
      this.selectedOrder()!.id,
      this.formStatus,
      this.formTrackingNumber
    ).subscribe({
      next: () => {
        alert('Despacho y estado de pedido actualizados con éxito');
        this.closeDrawer();
        this.fetchData();
      },
      error: (err) => {
        alert(err.error?.message || 'Error al actualizar el pedido.');
      }
    });
  }

  getFilteredOrders(): Order[] {
    return this.orders().filter(o => {
      const matchesSearch = o.orderNumber.toLowerCase().includes(this.searchQuery().toLowerCase()) ||
                            (o.user && o.user.name.toLowerCase().includes(this.searchQuery().toLowerCase())) ||
                            (o.user && o.user.email.toLowerCase().includes(this.searchQuery().toLowerCase()));
      const matchesStatus = !this.selectedStatus() || o.status === this.selectedStatus();
      
      return matchesSearch && matchesStatus;
    });
  }
}
