package com.example.demo.controller;
 
import com.example.demo.config.UserDetailsImpl;
import com.example.demo.entity.Notification;
import com.example.demo.exception.ResourceNotFoundException;
import com.example.demo.repository.NotificationRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import org.springframework.transaction.annotation.Transactional;
 
import java.util.HashMap;
import java.util.List;
import java.util.Map;
 
@RestController
@RequestMapping("/api/notifications")
public class NotificationController {
 
    @Autowired
    private NotificationRepository notificationRepository;
 
    private Long getLoggedInUserId() {
        UserDetailsImpl userDetails = (UserDetailsImpl) SecurityContextHolder.getContext()
                .getAuthentication().getPrincipal();
        return userDetails.getId();
    }
 
    @GetMapping
    public ResponseEntity<List<Notification>> getNotifications() {
        return ResponseEntity.ok(notificationRepository.findByUserIdOrderByCreatedAtDesc(getLoggedInUserId()));
    }
 
    @GetMapping("/unread-count")
    public ResponseEntity<Map<String, Long>> getUnreadCount() {
        long count = notificationRepository.countByUserIdAndReadFalse(getLoggedInUserId());
        return ResponseEntity.ok(Map.of("unreadCount", count));
    }
 
    @PostMapping("/{id}/read")
    public ResponseEntity<Notification> markAsRead(@PathVariable Long id) {
        Notification notification = notificationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Notificación no encontrada"));
 
        if (!notification.getUser().getId().equals(getLoggedInUserId())) {
            throw new ResourceNotFoundException("Notificación no encontrada");
        }
 
        notification.setRead(true);
        return ResponseEntity.ok(notificationRepository.save(notification));
    }
 
    @PostMapping("/read-all")
    @Transactional
    public ResponseEntity<?> markAllAsRead() {
        List<Notification> unread = notificationRepository.findByUserIdAndReadFalseOrderByCreatedAtDesc(getLoggedInUserId());
        for (Notification n : unread) {
            n.setRead(true);
            notificationRepository.save(n);
        }
 
        Map<String, String> response = new HashMap<>();
        response.put("message", "Todas las notificaciones marcadas como leídas");
        return ResponseEntity.ok(response);
    }
 
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteNotification(@PathVariable Long id) {
        Notification notification = notificationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Notificación no encontrada"));
 
        if (!notification.getUser().getId().equals(getLoggedInUserId())) {
            throw new ResourceNotFoundException("Notificación no encontrada");
        }
 
        notificationRepository.delete(notification);
        Map<String, String> response = new HashMap<>();
        response.put("message", "Notificación eliminada con éxito");
        return ResponseEntity.ok(response);
    }
}
