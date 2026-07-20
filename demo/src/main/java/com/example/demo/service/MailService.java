package com.example.demo.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

@Service
public class MailService {
    private static final Logger logger = LoggerFactory.getLogger(MailService.class);

    public void sendResetPasswordEmail(String toEmail, String token) {
        String resetUrl = "http://localhost:4200/login?mode=reset&token=" + token;

        logger.info("\n\n==================================================");
        logger.info("INICIO DE RECUPERACIÓN DE CONTRASEÑA (FALLBACK LOCAL)");
        logger.info("Usuario: " + toEmail);
        logger.info("Token de Recuperación: " + token);
        logger.info("Angular URL: " + resetUrl);
        logger.info("==================================================\n");
    }
}

