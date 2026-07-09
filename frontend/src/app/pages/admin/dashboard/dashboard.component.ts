import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AdminStatsService } from '../../../services/admin-stats.service';
import { Product, Order } from '../../../types';
import { RouterLink } from '@angular/router';

interface ChartItem {
  label: string;
  value: number;
}

interface CategorySales {
  name: string;
  value: number;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss'
})
export class DashboardComponent implements OnInit {
  isLoading = signal<boolean>(true);
  filterType = signal<'day' | 'week' | 'month' | 'year'>('month');

  // Stats signals
  totalSales = signal<number>(0);
  monthlyEarnings = signal<number>(0);
  ordersCount = signal<number>(0);
  customersCount = signal<number>(0);
  lowStockCount = signal<number>(0);
  lowStockProducts = signal<Product[]>([]);
  topSellingProducts = signal<any[]>([]);
  recentOrders = signal<any[]>([]);
  salesByMonth = signal<ChartItem[]>([]);
  earningsGrowth = signal<ChartItem[]>([]);
  salesByCategory = signal<CategorySales[]>([]);

  constructor(private adminStatsService: AdminStatsService) {}

  ngOnInit(): void {
    this.fetchDashboardData();
  }

  fetchDashboardData(): void {
    this.isLoading.set(true);
    this.adminStatsService.getStats().subscribe({
      next: (res) => {
        this.totalSales.set(res.totalSales || 0);
        this.monthlyEarnings.set(res.monthlyEarnings || 0);
        this.ordersCount.set(res.ordersCount || 0);
        this.customersCount.set(res.customersCount || 0);
        this.lowStockCount.set(res.lowStockCount || 0);
        this.lowStockProducts.set(res.lowStockProducts || []);
        this.topSellingProducts.set(res.topSellingProducts || []);
        this.recentOrders.set(res.recentOrders || []);
        this.salesByMonth.set(res.salesByMonth || []);
        this.earningsGrowth.set(res.earningsGrowth || []);
        this.salesByCategory.set(res.salesByCategory || []);
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
      }
    });
  }

  // Helper calculation for Bar Chart heights
  getBarPercentage(value: number): number {
    const values = this.salesByMonth().map(b => b.value);
    const max = Math.max(...values, 1);
    return Math.round((value / max) * 100);
  }

  // Helper calculations for line graph coordinates (Stripe style)
  getLineChartPoints(): string {
    const data = this.earningsGrowth();
    if (!data || data.length === 0) return '';
    const max = Math.max(...data.map(d => d.value), 1);
    const width = 500;
    const height = 180;
    const stepX = width / (data.length - 1);
    
    return data.map((d, i) => {
      const x = i * stepX;
      const y = height - (d.value / max * height);
      return `${i === 0 ? 'M' : 'L'} ${x} ${y}`;
    }).join(' ');
  }

  getLineChartAreaPoints(): string {
    const data = this.earningsGrowth();
    if (!data || data.length === 0) return '';
    const max = Math.max(...data.map(d => d.value), 1);
    const width = 500;
    const height = 180;
    const stepX = width / (data.length - 1);
    
    let points = data.map((d, i) => {
      const x = i * stepX;
      const y = height - (d.value / max * height);
      return `${i === 0 ? 'M' : 'L'} ${x} ${y}`;
    }).join(' ');
    
    points += ` L ${width} ${height} L 0 ${height} Z`;
    return points;
  }

  // Calculate percentage of category sales
  getCategoryPercentage(value: number): number {
    const total = this.salesByCategory().reduce((sum, c) => sum + c.value, 0);
    if (total === 0) return 0;
    return Math.round((value / total) * 100);
  }

  mathRound(val: number): number {
    return Math.round(val);
  }
}
