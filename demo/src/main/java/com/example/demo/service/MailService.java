package com.example.demo.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class MailService {
    private static final Logger logger = LoggerFactory.getLogger(MailService.class);

    @Autowired(required = false)
    private JavaMailSender mailSender;

    @Value("${spring.mail.username:}")
    private String fromEmail;

    public void sendResetPasswordEmail(String toEmail, String token) {
        String resetUrl = "http://localhost:4200/login?mode=reset&token=" + token;
        String subject = "Recuperación de Contraseña - TEXTILBACK";
        String body = "Hola,\n\n"
                + "Hemos recibido una solicitud para restablecer la contraseña de tu cuenta en TEXTILBACK.\n"
                + "Utiliza el siguiente token seguro para cambiar tu contraseña:\n\n"
                + "Token: " + token + "\n\n"
                + "O haz clic en el siguiente enlace para restablecerla directamente:\n"
                + resetUrl + "\n\n"
                + "Este token es válido por 15 minutos.\n\n"
                + "Si no solicitaste este cambio, por favor ignora este correo.\n\n"
                + "Saludos,\n"
                + "El equipo de TEXTILBACK";

        try {
            if (mailSender != null && fromEmail != null && !fromEmail.isBlank()) {
                SimpleMailMessage message = new SimpleMailMessage();
                message.setFrom(fromEmail);
                message.setTo(toEmail);
                message.setSubject(subject);
                message.setText(body);
                mailSender.send(message);
                logger.info("Correo de recuperación enviado exitosamente a: " + toEmail);
            } else {
                logger.warn("El servicio de correo SMTP no está configurado. Token impreso en consola de desarrollo.");
                logFallback(toEmail, token, resetUrl);
            }
        } catch (Exception e) {
            logger.error("Error al enviar correo por SMTP: " + e.getMessage() + ". Mostrando token en consola como alternativa segura.");
            logFallback(toEmail, token, resetUrl);
        }
    }

    private void logFallback(String toEmail, String token, String resetUrl) {
        logger.info("\n\n==================================================");
        logger.info("INICIO DE RECUPERACIÓN DE CONTRASEÑA (FALLBACK LOCAL)");
        logger.info("Usuario: " + toEmail);
        logger.info("Token de Recuperación: " + token);
        logger.info("Angular URL: " + resetUrl);
        logger.info("==================================================\n");
    }
}
