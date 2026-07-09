export interface Role {
  id: number;
  name: string;
}

export interface User {
  id: number;
  name: string;
  email: string;
  role: string;
  phone?: string;
  address?: string;
  blocked?: boolean;
  createdAt?: string;
}

export interface Category {
  id: number;
  name: string;
  description: string;
  slug: string;
  imageUrl?: string;
  active?: boolean;
}

export interface Product {
  id: number;
  name: string;
  description: string;
  price: number;
  stock: number;
  category: Category;
  imageUrl?: string;
  style: string;
  createdAt: string;
}

export interface CartItem {
  id: number;
  product: Product;
  quantity: number;
}

export interface Cart {
  id: number;
  user?: any;
  cartItems: CartItem[];
  updatedAt: string;
}

export enum OrderStatus {
  PENDING = 'PENDING',
  PAID = 'PAID',
  SHIPPED = 'SHIPPED',
  DELIVERED = 'DELIVERED',
  CANCELLED = 'CANCELLED'
}

export interface OrderItem {
  id: number;
  product: Product;
  quantity: number;
  price: number;
}

export interface Order {
  id: number;
  orderNumber: string;
  totalAmount: number;
  status: OrderStatus;
  shippingAddress: string;
  trackingNumber?: string;
  orderItems: OrderItem[];
  createdAt: string;
  user?: User; // Registered buyer account
}

export interface Wishlist {
  id: number;
  user?: User;
  product: Product;
  createdAt?: string;
}

export interface Review {
  id: number;
  user: User;
  rating: number;
  comment: string;
  images?: string[];
  createdAt: string;
}

export interface AIChatResponse {
  response: string;
  recommendedProducts: Product[];
}

// --- DTO Interfaces for API requests and responses ---

export interface JwtResponseDto {
  token: string;
  type?: string;
  refreshToken: string;
  id: number;
  name: string;
  email: string;
  role: string;
}

export interface UserLoginDto {
  email: string;
  password?: string;
}

export interface UserRegisterDto {
  name: string;
  email: string;
  password?: string;
  role?: string;
  phone?: string;
  address?: string;
}

export interface TokenRefreshRequestDto {
  refreshToken: string;
}

export interface TokenRefreshResponseDto {
  token: string;
  type?: string;
  refreshToken?: string;
}

export interface PasswordResetRequestDto {
  email: string;
}

export interface PasswordResetConfirmDto {
  token: string;
  newPassword?: string;
}
