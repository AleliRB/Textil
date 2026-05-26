package com.example.demo.controller;

import com.example.demo.config.UserDetailsImpl;
import com.example.demo.dto.CartItemDto;
import com.example.demo.entity.Cart;
import com.example.demo.service.CartService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/cart")
public class CartController {

    @Autowired
    private CartService cartService;

    private Long getLoggedInUserId() {
        UserDetailsImpl userDetails = (UserDetailsImpl) SecurityContextHolder.getContext()
                .getAuthentication().getPrincipal();
        return userDetails.getId();
    }

    @GetMapping
    public ResponseEntity<Cart> getCart() {
        return ResponseEntity.ok(cartService.getCartForUser(getLoggedInUserId()));
    }

    @PostMapping("/items")
    public ResponseEntity<Cart> addItemToCart(@Valid @RequestBody CartItemDto itemDto) {
        return ResponseEntity.ok(cartService.addItemToCart(getLoggedInUserId(), itemDto.getProductId(), itemDto.getQuantity()));
    }

    @PutMapping("/items")
    public ResponseEntity<Cart> updateItemQuantity(@Valid @RequestBody CartItemDto itemDto) {
        return ResponseEntity.ok(cartService.updateItemQuantity(getLoggedInUserId(), itemDto.getProductId(), itemDto.getQuantity()));
    }

    @DeleteMapping("/items/{productId}")
    public ResponseEntity<Cart> removeItemFromCart(@PathVariable Long productId) {
        return ResponseEntity.ok(cartService.removeItemFromCart(getLoggedInUserId(), productId));
    }

    @DeleteMapping
    public ResponseEntity<?> clearCart() {
        cartService.clearCart(getLoggedInUserId());
        Map<String, String> response = new HashMap<>();
        response.put("message", "Carrito vaciado exitosamente");
        return ResponseEntity.ok(response);
    }
}
