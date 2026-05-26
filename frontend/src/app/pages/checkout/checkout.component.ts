import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CartService } from '../../services/cart.service';
import { OrderService } from '../../services/order.service';
import { AuthService } from '../../services/auth.service';

export interface ShippingAddress {
  id?: string;
  receiverName: string;
  phone: string;
  country: string;
  region: string;
  province: string;
  district: string;
  exactAddress: string;
  reference?: string;
  postalCode?: string;
  addressType: 'CASA' | 'DEPARTAMENTO' | 'OFICINA';
  isDefault?: boolean;
}

@Component({
  selector: 'app-checkout',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './checkout.component.html',
  styleUrl: './checkout.component.scss'
})
export class CheckoutComponent implements OnInit {
  checkoutStep = signal<'envio' | 'pago'>('envio');

  // Shipping Address Form Fields
  receiverName = '';
  phone = '';
  country = 'Perú';
  region = '';
  province = '';
  district = '';
  exactAddress = '';
  reference = '';
  postalCode = '';
  addressType: 'CASA' | 'DEPARTAMENTO' | 'OFICINA' = 'CASA';
  addressTypes: ('CASA' | 'DEPARTAMENTO' | 'OFICINA')[] = ['CASA', 'DEPARTAMENTO', 'OFICINA'];
  guardarDireccion = true;

  setAddressType(type: 'CASA' | 'DEPARTAMENTO' | 'OFICINA'): void {
    this.addressType = type;
  }
  marcarPredeterminada = false;

  savedAddresses = signal<ShippingAddress[]>([]);
  selectedAddressId = signal<string | null>(null);

  // Payment inputs
  paymentMethod = signal<'TARJETA_CREDITO' | 'PAYPAL'>('TARJETA_CREDITO');
  cardName = '';
  cardNumber = '';
  cardExpiry = '';
  cardCvv = '';

  isProcessingCheckout = signal<boolean>(false);
  errorValMessage = signal<string>('');

  constructor(
    public cartService: CartService,
    private orderService: OrderService,
    public authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    const user = this.authService.currentUser();
    if (user) {
      this.receiverName = user.name;
    }
    this.loadSavedAddresses();
  }

  getStorageKey(): string {
    const user = this.authService.currentUser();
    return user ? `saved_addresses_${user.id}` : 'saved_addresses_guest';
  }

  loadSavedAddresses(): void {
    const key = this.getStorageKey();
    const stored = localStorage.getItem(key);
    if (stored) {
      try {
        const addresses: ShippingAddress[] = JSON.parse(stored);
        this.savedAddresses.set(addresses);
        
        // Find default address
        const def = addresses.find(a => a.isDefault);
        if (def) {
          this.selectAddress(def);
        }
      } catch (e) {
        console.error('Error loading saved addresses', e);
      }
    }
  }

  selectAddress(addr: ShippingAddress): void {
    this.selectedAddressId.set(addr.id || null);
    this.receiverName = addr.receiverName;
    this.phone = addr.phone;
    this.country = addr.country;
    this.region = addr.region;
    this.province = addr.province;
    this.district = addr.district;
    this.exactAddress = addr.exactAddress;
    this.reference = addr.reference || '';
    this.postalCode = addr.postalCode || '';
    this.addressType = addr.addressType;
    this.marcarPredeterminada = !!addr.isDefault;
  }

  clearAddressForm(): void {
    this.selectedAddressId.set(null);
    const user = this.authService.currentUser();
    this.receiverName = user ? user.name : '';
    this.phone = '';
    this.country = 'Perú';
    this.region = '';
    this.province = '';
    this.district = '';
    this.exactAddress = '';
    this.reference = '';
    this.postalCode = '';
    this.addressType = 'CASA';
    this.marcarPredeterminada = false;
  }

  goToPayment(): void {
    if (!this.receiverName.trim() || !this.phone.trim() || !this.country.trim() || 
        !this.region.trim() || !this.province.trim() || !this.district.trim() || 
        !this.exactAddress.trim()) {
      this.errorValMessage.set('Por favor, completa todos los campos obligatorios de entrega.');
      return;
    }
    this.errorValMessage.set('');
    this.checkoutStep.set('pago');
  }

  goToShipping(): void {
    this.errorValMessage.set('');
    this.checkoutStep.set('envio');
  }

  onSubmitCheckout(): void {
    // Validate shipping info
    if (!this.receiverName.trim() || !this.phone.trim() || !this.exactAddress.trim() || !this.district.trim() || !this.region.trim()) {
      this.errorValMessage.set('La dirección de entrega está incompleta.');
      this.checkoutStep.set('envio');
      return;
    }

    if (this.paymentMethod() === 'TARJETA_CREDITO') {
      if (!this.cardName.trim() || !this.cardNumber.trim() || !this.cardExpiry.trim() || !this.cardCvv.trim()) {
        this.errorValMessage.set('Por favor, completa todos los datos de tu tarjeta de crédito.');
        return;
      }
    }

    this.isProcessingCheckout.set(true);
    this.errorValMessage.set('');

    // Concatenate beautiful structured shipping address string
    const refStr = this.reference.trim() ? ` (Ref: ${this.reference.trim()})` : '';
    const cpStr = this.postalCode.trim() ? ` (CP: ${this.postalCode.trim()})` : '';
    const structuredAddress = `${this.receiverName.trim()} | Tel: ${this.phone.trim()} | ${this.exactAddress.trim()}${refStr} - ${this.district.trim()}, ${this.province.trim()}, ${this.region.trim()}, ${this.country.trim()}${cpStr} [Tipo: ${this.addressType}]`;

    // Process address saving if requested
    if (this.guardarDireccion) {
      this.saveAddressToStorage();
    }

    this.orderService.checkout(structuredAddress, this.paymentMethod()).subscribe({
      next: (order) => {
        this.isProcessingCheckout.set(false);
        this.cartService.clear();
        this.router.navigate(['/order-confirmation', order.orderNumber]);
      },
      error: (err) => {
        this.isProcessingCheckout.set(false);
        this.errorValMessage.set(err.error?.message || 'Error al procesar el pedido. Verifica el stock en tienda.');
      }
    });
  }

  saveAddressToStorage(): void {
    const key = this.getStorageKey();
    let addresses: ShippingAddress[] = [];
    const stored = localStorage.getItem(key);
    if (stored) {
      try {
        addresses = JSON.parse(stored);
      } catch (e) {}
    }

    // Create unique ID for address if it's new
    const id = this.selectedAddressId() || 'addr_' + Date.now();

    // If marked as default, unmark others
    if (this.marcarPredeterminada) {
      addresses.forEach(a => a.isDefault = false);
    }

    const newAddress: ShippingAddress = {
      id,
      receiverName: this.receiverName.trim(),
      phone: this.phone.trim(),
      country: this.country.trim(),
      region: this.region.trim(),
      province: this.province.trim(),
      district: this.district.trim(),
      exactAddress: this.exactAddress.trim(),
      reference: this.reference.trim() || undefined,
      postalCode: this.postalCode.trim() || undefined,
      addressType: this.addressType,
      isDefault: this.marcarPredeterminada
    };

    // Filter out existing and push new/updated
    addresses = addresses.filter(a => a.id !== id);
    addresses.push(newAddress);

    localStorage.setItem(key, JSON.stringify(addresses));
    this.savedAddresses.set(addresses);
    this.selectedAddressId.set(id);
  }
}
