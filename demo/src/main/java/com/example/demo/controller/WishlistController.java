package com.example.demo.controller;

import com.example.demo.config.UserDetailsImpl;
import com.example.demo.entity.Wishlist;
import com.example.demo.service.WishlistService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/wishlist")
public class WishlistController {

    @Autowired
    private WishlistService wishlistService;

    private Long getLoggedInUserId() {
        UserDetailsImpl userDetails = (UserDetailsImpl) SecurityContextHolder.getContext()
                .getAuthentication().getPrincipal();
        return userDetails.getId();
    }

    @GetMapping
    public ResponseEntity<List<Wishlist>> getWishlist() {
        return ResponseEntity.ok(wishlistService.getWishlistForUser(getLoggedInUserId()));
    }

    @PostMapping("/{productId}")
    public ResponseEntity<Wishlist> addToWishlist(@PathVariable Long productId) {
        return ResponseEntity.ok(wishlistService.addToWishlist(getLoggedInUserId(), productId));
    }

    @DeleteMapping("/{productId}")
    public ResponseEntity<?> removeFromWishlist(@PathVariable Long productId) {
        wishlistService.removeFromWishlist(getLoggedInUserId(), productId);
        Map<String, String> response = new HashMap<>();
        response.put("message", "Producto eliminado de la wishlist");
        return ResponseEntity.ok(response);
    }

    @GetMapping("/{productId}/check")
    public ResponseEntity<Map<String, Boolean>> checkWishlistStatus(@PathVariable Long productId) {
        boolean exists = wishlistService.isProductInWishlist(getLoggedInUserId(), productId);
        Map<String, Boolean> response = new HashMap<>();
        response.put("inWishlist", exists);
        return ResponseEntity.ok(response);
    }
}
