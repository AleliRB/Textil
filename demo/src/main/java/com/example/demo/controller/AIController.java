package com.example.demo.controller;
 
import com.example.demo.config.UserDetailsImpl;
import com.example.demo.dto.AIChatRequestDto;
import com.example.demo.dto.AIChatResponseDto;
import com.example.demo.service.GeminiService;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import java.util.Map;
 
@RestController
@RequestMapping("/api/ai")
public class AIController {
 
    @Autowired
    private GeminiService geminiService;
 
    @PostMapping("/chat")
    public ResponseEntity<?> getStyleAdvice(@Valid @RequestBody AIChatRequestDto requestDto, HttpSession session) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        Object principal = (authentication != null) ? authentication.getPrincipal() : null;
        Long userId = -1L;
        String name = "Invitado";
 
        if (principal instanceof UserDetailsImpl) {
            UserDetailsImpl userDetails = (UserDetailsImpl) principal;
            userId = userDetails.getId();
            name = userDetails.getName();
        }
 
        // Límite de mensajes para usuarios no autenticados (invitados)
        if (userId == -1L) {
            Integer count = (Integer) session.getAttribute("guest_chat_count");
            if (count == null) {
                count = 0;
            }
            if (count >= 5) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(Map.of("error", "Límite de mensajes de invitado alcanzado. Por favor, inicia sesión para continuar."));
            }
            session.setAttribute("guest_chat_count", count + 1);
        }
 
        AIChatResponseDto response = geminiService.getStyleAdvice(
                userId,
                name,
                requestDto.getMessage()
        );
 
        return ResponseEntity.ok(response);
    }
}
