import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { CartService } from '../../services/cart.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss'
})
export class LoginComponent implements OnInit {
  viewMode = signal<'login' | 'register' | 'forgot' | 'reset'>('login');
  isLoading = signal<boolean>(false);
  errorMessage = signal<string>('');
  successMessage = signal<string>('');

  // Login inputs
  loginEmail = '';
  loginPassword = '';
  // Register inputs
  regFirstName = '';
  regLastName = '';
  regEmail = '';
  regPassword = '';
  regConfirmPassword = '';
  regRole = 'ROLE_CUSTOMER';

  // Password recovery inputs
  forgotEmail = '';
  resetToken = '';
  resetPasswordVal = '';

  constructor(
    private authService: AuthService,
    private cartService: CartService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    // Check if redirect contains mode=reset and token
    this.route.queryParams.subscribe(params => {
      const mode = params['mode'];
      const token = params['token'];
      if (mode === 'reset' && token) {
        this.viewMode.set('reset');
        this.resetToken = token;
      }
    });
  }

  switchMode(mode: 'login' | 'register' | 'forgot' | 'reset'): void {
    this.viewMode.set(mode);
    this.errorMessage.set('');
    this.successMessage.set('');
  }

  onLogin(): void {
    if (!this.loginEmail || !this.loginPassword) return;

    this.isLoading.set(true);
    this.errorMessage.set('');

    this.authService.login({ email: this.loginEmail, password: this.loginPassword }).subscribe({
      next: () => {
        this.isLoading.set(false);
        // Sync cart after login
        this.cartService.syncLocalCartWithServer();
        this.router.navigate(['/']);
      },
      error: (err) => {
        this.isLoading.set(false);
        this.errorMessage.set(err.error?.message || 'Error al iniciar sesión. Verifica tus credenciales.');
      }
    });
  }

  onRegister(): void {
    if (!this.regFirstName.trim() || !this.regLastName.trim() || !this.regEmail.trim() || !this.regPassword) {
      this.errorMessage.set('Por favor, completa todos los campos del registro.');
      return;
    }

    if (this.regPassword !== this.regConfirmPassword) {
      this.errorMessage.set('Las contraseñas ingresadas no coinciden.');
      return;
    }

    if (this.regPassword.length < 6) {
      this.errorMessage.set('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set('');

    const regName = `${this.regFirstName.trim()} ${this.regLastName.trim()}`;

    const dto = {
      name: regName,
      email: this.regEmail.trim(),
      password: this.regPassword,
      role: this.regRole,
      phone: '',
      address: ''
    };

    this.authService.register(dto).subscribe({
      next: () => {
        // Auto-login after registration
        this.authService.login({ email: this.regEmail.trim(), password: this.regPassword }).subscribe({
          next: () => {
            this.isLoading.set(false);
            this.cartService.syncLocalCartWithServer();
            this.router.navigate(['/']);
          }
        });
      },
      error: (err) => {
        this.isLoading.set(false);
        this.errorMessage.set(err.error?.message || err.error?.validationErrors?.email || 'Error al registrarse. Intente con otro correo.');
      }
    });
  }  onForgot(): void {
    if (!this.forgotEmail) return;

    this.isLoading.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');

    this.authService.forgotPassword(this.forgotEmail).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        this.successMessage.set(res.message || 'Token generado con éxito. Revisa la consola de Spring Boot.');
        setTimeout(() => this.switchMode('reset'), 3000);
      },
      error: (err) => {
        this.isLoading.set(false);
        this.errorMessage.set(err.error?.message || 'Error al solicitar recuperación.');
      }
    });
  }

  onReset(): void {
    if (!this.resetToken || !this.resetPasswordVal) return;

    this.isLoading.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');

    this.authService.resetPassword({ token: this.resetToken, newPassword: this.resetPasswordVal }).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        this.successMessage.set('Contraseña actualizada exitosamente. Redirigiendo a Iniciar Sesión...');
        setTimeout(() => this.switchMode('login'), 2500);
      },
      error: (err) => {
        this.isLoading.set(false);
        this.errorMessage.set(err.error?.message || 'Error al restablecer la contraseña.');
      }
    });
  }
}
