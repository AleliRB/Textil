import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { OrderService } from '../../services/order.service';
import { LoyaltyService } from '../../services/loyalty.service';
import { Order } from '../../types';
 
@Component({
  selector: 'app-order-confirmation',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './order-confirmation.component.html',
  styleUrl: './order-confirmation.component.scss'
})
export class OrderConfirmationComponent implements OnInit {
  order = signal<Order | null>(null);
  notifications = signal<string[]>([]);
 
  constructor(
    private route: ActivatedRoute,
    private orderService: OrderService,
    public loyaltyService: LoyaltyService
  ) {}
 
  ngOnInit(): void {
    const orderNumber = this.route.snapshot.paramMap.get('orderNumber');
    if (orderNumber) {
      this.fetchOrder(orderNumber);
    }
    
    // Read and clear VIP notifications
    this.notifications.set(this.loyaltyService.pendingNotifications());
    this.loyaltyService.clearPendingNotifications();
  }

  fetchOrder(orderNum: string): void {
    this.orderService.getOrderHistory().subscribe(orders => {
      const match = orders.find(o => o.orderNumber === orderNum);
      if (match) {
        this.order.set(match);
      }
    });
  }

  openStylist(): void {
    const floatingBtn = document.querySelector('button[aria-label="Chat with AI Stylist"]') as HTMLElement;
    if (floatingBtn) floatingBtn.click();
  }
}
