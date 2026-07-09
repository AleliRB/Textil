import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ProductService } from '../../../services/product.service';
import { Product, Category } from '../../../types';

@Component({
  selector: 'app-categories',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './categories.component.html',
  styleUrl: './categories.component.scss'
})
export class CategoriesComponent implements OnInit {
  isLoading = signal<boolean>(true);
  categories = signal<Category[]>([]);
  products = signal<Product[]>([]);
  
  // Search & Filter
  searchQuery = signal<string>('');

  // Drawer & Form State
  isDrawerOpen = signal<boolean>(false);
  editMode = signal<boolean>(false);
  editingCategoryId = signal<number | null>(null);

  // Form fields
  formName = '';
  formDescription = '';
  formImageUrl = '';
  formActive = true;

  constructor(private productService: ProductService) {}

  ngOnInit(): void {
    this.fetchData();
  }

  fetchData(): void {
    this.isLoading.set(true);
    // Fetch products to count items per category
    this.productService.getProducts().subscribe(prods => {
      this.products.set(prods);
    });

    // Fetch categories
    this.productService.getCategories().subscribe({
      next: (cats) => {
        this.categories.set(cats);
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
      }
    });
  }

  getProductCount(categoryId: number): number {
    return this.products().filter(p => p.category && p.category.id === categoryId).length;
  }

  openAddDrawer(): void {
    this.editMode.set(false);
    this.editingCategoryId.set(null);
    this.clearForm();
    this.isDrawerOpen.set(true);
  }

  openEditDrawer(category: any): void {
    this.editMode.set(true);
    this.editingCategoryId.set(category.id);
    this.formName = category.name;
    this.formDescription = category.description || '';
    this.formImageUrl = category.imageUrl || '';
    this.formActive = category.active !== undefined ? category.active : true;
    this.isDrawerOpen.set(true);
  }

  closeDrawer(): void {
    this.isDrawerOpen.set(false);
    this.clearForm();
  }

  clearForm(): void {
    this.formName = '';
    this.formDescription = '';
    this.formImageUrl = '';
    this.formActive = true;
  }

  deleteCategory(id: number): void {
    const pCount = this.getProductCount(id);
    if (pCount > 0) {
      alert(`No se puede eliminar la categoría porque hay ${pCount} productos asociados a ella. Reasigna los productos primero.`);
      return;
    }

    if (confirm('¿Estás seguro de que deseas eliminar esta categoría permanentemente?')) {
      this.productService.deleteCategory(id).subscribe({
        next: () => {
          this.fetchData();
        },
        error: (err) => {
          alert(err.error?.message || 'Error al eliminar la categoría.');
        }
      });
    }
  }

  toggleActive(category: any): void {
    const updatedCategory = { ...category, active: !category.active };
    this.productService.updateCategory(category.id, updatedCategory).subscribe({
      next: () => {
        this.fetchData();
      }
    });
  }

  onSaveCategory(): void {
    if (!this.formName) return;

    const categoryPayload: any = {
      name: this.formName,
      description: this.formDescription,
      imageUrl: this.formImageUrl,
      active: this.formActive,
      slug: this.formName.toLowerCase().replaceAll("[^a-z0-9]", "-")
    };

    if (this.editMode() && this.editingCategoryId()) {
      this.productService.updateCategory(this.editingCategoryId()!, categoryPayload).subscribe({
        next: () => {
          this.closeDrawer();
          this.fetchData();
        },
        error: (err) => {
          alert(err.error?.message || 'Error al actualizar la categoría.');
        }
      });
    } else {
      this.productService.createCategory(categoryPayload).subscribe({
        next: () => {
          this.closeDrawer();
          this.fetchData();
        },
        error: (err) => {
          alert(err.error?.message || 'Error al crear la categoría.');
        }
      });
    }
  }

  getFilteredCategories(): any[] {
    return this.categories().filter(c => 
      c.name.toLowerCase().includes(this.searchQuery().toLowerCase()) ||
      (c.description && c.description.toLowerCase().includes(this.searchQuery().toLowerCase()))
    );
  }
}
