import { Component, signal, ElementRef, ViewChild, AfterViewChecked, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AIService, ChatMessage } from '../../services/ai.service';
import { CartService } from '../../services/cart.service';
import { AuthService } from '../../services/auth.service';
import { Product } from '../../types';
 
@Component({
  selector: 'app-ai-chatbot',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './ai-chatbot.component.html',
  styleUrl: './ai-chatbot.component.scss'
})
export class AIChatbotComponent implements AfterViewChecked {
  @ViewChild('messageContainer') private messageContainer!: ElementRef;
 
  isOpen = signal<boolean>(false);
  messageText = '';
 
  constructor(
    public aiService: AIService,
    private cartService: CartService,
    public authService: AuthService
  ) {
    // Scroll to bottom automatically when messages array updates
    effect(() => {
      if (this.aiService.messages().length > 0) {
        setTimeout(() => this.scrollToBottom(), 50);
      }
    });
  }
 
  isLimitReached(): boolean {
    return !this.authService.isAuthenticated() && this.aiService.guestMessageCount() >= 5;
  }

  ngAfterViewChecked(): void {
    this.scrollToBottom();
  }

  toggleChat(): void {
    this.isOpen.update(val => !val);
  }

  sendMessage(): void {
    if (!this.messageText.trim()) return;
    
    const text = this.messageText;
    this.messageText = '';
    
    this.aiService.sendMessage(text).subscribe();
  }

  addToCart(product: Product): void {
    this.cartService.addItem(product, 1);
  }

  clearChat(): void {
    this.aiService.clearHistory();
  }

  private scrollToBottom(): void {
    try {
      if (this.messageContainer) {
        this.messageContainer.nativeElement.scrollTop = this.messageContainer.nativeElement.scrollHeight;
      }
    } catch (err) {}
  }
}
