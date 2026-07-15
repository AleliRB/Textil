package com.example.demo.controller;

import com.example.demo.config.UserDetailsImpl;
import com.example.demo.dto.CheckoutDto;
import com.example.demo.dto.CheckoutResponseDto;
import com.example.demo.entity.Order;
import com.example.demo.entity.OrderStatus;
import com.example.demo.service.OrderService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/orders")
public class OrderController {

    @Autowired
    private OrderService orderService;

    private Long getLoggedInUserId() {
        UserDetailsImpl userDetails = (UserDetailsImpl) SecurityContextHolder.getContext()
                .getAuthentication().getPrincipal();
        return userDetails.getId();
    }

    private boolean checkUserIsAdmin() {
        UserDetailsImpl userDetails = (UserDetailsImpl) SecurityContextHolder.getContext()
                .getAuthentication().getPrincipal();
        return userDetails.getAuthorities().stream()
                .anyMatch(auth -> auth.getAuthority().equals("ROLE_ADMIN"));
    }

    @PostMapping("/checkout")
    public ResponseEntity<CheckoutResponseDto> checkout(@Valid @RequestBody CheckoutDto checkoutDto) {
        return ResponseEntity.ok(orderService.checkout(getLoggedInUserId(), checkoutDto));
    }

    @GetMapping
    public ResponseEntity<List<Order>> getOrderHistory() {
        return ResponseEntity.ok(orderService.getOrderHistory(getLoggedInUserId()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<Order> getOrderById(@PathVariable Long id) {
        boolean isAdmin = checkUserIsAdmin();
        return ResponseEntity.ok(orderService.getOrderById(id, getLoggedInUserId(), isAdmin));
    }

    @GetMapping("/admin")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<Order>> getAllOrdersForAdmin() {
        return ResponseEntity.ok(orderService.getAllOrders());
    }

    @PutMapping("/admin/{id}/status")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Order> updateOrderStatus(
            @PathVariable Long id,
            @RequestParam OrderStatus status,
            @RequestParam(required = false) String trackingNumber) {
        return ResponseEntity.ok(orderService.updateOrderStatus(id, status, trackingNumber));
    }

    @GetMapping("/track/{orderNumber}")
    public ResponseEntity<Order> trackOrderByNumber(@PathVariable String orderNumber) {
        return ResponseEntity.ok(orderService.trackOrderPublic(orderNumber));
    }
}
