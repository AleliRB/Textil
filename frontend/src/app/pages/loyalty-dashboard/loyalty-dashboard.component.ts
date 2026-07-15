import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { LoyaltyService } from '../../services/loyalty.service';
import { AuthService } from '../../services/auth.service';
import { LoyaltyStatus, PointsHistory } from '../../types';
 
@Component({
  selector: 'app-loyalty-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './loyalty-dashboard.component.html',
  styleUrl: './loyalty-dashboard.component.scss'
})
export class LoyaltyDashboardComponent implements OnInit {
  status = signal<LoyaltyStatus | null>(null);
  history = signal<PointsHistory[]>([]);
  isLoading = signal<boolean>(true);
  copiedCode = signal<string | null>(null);
 
  constructor(
    private loyaltyService: LoyaltyService,
    public authService: AuthService
  ) {}
 
  ngOnInit(): void {
    if (this.authService.isAuthenticated()) {
      this.fetchLoyaltyData();
    } else {
      this.isLoading.set(false);
    }
  }
 
  fetchLoyaltyData(): void {
    this.isLoading.set(true);
    this.loyaltyService.getLoyaltyStatus().subscribe({
      next: (data) => {
        this.status.set(data);
        this.fetchHistory();
      },
      error: () => {
        this.isLoading.set(false);
      }
    });
  }
 
  fetchHistory(): void {
    this.loyaltyService.getPointsHistory().subscribe({
      next: (data) => {
        this.history.set(data);
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
      }
    });
  }
 
  copyCode(code: string): void {
    navigator.clipboard.writeText(code).then(() => {
      this.copiedCode.set(code);
      setTimeout(() => this.copiedCode.set(null), 2000);
    });
  }
 
  getLevelIcon(level: string): string {
    const lvl = level?.toLowerCase();
    if (lvl === 'platino') return '🏆';
    if (lvl === 'oro') return '🥇';
    if (lvl === 'plata') return '🥈';
    return '🥉';
  }
 
  getLevelColorClass(level: string): string {
    const lvl = level?.toLowerCase();
    if (lvl === 'platino') return 'from-slate-700 to-slate-900 text-white';
    if (lvl === 'oro') return 'from-amber-400 to-amber-600 text-white';
    if (lvl === 'plata') return 'from-zinc-300 to-zinc-500 text-ink-900';
    return 'from-amber-700 to-amber-900 text-white';
  }
 
  getBadgeIcon(iconName: string): string {
    // Return appropriate SVG or character based on icon string
    const name = iconName?.toLowerCase();
    if (name === 'shopping-bag') return '🛍️';
    if (name === 'fire') return '🔥';
    if (name === 'sparkles') return '✨';
    return '🏅';
  }
}
