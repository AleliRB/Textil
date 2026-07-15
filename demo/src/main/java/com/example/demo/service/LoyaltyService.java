package com.example.demo.service;
 
import com.example.demo.entity.*;
import com.example.demo.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.*;
 
@Service
public class LoyaltyService {
 
    @Autowired
    private UserRepository userRepository;
 
    @Autowired
    private UserBadgeRepository userBadgeRepository;
 
    @Autowired
    private PointsHistoryRepository pointsHistoryRepository;
 
    @Autowired
    private UserRewardRepository userRewardRepository;
 
    @Autowired
    private OrderRepository orderRepository;
 
    @Autowired
    private NotificationRepository notificationRepository;
 
    @Transactional
    public void addPoints(User user, int amount, String description) {
        if (amount == 0) return;
        user.setPoints(user.getPoints() + amount);
        userRepository.save(user);
 
        PointsHistory history = PointsHistory.builder()
                .user(user)
                .points(amount)
                .description(description)
                .createdAt(LocalDateTime.now())
                .build();
        pointsHistoryRepository.save(history);
 
        // Add Notification
        Notification notification = Notification.builder()
                .user(user)
                .title(amount > 0 ? "Puntos Acumulados" : "Puntos Utilizados")
                .message(description + " (" + (amount > 0 ? "+" : "") + amount + " puntos)")
                .type("REWARD")
                .build();
        notificationRepository.save(notification);
    }
 
    @Transactional
    public void checkAndUpgradeLevel(User user, List<String> notifications) {
        int points = user.getPoints();
        String currentLevel = user.getLevel();
        String targetLevel = "Bronce";
 
        if (points >= 1000) {
            targetLevel = "Platino";
        } else if (points >= 500) {
            targetLevel = "Oro";
        } else if (points >= 100) {
            targetLevel = "Plata";
        }
 
        if (!currentLevel.equalsIgnoreCase(targetLevel)) {
            user.setLevel(targetLevel);
            userRepository.save(user);
 
            // Grant level badge
            String badgeName = "Rango " + targetLevel;
            String badgeDesc = "Alcanzaste la categoría VIP " + targetLevel + " en TextilValle.";
            String badgeIcon = "award";
 
            if (!userBadgeRepository.existsByUserIdAndName(user.getId(), badgeName)) {
                UserBadge badge = UserBadge.builder()
                        .user(user)
                        .name(badgeName)
                        .description(badgeDesc)
                        .icon(badgeIcon)
                        .earnedAt(LocalDateTime.now())
                        .build();
                userBadgeRepository.save(badge);
            }
 
            notifications.add("¡Felicitaciones! Has ascendido a nivel " + targetLevel + ".");
 
            // Guardar notificación de ascenso
            notificationRepository.save(Notification.builder()
                    .user(user)
                    .title("Ascenso de Nivel VIP")
                    .message("¡Felicidades! Has ascendido al rango VIP " + targetLevel + ".")
                    .type("REWARD")
                    .build());
 
            // Recompensas automáticas por subir de nivel (cupones únicos)
            BigDecimal discount = BigDecimal.ZERO;
            if (targetLevel.equals("Plata")) {
                discount = new BigDecimal("10.00"); // 10%
            } else if (targetLevel.equals("Oro")) {
                discount = new BigDecimal("15.00"); // 15%
            } else if (targetLevel.equals("Platino")) {
                discount = new BigDecimal("20.00"); // 20%
            }
 
            if (discount.compareTo(BigDecimal.ZERO) > 0) {
                String code = "LVL-" + targetLevel.toUpperCase() + "-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase();
                UserReward reward = UserReward.builder()
                        .user(user)
                        .code(code)
                        .discountPercentage(discount)
                        .description("Bono de nivel " + targetLevel + ": " + discount + "% de descuento en tu próxima compra")
                        .used(false)
                        .createdAt(LocalDateTime.now())
                        .expiryDate(LocalDateTime.now().plusDays(45))
                        .build();
                userRewardRepository.save(reward);
                notifications.add("Has ganado un cupón del " + discount.intValue() + "% por alcanzar el nivel " + targetLevel + ": " + code);
 
                // Guardar notificación del cupón obtenido
                notificationRepository.save(Notification.builder()
                        .user(user)
                        .title("Nuevo Cupón Recibido")
                        .message("Bono de nivel " + targetLevel + ": Cupón del " + discount.intValue() + "% de desc. Código: " + code)
                        .type("COUPON")
                        .build());
            }
        }
    }
 
    @Transactional
    public void checkPurchaseBadgesAndRewards(User user, Order order, List<String> notifications) {
        List<Order> orders = orderRepository.findByUserIdOrderByCreatedAtDesc(user.getId());
        int orderCount = orders.size();
 
        // 1. Logro Primera Compra
        if (orderCount == 1) {
            String badgeName = "Primera Compra";
            if (!userBadgeRepository.existsByUserIdAndName(user.getId(), badgeName)) {
                UserBadge badge = UserBadge.builder()
                        .user(user)
                        .name(badgeName)
                        .description("Felicidades por realizar tu primer pedido premium en TextilValle.")
                        .icon("shopping-bag")
                        .earnedAt(LocalDateTime.now())
                        .build();
                userBadgeRepository.save(badge);
                notifications.add("¡Logro desbloqueado: 'Primera Compra'!");
 
                notificationRepository.save(Notification.builder()
                        .user(user)
                        .title("Insignia Obtenida")
                        .message("Has ganado la insignia 'Primera Compra' por realizar tu primer pedido.")
                        .type("REWARD")
                        .build());
            }
        }
 
        // 2. Logro Comprador Frecuente (Cada 3 compras)
        if (orderCount > 0 && orderCount % 3 == 0) {
            String badgeName = "Comprador Frecuente";
            if (!userBadgeRepository.existsByUserIdAndName(user.getId(), badgeName)) {
                UserBadge badge = UserBadge.builder()
                        .user(user)
                        .name(badgeName)
                        .description("Has completado " + orderCount + " compras en TextilValle.")
                        .icon("fire")
                        .earnedAt(LocalDateTime.now())
                        .build();
                userBadgeRepository.save(badge);
                notifications.add("¡Logro desbloqueado: 'Comprador Frecuente'!");
 
                notificationRepository.save(Notification.builder()
                        .user(user)
                        .title("Insignia Obtenida")
                        .message("Has ganado la insignia 'Comprador Frecuente' por tus " + orderCount + " compras.")
                        .type("REWARD")
                        .build());
            }
            // Bono por compras frecuentes (+50 puntos)
            addPoints(user, 50, "Bono por compras frecuentes (" + orderCount + " compras completadas)");
            notifications.add("Bono de 50 puntos acumulado por compras frecuentes.");
        }
 
        // 3. Logro Inversionista de Moda (Monto acumulado >= 500)
        BigDecimal totalSpent = orders.stream()
                .map(Order::getTotalAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        if (totalSpent.compareTo(new BigDecimal("500.00")) >= 0) {
            String badgeName = "Inversionista de Moda";
            if (!userBadgeRepository.existsByUserIdAndName(user.getId(), badgeName)) {
                UserBadge badge = UserBadge.builder()
                        .user(user)
                        .name(badgeName)
                        .description("Has acumulado más de $500.00 en compras premium.")
                        .icon("sparkles")
                        .earnedAt(LocalDateTime.now())
                        .build();
                userBadgeRepository.save(badge);
                notifications.add("¡Logro desbloqueado: 'Inversionista de Moda'!");
 
                notificationRepository.save(Notification.builder()
                        .user(user)
                        .title("Insignia Obtenida")
                        .message("Has ganado la insignia 'Inversionista de Moda' por acumular más de $500.00 en compras.")
                        .type("REWARD")
                        .build());
            }
        }
 
        // 4. Promoción: compra >= US$88 -> obtiene un 10% de descuento en su próxima compra
        if (order.getTotalAmount().compareTo(new BigDecimal("88.00")) >= 0) {
            String code = "PROMO10-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase();
            UserReward reward = UserReward.builder()
                    .user(user)
                    .code(code)
                    .discountPercentage(new BigDecimal("10.00"))
                    .description("10% de descuento en tu próxima compra por pedido >= $88")
                    .used(false)
                    .createdAt(LocalDateTime.now())
                    .expiryDate(LocalDateTime.now().plusDays(30))
                    .build();
            userRewardRepository.save(reward);
            notifications.add("¡Fidelidad premiada! Ganaste 10% de descuento para tu siguiente compra: " + code);
 
            notificationRepository.save(Notification.builder()
                    .user(user)
                    .title("Cupón Desbloqueado")
                    .message("Ganaste 10% de descuento para tu próxima compra por tu pedido >= $88. Código: " + code)
                    .type("COUPON")
                    .build());
        }
    }
 
    @Transactional(readOnly = true)
    public Map<String, Object> getLoyaltyStatus(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("Usuario no encontrado"));
 
        Map<String, Object> status = new HashMap<>();
        status.put("points", user.getPoints());
        status.put("level", user.getLevel());
 
        // Calculate milestones
        int points = user.getPoints();
        int nextLevelPoints = 0;
        String nextLevelName = "";
        int minPointsCurrent = 0;
 
        if (points < 100) {
            nextLevelPoints = 100;
            nextLevelName = "Plata";
            minPointsCurrent = 0;
        } else if (points < 500) {
            nextLevelPoints = 500;
            nextLevelName = "Oro";
            minPointsCurrent = 100;
        } else if (points < 1000) {
            nextLevelPoints = 1000;
            nextLevelName = "Platino";
            minPointsCurrent = 500;
        } else {
            nextLevelPoints = 1000;
            nextLevelName = "Platino";
            minPointsCurrent = 1000;
        }
 
        status.put("nextLevelName", nextLevelName);
        status.put("nextLevelPoints", nextLevelPoints);
 
        int progressNeeded = nextLevelPoints - minPointsCurrent;
        int currentProgress = points - minPointsCurrent;
        if (currentProgress < 0) currentProgress = 0;
        double progressPercentage = 0.0;
        if (progressNeeded > 0) {
            progressPercentage = ((double) currentProgress / progressNeeded) * 100;
            if (progressPercentage > 100.0) progressPercentage = 100.0;
        } else {
            progressPercentage = 100.0;
        }
        status.put("progressPercentage", Math.round(progressPercentage));
        status.put("pointsToNextLevel", Math.max(0, nextLevelPoints - points));
 
        // Badges
        List<UserBadge> badges = userBadgeRepository.findByUserIdOrderByEarnedAtDesc(userId);
        status.put("badges", badges);
 
        // Active coupons
        List<UserReward> activeCoupons = userRewardRepository.findByUserIdAndUsedFalse(userId);
        status.put("activeCoupons", activeCoupons);
 
        return status;
    }
 
    @Transactional(readOnly = true)
    public List<PointsHistory> getPointsHistory(Long userId) {
        return pointsHistoryRepository.findByUserIdOrderByCreatedAtDesc(userId);
    }
 
    @Transactional(readOnly = true)
    public UserReward validateCoupon(Long userId, String code) {
        UserReward reward = userRewardRepository.findByCodeAndUserId(code, userId)
                .orElseThrow(() -> new RuntimeException("Cupón inválido o no te pertenece"));
 
        if (reward.isUsed()) {
            throw new RuntimeException("El cupón ya ha sido utilizado");
        }
        if (reward.getExpiryDate() != null && reward.getExpiryDate().isBefore(LocalDateTime.now())) {
            throw new RuntimeException("El cupón ha expirado");
        }
 
        return reward;
    }
 
    @Transactional(readOnly = true)
    public List<UserReward> getAllUserCoupons(Long userId) {
        return userRewardRepository.findByUserIdOrderByCreatedAtDesc(userId);
    }
}
