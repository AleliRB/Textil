import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ProductService } from '../../../services/product.service';
import { Product, Category } from '../../../types';

@Component({
  selector: 'app-products',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './products.component.html',
  styleUrl: './products.component.scss'
})
export class ProductsComponent implements OnInit {
  isLoading = signal<boolean>(true);
  products = signal<Product[]>([]);
  categories = signal<Category[]>([]);
  
  // Search & Filters
  searchQuery = signal<string>('');
  selectedStyle = signal<string>('');
  selectedCategory = signal<number | null>(null);

  // Drawer & Form State
  isDrawerOpen = signal<boolean>(false);
  editMode = signal<boolean>(false);
  editingProductId = signal<number | null>(null);

  // Form fields
  formName = '';
  formDescription = '';
  formPrice = 0.0;
  formStock = 10;
  formCategoryId = 1;
  formStyle = 'minimalista';
  formImageUrl = '';

  constructor(private productService: ProductService) {}

  ngOnInit(): void {
    this.fetchData();
  }

  fetchData(): void {
    this.isLoading.set(true);
    this.productService.getProducts().subscribe(prods => {
      this.products.set(prods);
      this.isLoading.set(false);
    });

    this.productService.getCategories().subscribe(cats => {
      this.categories.set(cats);
      if (cats.length > 0 && !this.editMode()) {
        this.formCategoryId = cats[0].id;
      }
    });
  }

  openAddDrawer(): void {
    this.editMode.set(false);
    this.editingProductId.set(null);
    this.clearForm();
    this.isDrawerOpen.set(true);
  }

  openEditDrawer(product: Product): void {
    this.editMode.set(true);
    this.editingProductId.set(product.id);
    this.formName = product.name;
    this.formDescription = product.description;
    this.formPrice = product.price;
    this.formStock = product.stock;
    this.formCategoryId = product.category.id;
    this.formStyle = product.style;
    this.formImageUrl = product.imageUrl || '';
    this.isDrawerOpen.set(true);
  }

  closeDrawer(): void {
    this.isDrawerOpen.set(false);
    this.clearForm();
  }

  clearForm(): void {
    this.formName = '';
    this.formDescription = '';
    this.formPrice = 0.0;
    this.formStock = 10;
    this.formImageUrl = '';
    if (this.categories().length > 0) {
      this.formCategoryId = this.categories()[0].id;
    }
    this.formStyle = 'minimalista';
  }

  deleteProduct(id: number): void {
    if (confirm('¿Estás seguro de que deseas eliminar esta prenda (soft delete)?')) {
      this.productService.deleteProduct(id).subscribe(() => this.fetchData());
    }
  }

  onSaveProduct(): void {
    if (!this.formName || !this.formPrice || this.formStock === undefined) return;

    const productPayload: Partial<Product> = {
      name: this.formName,
      description: this.formDescription,
      price: this.formPrice,
      stock: this.formStock,
      style: this.formStyle,
      imageUrl: this.formImageUrl
    };

    if (this.editMode() && this.editingProductId()) {
      this.productService.updateProduct(this.editingProductId()!, productPayload, this.formCategoryId).subscribe({
        next: () => {
          this.closeDrawer();
          this.fetchData();
        }
      });
    } else {
      this.productService.createProduct(productPayload, this.formCategoryId).subscribe({
        next: () => {
          this.closeDrawer();
          this.fetchData();
        }
      });
    }
  }

  // Frontend filters
  getFilteredProducts(): Product[] {
    return this.products().filter(p => {
      const matchesSearch = p.name.toLowerCase().includes(this.searchQuery().toLowerCase()) ||
                            p.description.toLowerCase().includes(this.searchQuery().toLowerCase());
      const matchesStyle = !this.selectedStyle() || p.style === this.selectedStyle();
      const matchesCategory = !this.selectedCategory() || p.category.id === this.selectedCategory();
      
      return matchesSearch && matchesStyle && matchesCategory;
    });
  }
}
