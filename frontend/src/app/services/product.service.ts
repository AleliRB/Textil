import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Product, Category, Review } from '../types';
import { AuthService } from './auth.service';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class ProductService {
  private apiUrl = `${environment.apiUrl}/products`;

  constructor(private http: HttpClient, private authService: AuthService) {}

  getProducts(category?: number, style?: string, search?: string): Observable<Product[]> {
    let params: any = {};
    if (category) params.category = category.toString();
    if (style) params.style = style;
    if (search) params.search = search;

    return this.http.get<Product[]>(this.apiUrl, { params });
  }

  getProductById(id: number): Observable<Product> {
    return this.http.get<Product>(`${this.apiUrl}/${id}`);
  }

  getCategories(): Observable<Category[]> {
    return this.http.get<Category[]>(`${this.apiUrl}/categories`);
  }

  // Admin and Seller actions
  createProduct(product: Partial<Product>, categoryId: number): Observable<Product> {
    return this.http.post<Product>(`${this.apiUrl}?categoryId=${categoryId}`, product, {
      headers: this.authService.getAuthHeaders()
    });
  }

  updateProduct(id: number, product: Partial<Product>, categoryId: number): Observable<Product> {
    return this.http.put<Product>(`${`${this.apiUrl}/${id}`}?categoryId=${categoryId}`, product, {
      headers: this.authService.getAuthHeaders()
    });
  }

  deleteProduct(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`, {
      headers: this.authService.getAuthHeaders()
    });
  }

  createCategory(category: Partial<Category>): Observable<Category> {
    return this.http.post<Category>(`${this.apiUrl}/categories`, category, {
      headers: this.authService.getAuthHeaders()
    });
  }

  updateCategory(id: number, category: Partial<Category>): Observable<Category> {
    return this.http.put<Category>(`${this.apiUrl}/categories/${id}`, category, {
      headers: this.authService.getAuthHeaders()
    });
  }

  deleteCategory(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/categories/${id}`, {
      headers: this.authService.getAuthHeaders()
    });
  }

  // Product reviews
  getReviews(productId: number): Observable<Review[]> {
    return this.http.get<Review[]>(`${this.apiUrl}/${productId}/reviews`);
  }

  addReview(productId: number, rating: number, comment: string, images?: string[]): Observable<Review> {
    return this.http.post<Review>(`${this.apiUrl}/${productId}/reviews`, { rating, comment, images }, {
      headers: this.authService.getAuthHeaders()
    });
  }
}
