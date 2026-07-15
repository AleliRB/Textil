import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
import { ProfileService } from '../../services/profile.service';
import { AuthService } from '../../services/auth.service';
import { OrderService } from '../../services/order.service';
import { LoyaltyService } from '../../services/loyalty.service';
import { NotificationService } from '../../services/notification.service';
import { WishlistService } from '../../services/wishlist.service';
import { CartService } from '../../services/cart.service';
import { User, Address, Notification, Product } from '../../types';
 
@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.scss'
})
export class ProfileComponent implements OnInit {
  selectedTab = signal<string>('personal-info');
  isLoading = signal<boolean>(false);
 
  // Personal Info Signals
  name = signal<string>('');
  lastName = signal<string>('');
  email = signal<string>('');
  phone = signal<string>('');
  address = signal<string>('');
  city = signal<string>('');
  country = signal<string>('');
  postalCode = signal<string>('');
  personalInfoMessage = signal<string>('');
  personalInfoError = signal<boolean>(false);
 
  // Security Signals
  currentPassword = signal<string>('');
  newPassword = signal<string>('');
  confirmPassword = signal<string>('');
  securityMessage = signal<string>('');
  securityError = signal<boolean>(false);
  twoFactorEnabled = signal<boolean>(false);
 
  // Addresses CRUD
  addressesList = signal<Address[]>([]);
  showAddressModal = signal<boolean>(false);
  editingAddressId = signal<number | null>(null);
  modalReceiverName = '';
  modalPhone = '';
  modalCountry = '';
  modalRegion = '';
  modalProvince = '';
  modalDistrict = '';
  modalExactAddress = '';
  modalReference = '';
  modalPostalCode = '';
  modalAddressType = 'CASA';
  modalIsDefault = false;
 
  // Orders List & Tracking
  ordersList = signal<any[]>([]);
  trackingOrder = signal<any | null>(null);
 
  // Coupons List
  couponsList = signal<any[]>([]);
  couponTab = signal<string>('available'); // available | used | expired
  copiedCouponCode = signal<string | null>(null);
 
  // Loyalty (Points & Rewards)
  loyaltyStatus = signal<any | null>(null);
  pointsHistory = signal<any[]>([]);
 
  // Notifications List
  notificationsList = signal<Notification[]>([]);
 
  // Configuration Settings
  selectedLanguage = signal<string>('es');
  selectedCurrency = signal<string>('USD');
 
  constructor(
    private profileService: ProfileService,
    public authService: AuthService,
    private orderService: OrderService,
    private loyaltyService: LoyaltyService,
    private notificationService: NotificationService,
    public wishlistService: WishlistService,
    public cartService: CartService,
    private router: Router,
    private route: ActivatedRoute
  ) {}
 
  ngOnInit(): void {
    if (!this.authService.isAuthenticated()) {
      this.router.navigate(['/login']);
      return;
    }
 
    this.route.queryParams.subscribe(params => {
      if (params['tab']) {
        this.selectedTab.set(params['tab']);
      }
    });
 
    this.loadProfileData();
    this.loadAddresses();
    this.loadOrders();
    this.loadCoupons();
    this.loadLoyalty();
    this.loadNotifications();
    this.wishlistService.fetchWishlist();
  }
 
  // Load User Profile Data
  loadProfileData(): void {
    this.isLoading.set(true);
    this.profileService.getProfile().subscribe({
      next: (user) => {
        this.name.set(user.name || '');
        this.lastName.set(user.lastName || '');
        this.email.set(user.email || '');
        this.phone.set(user.phone || '');
        this.address.set(user.address || '');
        this.city.set(user.city || '');
        this.country.set(user.country || '');
        this.postalCode.set(user.postalCode || '');
        this.twoFactorEnabled.set(user.twoFactorEnabled || false);
        this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false)
    });
  }
 
  // Save Personal Info
  savePersonalInfo(): void {
    this.personalInfoMessage.set('');
    const updateDto: Partial<User> = {
      name: this.name(),
      lastName: this.lastName(),
      email: this.email(),
      phone: this.phone(),
      address: this.address(),
      city: this.city(),
      country: this.country(),
      postalCode: this.postalCode()
    };
 
    this.profileService.updateProfile(updateDto).subscribe({
      next: (updatedUser) => {
        this.personalInfoError.set(false);
        this.personalInfoMessage.set('Información personal guardada con éxito.');
        // Update credentials local Cache in AuthService
        const current = this.authService.currentUser();
        if (current) {
          current.name = updatedUser.name;
          current.email = updatedUser.email;
          current.phone = updatedUser.phone;
          current.address = updatedUser.address;
          current.lastName = updatedUser.lastName;
          current.city = updatedUser.city;
          current.country = updatedUser.country;
          current.postalCode = updatedUser.postalCode;
        }
      },
      error: (err) => {
        this.personalInfoError.set(true);
        this.personalInfoMessage.set(err.error?.message || 'Error al guardar los cambios.');
      }
    });
  }
 
  // Change Password
  changePasswordSubmit(): void {
    this.securityMessage.set('');
    if (this.newPassword() !== this.confirmPassword()) {
      this.securityError.set(true);
      this.securityMessage.set('La nueva contraseña y la confirmación no coinciden.');
      return;
    }
 
    this.profileService.changePassword(this.currentPassword(), this.newPassword()).subscribe({
      next: () => {
        this.securityError.set(false);
        this.securityMessage.set('Contraseña modificada con éxito.');
        this.currentPassword.set('');
        this.newPassword.set('');
        this.confirmPassword.set('');
      },
      error: (err) => {
        this.securityError.set(true);
        this.securityMessage.set(err.error?.message || 'Error al modificar contraseña. Verifica tu clave actual.');
      }
    });
  }
 
  // Toggle Two Factor Authentication
  toggle2FA(): void {
    this.profileService.toggle2FA().subscribe({
      next: (res) => {
        this.twoFactorEnabled.set(res.twoFactorEnabled);
        alert(res.message);
      }
    });
  }
 
  // Address CRUD Operations
  loadAddresses(): void {
    this.profileService.getAddresses().subscribe({
      next: (list) => this.addressesList.set(list)
    });
  }
 
  openAddAddressModal(): void {
    this.editingAddressId.set(null);
    this.modalReceiverName = '';
    this.modalPhone = '';
    this.modalCountry = '';
    this.modalRegion = '';
    this.modalProvince = '';
    this.modalDistrict = '';
    this.modalExactAddress = '';
    this.modalReference = '';
    this.modalPostalCode = '';
    this.modalAddressType = 'CASA';
    this.modalIsDefault = false;
    this.showAddressModal.set(true);
  }
 
  openEditAddressModal(addr: Address): void {
    this.editingAddressId.set(addr.id || null);
    this.modalReceiverName = addr.receiverName;
    this.modalPhone = addr.phone;
    this.modalCountry = addr.country;
    this.modalRegion = addr.region;
    this.modalProvince = addr.province;
    this.modalDistrict = addr.district;
    this.modalExactAddress = addr.exactAddress;
    this.modalReference = addr.reference || '';
    this.modalPostalCode = addr.postalCode || '';
    this.modalAddressType = addr.addressType;
    this.modalIsDefault = addr.isDefault;
    this.showAddressModal.set(true);
  }
 
  closeAddressModal(): void {
    this.showAddressModal.set(false);
  }
 
  saveAddress(): void {
    const payload: Address = {
      receiverName: this.modalReceiverName,
      phone: this.modalPhone,
      country: this.modalCountry,
      region: this.modalRegion,
      province: this.modalProvince,
      district: this.modalDistrict,
      exactAddress: this.modalExactAddress,
      reference: this.modalReference || undefined,
      postalCode: this.modalPostalCode || undefined,
      addressType: this.modalAddressType,
      isDefault: this.modalIsDefault
    };
 
    if (this.editingAddressId()) {
      this.profileService.updateAddress(this.editingAddressId()!, payload).subscribe({
        next: () => {
          this.loadAddresses();
          this.showAddressModal.set(false);
        }
      });
    } else {
      this.profileService.addAddress(payload).subscribe({
        next: () => {
          this.loadAddresses();
          this.showAddressModal.set(false);
        }
      });
    }
  }
 
  deleteAddress(id: number): void {
    if (confirm('¿Estás seguro de eliminar esta dirección?')) {
      this.profileService.deleteAddress(id).subscribe({
        next: () => this.loadAddresses()
      });
    }
  }
 
  setDefaultAddress(id: number): void {
    this.profileService.setDefaultAddress(id).subscribe({
      next: () => this.loadAddresses()
    });
  }
 
  // Orders History
  loadOrders(): void {
    this.orderService.getOrderHistory().subscribe({
      next: (list) => this.ordersList.set(list)
    });
  }
 
  viewOrderDetails(order: any): void {
    this.trackingOrder.set(order);
  }
 
  closeOrderDetails(): void {
    this.trackingOrder.set(null);
  }
 
  // Rebuy all items from order
  rebuyOrder(order: any): void {
    if (order.orderItems && order.orderItems.length > 0) {
      for (const item of order.orderItems) {
        this.cartService.addItem(item.product, item.quantity);
      }
      alert('Se agregaron todos los productos al carrito de compras.');
    }
  }
 
  // Download simulated text receipt
  downloadReceipt(order: any): void {
    const title = `=========================================\n`;
    const header = `               TEXTILVALLE               \n          COMPROBANTE DE COMPRA          \n`;
    const bar = `=========================================\n`;
    const details = `Código de Pedido: ${order.orderNumber}\nFecha de Compra: ${new Date(order.createdAt).toLocaleDateString()}\nCliente: ${order.user?.name || this.authService.currentUser()?.name}\nDirección: ${order.shippingAddress}\nEstado: ${order.status}\n`;
    const middle = `-----------------------------------------\nDetalle de Compra:\n`;
    
    let itemsStr = '';
    if (order.orderItems) {
      for (const item of order.orderItems) {
        itemsStr += `- ${item.product.name} (Cant: ${item.quantity}) - $ ${item.price.toFixed(2)}\n`;
      }
    }
    
    const totals = `-----------------------------------------\nTOTAL CARGADO: $ ${order.totalAmount.toFixed(2)}\n=========================================\n¡Gracias por preferir nuestra alta costura!\n`;
    
    const fullText = title + header + bar + details + middle + itemsStr + totals;
    
    const blob = new Blob([fullText], { type: 'text/plain;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `comprobante-${order.orderNumber}.txt`;
    link.click();
  }
 
  // Coupons filtering
  loadCoupons(): void {
    this.loyaltyService.getAllCoupons().subscribe({
      next: (list) => this.couponsList.set(list)
    });
  }
 
  getFilteredCoupons(): any[] {
    const list = this.couponsList();
    const now = new Date();
    if (this.couponTab() === 'available') {
      return list.filter(c => !c.used && (!c.expiryDate || new Date(c.expiryDate) >= now));
    } else if (this.couponTab() === 'used') {
      return list.filter(c => c.used);
    } else {
      // Expired
      return list.filter(c => !c.used && c.expiryDate && new Date(c.expiryDate) < now);
    }
  }
 
  copyCoupon(code: string): void {
    navigator.clipboard.writeText(code).then(() => {
      this.copiedCouponCode.set(code);
      setTimeout(() => this.copiedCouponCode.set(null), 2000);
    });
  }
 
  // Loyalty Points and Badges
  loadLoyalty(): void {
    this.loyaltyService.getLoyaltyStatus().subscribe({
      next: (data) => this.loyaltyStatus.set(data)
    });
 
    this.loyaltyService.getPointsHistory().subscribe({
      next: (list) => this.pointsHistory.set(list)
    });
  }
 
  getLevelIcon(level: string): string {
    const lvl = level?.toLowerCase();
    if (lvl === 'platino') return '🏆';
    if (lvl === 'oro') return '🥇';
    if (lvl === 'plata') return '🥈';
    return '🥉';
  }
 
  getBadgeIcon(iconName: string): string {
    const name = iconName?.toLowerCase();
    if (name === 'shopping-bag') return '🛍️';
    if (name === 'fire') return '🔥';
    if (name === 'sparkles') return '✨';
    return '🏅';
  }
 
  // Notifications logic
  loadNotifications(): void {
    this.notificationService.getNotifications().subscribe({
      next: (list) => {
        this.notificationsList.set(list);
        this.notificationService.updateUnreadCount();
      }
    });
  }
 
  markNotifRead(id: number): void {
    this.notificationService.markAsRead(id).subscribe({
      next: () => this.loadNotifications()
    });
  }
 
  markAllNotifRead(): void {
    this.notificationService.markAllAsRead().subscribe({
      next: () => this.loadNotifications()
    });
  }
 
  deleteNotif(id: number): void {
    this.notificationService.deleteNotification(id).subscribe({
      next: () => this.loadNotifications()
    });
  }
 
  // Delete User Account (Soft delete)
  deleteUserAccount(): void {
    if (confirm('ATENCIÓN: ¿Estás completamente seguro de eliminar tu cuenta? Esta acción no se puede deshacer y perderás tus cupones y puntos VIP.')) {
      this.profileService.deleteAccount().subscribe({
        next: () => {
          this.authService.logout();
          this.router.navigate(['/']);
          alert('Tu cuenta ha sido eliminada con éxito.');
        },
        error: (err) => {
          alert(err.error?.message || 'Error al eliminar la cuenta.');
        }
      });
    }
  }
 
  // Currency and Language Toggles
  changeCurrency(curr: string): void {
    this.selectedCurrency.set(curr);
  }
 
  changeLanguage(lang: string): void {
    this.selectedLanguage.set(lang);
    alert(lang === 'en' ? 'Language changed to English (Simulation)' : 'Idioma cambiado a Español');
  }
 
  // Price formatting helper
  formatPrice(value: number): string {
    if (this.selectedCurrency() === 'PEN') {
      const converted = value * 3.80;
      return `S/. ${converted.toFixed(2)}`;
    }
    return `$ ${value.toFixed(2)}`;
  }
 
  // Check tracking progress step
  getOrderProgressStep(status: string): number {
    const s = status?.toUpperCase();
    if (s === 'PENDING') return 1;
    if (s === 'PAID') return 2;
    if (s === 'SHIPPED') return 4; // Preparing is 3, Shipped is 4
    if (s === 'DELIVERED') return 5;
    if (s === 'CANCELLED') return 0;
    return 3; // Preparing default
  }
}
