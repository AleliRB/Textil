import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { WishlistService } from '../../services/wishlist.service';
import { CartService } from '../../services/cart.service';
import { Product } from '../../types';

@Component({
  selector: 'app-wishlist',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './wishlist.component.html',
  styleUrl: './wishlist.component.scss'
})
export class WishlistComponent {
  constructor(
    public wishlistService: WishlistService,
    private cartService: CartService
  ) {}

  removeFromWishlist(product: Product): void {
    this.wishlistService.toggleFavorite(product);
  }

  addToCart(product: Product): void {
    this.cartService.addItem(product, 1);
  }
}
