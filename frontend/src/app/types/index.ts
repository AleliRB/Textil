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
  lastName?: string;
  city?: string;
  country?: string;
  postalCode?: string;
  twoFactorEnabled?: boolean;
  points?: number;
  level?: string;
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
 
export interface UserBadge {
  id: number;
  name: string;
  description: string;
  icon: string;
  earnedAt: string;
}
 
export interface PointsHistory {
  id: number;
  points: number;
  description: string;
  createdAt: string;
}
 
export interface UserReward {
  id: number;
  code: string;
  discountPercentage: number;
  description: string;
  used: boolean;
  createdAt: string;
  expiryDate?: string;
}
 
export interface LoyaltyStatus {
  points: number;
  level: string;
  nextLevelName: string;
  nextLevelPoints: number;
  progressPercentage: number;
  pointsToNextLevel: number;
  badges: UserBadge[];
  activeCoupons: UserReward[];
}
 
export interface CheckoutResponse {
  order: Order;
  notifications: string[];
}
 
export interface Address {
  id?: number;
  receiverName: string;
  phone: string;
  country: string;
  region: string;
  province: string;
  district: string;
  exactAddress: string;
  reference?: string;
  postalCode?: string;
  addressType: string;
  isDefault: boolean;
}
 
export interface Notification {
  id: number;
  title: string;
  message: string;
  type: string;
  read: boolean;
  createdAt: string;
}
