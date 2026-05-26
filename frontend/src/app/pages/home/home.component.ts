import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ProductService } from '../../services/product.service';
import { CartService } from '../../services/cart.service';
import { WishlistService } from '../../services/wishlist.service';
import { AuthService } from '../../services/auth.service';
import { Product } from '../../types';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss'
})
export class HomeComponent implements OnInit {
  products = signal<Product[]>([]);
  isLoading = signal<boolean>(true);
  selectedStyle = signal<string>('all');
  searchQuery = '';

  styleTabs = [
    { label: 'Colección', value: 'all' },
    { label: 'Minimalista', value: 'minimalista' },
    { label: 'Elegante', value: 'elegante' },
    { label: 'Urbano', value: 'urbano' },
    { label: 'Deportivo', value: 'deportivo' }
  ];

  constructor(
    private productService: ProductService,
    private cartService: CartService,
    public wishlistService: WishlistService,
    public authService: AuthService
  ) {}

  ngOnInit(): void {
    this.fetchProducts();
  }

  fetchProducts(): void {
    this.isLoading.set(true);
    const category = undefined;
    const style = this.selectedStyle() === 'all' ? undefined : this.selectedStyle();
    const search = this.searchQuery.trim() === '' ? undefined : this.searchQuery;

    this.productService.getProducts(category, style, search).subscribe({
      next: (prods) => {
        this.products.set(prods);
        this.isLoading.set(false);
      },
      error: () => {
        this.products.set([]);
        this.isLoading.set(false);
      }
    });
  }

  selectStyle(style: string): void {
    this.selectedStyle.set(style);
    this.fetchProducts();
  }

  onSearchChange(): void {
    this.fetchProducts();
  }

  addToCart(product: Product): void {
    this.cartService.addItem(product, 1);
  }

  toggleFavorite(product: Product): void {
    this.wishlistService.toggleFavorite(product);
  }

  openStylist(): void {
    const floatingBtn = document.querySelector('button[aria-label="Chat with AI Stylist"]') as HTMLElement;
    if (floatingBtn) floatingBtn.click();
  }
}
