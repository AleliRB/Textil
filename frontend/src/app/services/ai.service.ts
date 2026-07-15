import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap, of } from 'rxjs';
import { AIChatResponse, Product } from '../types';
import { AuthService } from './auth.service';
import { environment } from '../../environments/environment';

export interface ChatMessage {
  sender: 'user' | 'ai';
  text: string;
  timestamp: Date;
  products?: Product[];
}

@Injectable({
  providedIn: 'root'
})
export class AIService {
  private apiUrl = `${environment.apiUrl}/ai`;

  // Reactive signal containing the full message thread history
  messages = signal<ChatMessage[]>([
    {
      sender: 'ai',
      text: 'Hola. Soy tu Asistente de Estilo y Personal Shopper. Estoy aqui para sugerirte outfits de alta costura, analizar tu guardarropa y recomendarte prendas ideales de nuestra coleccion. ¿Que look tienes en mente hoy (casual, elegante, minimalista, deportivo, urbano)?',
      timestamp: new Date()
    }
  ]);

  isLoading = signal<boolean>(false);
  guestMessageCount = signal<number>(0);

  constructor(private http: HttpClient, private authService: AuthService) {
    this.loadHistoryFromSession();
    this.loadGuestCountFromSession();
  }

  sendMessage(messageText: string): Observable<any> {
    // Check local guest limit
    if (!this.authService.isAuthenticated()) {
      if (this.guestMessageCount() >= 5) {
        const warningMsg: ChatMessage = {
          sender: 'ai',
          text: 'Has alcanzado el límite de 5 consultas gratuitas para invitados. Por favor, inicia sesión para continuar conversando con tu Asistente de Estilo Virtual.',
          timestamp: new Date()
        };
        this.messages.update(prev => [...prev, warningMsg]);
        return of(null);
      }

      // Increment count
      const newCount = this.guestMessageCount() + 1;
      this.guestMessageCount.set(newCount);
      sessionStorage.setItem('guest_chat_count', newCount.toString());
    }

    const userMsg: ChatMessage = {
      sender: 'user',
      text: messageText,
      timestamp: new Date()
    };

    // Update messages thread instantly
    this.messages.update(prev => [...prev, userMsg]);
    this.isLoading.set(true);

    return this.http.post<AIChatResponse>(`${this.apiUrl}/chat`, { message: messageText }, {
      headers: this.authService.getAuthHeaders()
    }).pipe(
      tap({
        next: (res) => {
          const aiMsg: ChatMessage = {
            sender: 'ai',
            text: res.response,
            timestamp: new Date(),
            products: res.recommendedProducts
          };
          this.messages.update(prev => [...prev, aiMsg]);
          this.saveHistoryToSession();
          this.isLoading.set(false);
        },
        error: (err) => {
          let text = 'Disculpe, tuve un problema al conectarme con mis servidores de moda. Por favor, intentelo de nuevo en unos momentos.';
          if (err.status === 403) {
            text = 'Has alcanzado el límite de 5 consultas gratuitas para invitados. Por favor, inicia sesión para continuar chateando.';
            if (!this.authService.isAuthenticated()) {
              this.guestMessageCount.set(5);
              sessionStorage.setItem('guest_chat_count', '5');
            }
          }
          const errorMsg: ChatMessage = {
            sender: 'ai',
            text: text,
            timestamp: new Date()
          };
          this.messages.update(prev => [...prev, errorMsg]);
          this.isLoading.set(false);
        }
      })
    );
  }

  clearHistory(): void {
    const defaultMsg: ChatMessage = {
      sender: 'ai',
      text: '¡Hola de nuevo! Guardarropa limpio. Cuéntame, ¿para qué ocasión buscas vestir hoy?',
      timestamp: new Date()
    };
    this.messages.set([defaultMsg]);
    sessionStorage.removeItem('chat_history');
    if (!this.authService.isAuthenticated()) {
      this.guestMessageCount.set(0);
      sessionStorage.removeItem('guest_chat_count');
    }
  }

  private saveHistoryToSession(): void {
    sessionStorage.setItem('chat_history', JSON.stringify(this.messages()));
  }

  private loadHistoryFromSession(): void {
    const saved = sessionStorage.getItem('chat_history');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        // Map timestamps back to Date objects
        const formatted = parsed.map((m: any) => ({
          ...m,
          timestamp: new Date(m.timestamp)
        }));
        this.messages.set(formatted);
      } catch (e) {}
    }
  }

  private loadGuestCountFromSession(): void {
    const savedCount = sessionStorage.getItem('guest_chat_count');
    if (savedCount) {
      try {
        this.guestMessageCount.set(parseInt(savedCount, 10));
      } catch (e) {}
    }
  }
}
