import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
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

  constructor(private http: HttpClient, private authService: AuthService) {
    this.loadHistoryFromSession();
  }

  sendMessage(messageText: string): Observable<AIChatResponse> {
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
          const errorMsg: ChatMessage = {
            sender: 'ai',
            text: 'Disculpe, tuve un problema al conectarme con mis servidores de moda. Por favor, intentelo de nuevo en unos momentos.',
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
}
