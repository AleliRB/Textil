package com.example.demo.controller;

import com.example.demo.dto.*;
import com.example.demo.entity.User;
import com.example.demo.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    @Autowired
    private AuthService authService;

    @PostMapping("/register")
    public ResponseEntity<?> registerUser(@Valid @RequestBody UserRegisterDto registerDto) {
        User user = authService.registerUser(registerDto);
        Map<String, Object> response = new HashMap<>();
        response.put("message", "Usuario registrado exitosamente");
        response.put("userId", user.getId());
        response.put("email", user.getEmail());
        response.put("name", user.getName());
        return ResponseEntity.ok(response);
    }

    @PostMapping("/login")
    public ResponseEntity<?> authenticateUser(@Valid @RequestBody UserLoginDto loginDto) {
        JwtResponseDto jwtResponse = authService.authenticateUser(loginDto);
        return ResponseEntity.ok(jwtResponse);
    }

    @PostMapping("/refresh")
    public ResponseEntity<?> refreshSession(@Valid @RequestBody TokenRefreshRequestDto refreshDto) {
        TokenRefreshResponseDto refreshResponse = authService.refreshSession(refreshDto);
        return ResponseEntity.ok(refreshResponse);
    }

    @PostMapping("/logout")
    public ResponseEntity<?> logoutUser() {
        // Retrieve logged-in user id from security context
        com.example.demo.config.UserDetailsImpl userDetails =
                (com.example.demo.config.UserDetailsImpl) SecurityContextHolder.getContext().getAuthentication().getPrincipal();

        authService.logoutUser(userDetails.getId());
        Map<String, String> response = new HashMap<>();
        response.put("message", "Sesión cerrada exitosamente");
        return ResponseEntity.ok(response);
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<?> forgotPassword(@Valid @RequestBody PasswordResetRequestDto requestDto) {
        authService.initiateForgotPassword(requestDto);
        Map<String, String> response = new HashMap<>();
        response.put("message", "Si el correo está registrado, recibirás un token de recuperación en tu consola");
        return ResponseEntity.ok(response);
    }

    @PostMapping("/reset-password")
    public ResponseEntity<?> resetPassword(@Valid @RequestBody PasswordResetConfirmDto confirmDto) {
        authService.resetPassword(confirmDto);
        Map<String, String> response = new HashMap<>();
        response.put("message", "Contraseña restablecida exitosamente");
        return ResponseEntity.ok(response);
    }
}
