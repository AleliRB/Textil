package com.example.demo.service;

import com.example.demo.config.JwtUtils;
import com.example.demo.config.UserDetailsImpl;
import com.example.demo.dto.*;
import com.example.demo.entity.*;
import com.example.demo.exception.BadRequestException;
import com.example.demo.exception.ResourceNotFoundException;
import com.example.demo.repository.RefreshTokenRepository;
import com.example.demo.repository.RoleRepository;
import com.example.demo.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@Service
public class AuthService {
    private static final Logger logger = LoggerFactory.getLogger(AuthService.class);

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private RoleRepository roleRepository;

    @Autowired
    private RefreshTokenRepository refreshTokenRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private AuthenticationManager authenticationManager;

    @Autowired
    private JwtUtils jwtUtils;

    @Value("${app.jwt.refresh-expiration-ms}")
    private Long refreshTokenDurationMs;

    @Autowired
    private MailService mailService;

    private static class ResetTokenData {
        String email;
        LocalDateTime expiryTime;

        ResetTokenData(String email, LocalDateTime expiryTime) {
            this.email = email;
            this.expiryTime = expiryTime;
        }
    }

    // Temporary storage for password reset tokens with expiration: Token -> Data
    private final Map<String, ResetTokenData> resetTokens = new java.util.concurrent.ConcurrentHashMap<>();

    @Transactional
    public User registerUser(UserRegisterDto registerDto) {
        if (userRepository.existsByEmail(registerDto.getEmail())) {
            throw new BadRequestException("Error: El correo electrónico ya está registrado");
        }

        // Default to CUSTOMER if no role specified or unrecognized
        RoleName roleName = RoleName.ROLE_CUSTOMER;
        if (registerDto.getRole() != null) {
            try {
                roleName = RoleName.valueOf(registerDto.getRole());
            } catch (IllegalArgumentException e) {
                // Keep default
            }
        }

        Role userRole = roleRepository.findByName(roleName)
                .orElseThrow(() -> new ResourceNotFoundException("Error: El Rol no fue encontrado en la base de datos"));

        User user = User.builder()
                .name(registerDto.getName())
                .email(registerDto.getEmail())
                .passwordHash(passwordEncoder.encode(registerDto.getPassword()))
                .role(userRole)
                .phone(registerDto.getPhone())
                .address(registerDto.getAddress())
                .build();

        return userRepository.save(user);
    }

    @Transactional
    public JwtResponseDto authenticateUser(UserLoginDto loginDto) {
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(loginDto.getEmail(), loginDto.getPassword()));

        SecurityContextHolder.getContext().setAuthentication(authentication);
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();

        User user = userRepository.findById(userDetails.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Usuario no encontrado"));

        String jwt = jwtUtils.generateJwtToken(user);

        // Delete any existing token for this user
        refreshTokenRepository.deleteByUser(user);
        refreshTokenRepository.flush();

        // Generate new refresh token
        RefreshToken refreshToken = generateRefreshToken(user);

        return JwtResponseDto.builder()
                .token(jwt)
                .refreshToken(refreshToken.getToken())
                .id(user.getId())
                .name(user.getName())
                .email(user.getEmail())
                .role(user.getRole().getName().name())
                .build();
    }

    @Transactional
    public TokenRefreshResponseDto refreshSession(TokenRefreshRequestDto refreshDto) {
        String requestRefreshToken = refreshDto.getRefreshToken();

        RefreshToken token = refreshTokenRepository.findByToken(requestRefreshToken)
                .orElseThrow(() -> new BadRequestException("Token de refresco no válido"));

        // Verify expiration
        if (token.getExpiryDate().isBefore(Instant.now())) {
            refreshTokenRepository.delete(token);
            throw new BadRequestException("El token de refresco ha expirado. Por favor, inicie sesión nuevamente");
        }

        User user = token.getUser();
        String newJwt = jwtUtils.generateJwtToken(user);

        return TokenRefreshResponseDto.builder()
                .token(newJwt)
                .refreshToken(token.getToken())
                .build();
    }

    @Transactional
    public void logoutUser(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Usuario no encontrado"));
        refreshTokenRepository.deleteByUser(user);
    }

    public void initiateForgotPassword(PasswordResetRequestDto requestDto) {
        User user = userRepository.findActiveByEmail(requestDto.getEmail())
                .orElseThrow(() -> new ResourceNotFoundException("No se encontró ningún usuario activo registrado con este correo"));

        String token = UUID.randomUUID().toString();
        resetTokens.put(token, new ResetTokenData(user.getEmail(), LocalDateTime.now().plusMinutes(15)));

        // Send recover email via SMTP (or fallback local console logging gracefully)
        mailService.sendResetPasswordEmail(user.getEmail(), token);
    }

    @Transactional
    public void resetPassword(PasswordResetConfirmDto confirmDto) {
        String token = confirmDto.getToken();
        ResetTokenData data = resetTokens.get(token);
        
        if (data == null) {
            throw new BadRequestException("Token de recuperación no válido");
        }

        // Validate expiration
        if (data.expiryTime.isBefore(LocalDateTime.now())) {
            resetTokens.remove(token);
            throw new BadRequestException("El token de recuperación ha expirado. Por favor, solicita uno nuevo.");
        }

        String email = data.email;
        User user = userRepository.findActiveByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Usuario no encontrado"));

        user.setPasswordHash(passwordEncoder.encode(confirmDto.getNewPassword()));
        userRepository.save(user);

        // Remove token after use
        resetTokens.remove(token);
        logger.info("Contraseña actualizada exitosamente para: " + email);
    }

    private RefreshToken generateRefreshToken(User user) {
        RefreshToken refreshToken = RefreshToken.builder()
                .user(user)
                .expiryDate(Instant.now().plusMillis(refreshTokenDurationMs))
                .token(UUID.randomUUID().toString())
                .build();

        return refreshTokenRepository.save(refreshToken);
    }
}
