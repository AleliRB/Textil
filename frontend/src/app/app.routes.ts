import { Routes } from '@angular/router';
import { authGuard, adminGuard } from './guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/home/home.component').then(c => c.HomeComponent)
  },
  {
    path: 'login',
    loadComponent: () => import('./pages/login/login.component').then(c => c.LoginComponent)
  },
  {
    path: 'product/:id',
    loadComponent: () => import('./pages/product-detail/product-detail.component').then(c => c.ProductDetailComponent)
  },
  {
    path: 'cart',
    loadComponent: () => import('./pages/cart/cart.component').then(c => c.CartComponent)
  },
  {
    path: 'wishlist',
    loadComponent: () => import('./pages/wishlist/wishlist.component').then(c => c.WishlistComponent)
  },
  {
    path: 'checkout',
    loadComponent: () => import('./pages/checkout/checkout.component').then(c => c.CheckoutComponent),
    canActivate: [authGuard]
  },
  {
    path: 'order-history',
    loadComponent: () => import('./pages/order-history/order-history.component').then(c => c.OrderHistoryComponent)
  },
  {
    path: 'loyalty',
    loadComponent: () => import('./pages/loyalty-dashboard/loyalty-dashboard.component').then(c => c.LoyaltyDashboardComponent),
    canActivate: [authGuard]
  },
  {
    path: 'profile',
    loadComponent: () => import('./pages/profile/profile.component').then(c => c.ProfileComponent),
    canActivate: [authGuard]
  },
  {
    path: 'order-confirmation/:orderNumber',
    loadComponent: () => import('./pages/order-confirmation/order-confirmation.component').then(c => c.OrderConfirmationComponent),
    canActivate: [authGuard]
  },
  {
    path: 'admin',
    loadComponent: () => import('./pages/admin/admin.component').then(c => c.AdminComponent),
    canActivate: [adminGuard],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', loadComponent: () => import('./pages/admin/dashboard/dashboard.component').then(c => c.DashboardComponent) },
      { path: 'products', loadComponent: () => import('./pages/admin/products/products.component').then(c => c.ProductsComponent) },
      { path: 'categories', loadComponent: () => import('./pages/admin/categories/categories.component').then(c => c.CategoriesComponent) },
      { path: 'orders', loadComponent: () => import('./pages/admin/orders/orders.component').then(c => c.OrdersComponent) },
      { path: 'users', loadComponent: () => import('./pages/admin/users/users.component').then(c => c.UsersComponent) }
    ]
  },
  {
    path: '**',
    redirectTo: ''
  }
];
