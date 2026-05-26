import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ProductService } from '../../services/product.service';
import { OrderService } from '../../services/order.service';
import { Product, Category, Order, OrderStatus } from '../../types';

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './admin.component.html',
  styleUrl: './admin.component.scss'
})
export class AdminComponent implements OnInit {
  currentTab = signal<'stats' | 'products' | 'orders'>('stats');
  products = signal<Product[]>([]);
  categories = signal<Category[]>([]);
  orders = signal<Order[]>([]);
  editMode = signal<boolean>(false);
  editingProductId = signal<number | null>(null);

  // CRUD Form fields
  formName = '';
  formDescription = '';
  formPrice = 0.0;
  formStock = 10;
  formCategoryId = 1;
  formStyle = 'minimalista';
  formImageUrl = '';

  constructor(
    private productService: ProductService,
    private orderService: OrderService
  ) {}

  ngOnInit(): void {
    this.fetchData();
  }

  fetchData(): void {
    // Fetch products
    this.productService.getProducts().subscribe(prods => this.products.set(prods));
    
    // Fetch categories
    this.productService.getCategories().subscribe(cats => {
      this.categories.set(cats);
      if (cats.length > 0) this.formCategoryId = cats[0].id;
    });

    // Fetch all orders for administration panel
    this.orderService.getAllOrders().subscribe(ords => this.orders.set(ords));
  }

  getTotalSales(): number {
    return this.orders().reduce((sum, order) => sum + Number(order.totalAmount), 0);
  }

  getLowStockCount(): number {
    return this.products().filter(p => p.stock <= 5).length;
  }

  loadProductToEdit(product: Product): void {
    this.editMode.set(true);
    this.editingProductId.set(product.id);
    this.formName = product.name;
    this.formDescription = product.description;
    this.formPrice = product.price;
    this.formStock = product.stock;
    this.formCategoryId = product.category.id;
    this.formStyle = product.style;
    this.formImageUrl = product.imageUrl || '';
  }

  cancelEdit(): void {
    this.editMode.set(false);
    this.editingProductId.set(null);
    this.clearForm();
  }

  clearForm(): void {
    this.formName = '';
    this.formDescription = '';
    this.formPrice = 0.0;
    this.formStock = 10;
    this.formImageUrl = '';
    if (this.categories().length > 0) this.formCategoryId = this.categories()[0].id;
    this.formStyle = 'minimalista';
  }

  deleteProduct(id: number): void {
    if (confirm('¿Estás seguro de que deseas eliminar este producto (soft delete)?')) {
      this.productService.deleteProduct(id).subscribe(() => this.fetchData());
    }
  }

  onSaveProduct(): void {
    if (!this.formName || !this.formPrice || !this.formStock) return;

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
          this.cancelEdit();
          this.fetchData();
        }
      });
    } else {
      this.productService.createProduct(productPayload, this.formCategoryId).subscribe({
        next: () => {
          this.clearForm();
          this.fetchData();
        }
      });
    }
  }

  onUpdateOrder(orderId: number, status: string, trackingNumber: string): void {
    this.orderService.updateOrderStatus(orderId, status as OrderStatus, trackingNumber).subscribe({
      next: () => {
        alert('Pedido actualizado con éxito');
        this.fetchData();
      }
    });
  }
}
