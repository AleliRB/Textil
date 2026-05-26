import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ProductService } from '../../services/product.service';
import { CartService } from '../../services/cart.service';
import { WishlistService } from '../../services/wishlist.service';
import { AuthService } from '../../services/auth.service';
import { Product, Review } from '../../types';

@Component({
  selector: 'app-product-detail',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './product-detail.component.html',
  styleUrl: './product-detail.component.scss'
})
export class ProductDetailComponent implements OnInit {
  product = signal<Product | null>(null);
  reviews = signal<Review[]>([]);
  styleMatches = signal<Product[]>([]);
  isLoading = signal<boolean>(true);

  selectedSize = signal<string>('M');
  selectedColor = signal<string>('Negro Lino');
  quantity = signal<number>(1);

  // Review form inputs
  newRating = signal<number>(5);
  newComment = '';
  selectedImages = signal<string[]>([]);
  selectedPreviewImage = signal<string | null>(null);

  colors = [
    { name: 'Negro Lino', hex: '#111' },
    { name: 'Azul Oxford', hex: '#2c3e50' },
    { name: 'Blanco Crudo', hex: '#fcfcfc' },
    { name: 'Beige Atemporal', hex: '#d4c5b9' }
  ];

  constructor(
    private route: ActivatedRoute,
    private productService: ProductService,
    private cartService: CartService,
    public wishlistService: WishlistService,
    public authService: AuthService
  ) {}

  ngOnInit(): void {
    // Watch path param ID changes (important when clicking outfits in the same view!)
    this.route.paramMap.subscribe(params => {
      const idStr = params.get('id');
      if (idStr) {
        const id = parseInt(idStr);
        this.fetchProductDetails(id);
      }
    });
  }

  fetchProductDetails(productId: number): void {
    this.isLoading.set(true);
    this.quantity.set(1);

    this.productService.getProductById(productId).subscribe({
      next: (prod) => {
        this.product.set(prod);
        
        // Fetch reviews
        this.productService.getReviews(productId).subscribe(revs => this.reviews.set(revs));
        
        // Fetch related outfit matches by style
        this.productService.getProducts(undefined, prod.style).subscribe(items => {
          // Filter out the current product itself
          const filtered = items.filter(i => i.id !== prod.id);
          this.styleMatches.set(filtered.slice(0, 4));
          this.isLoading.set(false);
        });
      },
      error: () => {
        this.product.set(null);
        this.isLoading.set(false);
      }
    });
  }

  changeQty(amount: number): void {
    const val = this.quantity() + amount;
    if (val >= 1 && (!this.product() || val <= this.product()!.stock)) {
      this.quantity.set(val);
    }
  }

  getAverageRating(): number {
    if (this.reviews().length === 0) return 5;
    const total = this.reviews().reduce((sum, r) => sum + r.rating, 0);
    return Math.round(total / this.reviews().length);
  }

  addToCart(): void {
    if (this.product()) {
      this.cartService.addItem(this.product()!, this.quantity());
    }
  }

  addItemToCartFromOutfit(item: Product): void {
    this.cartService.addItem(item, 1);
  }

  toggleFavorite(): void {
    if (this.product()) {
      this.wishlistService.toggleFavorite(this.product()!);
    }
  }

  onFileSelected(event: any): void {
    const files: FileList = event.target.files;
    if (!files) return;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (file.size > 1024 * 1024) { // 1MB limit to avoid overloading payload
        alert(`La imagen "${file.name}" supera el límite de 1MB. Por favor, selecciona una foto comprimida.`);
        continue;
      }

      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.selectedImages.update(prev => [...prev, e.target.result]);
      };
      reader.readAsDataURL(file);
    }
    // Clear input
    event.target.value = '';
  }

  removeSelectedImage(index: number): void {
    this.selectedImages.update(prev => prev.filter((_, idx) => idx !== index));
  }

  openFullscreenImage(img: string): void {
    this.selectedPreviewImage.set(img);
  }

  closeFullscreenImage(): void {
    this.selectedPreviewImage.set(null);
  }

  submitReview(): void {
    if (!this.newComment.trim() || !this.product()) return;

    this.productService.addReview(
      this.product()!.id,
      this.newRating(),
      this.newComment,
      this.selectedImages()
    ).subscribe({
      next: (newRev) => {
        this.reviews.update(prev => [newRev, ...prev]);
        this.newComment = '';
        this.newRating.set(5);
        this.selectedImages.set([]);
      }
    });
  }
}
