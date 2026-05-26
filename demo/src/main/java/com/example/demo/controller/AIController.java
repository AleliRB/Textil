package com.example.demo.controller;

import com.example.demo.config.UserDetailsImpl;
import com.example.demo.dto.AIChatRequestDto;
import com.example.demo.dto.AIChatResponseDto;
import com.example.demo.service.GeminiService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/ai")
public class AIController {

    @Autowired
    private GeminiService geminiService;

    @PostMapping("/chat")
    public ResponseEntity<AIChatResponseDto> getStyleAdvice(@Valid @RequestBody AIChatRequestDto requestDto) {
        Object principal = SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        Long userId = -1L;
        String name = "Invitado";

        if (principal instanceof UserDetailsImpl) {
            UserDetailsImpl userDetails = (UserDetailsImpl) principal;
            userId = userDetails.getId();
            name = userDetails.getName();
        }

        AIChatResponseDto response = geminiService.getStyleAdvice(
                userId,
                name,
                requestDto.getMessage()
        );

        return ResponseEntity.ok(response);
    }
}
