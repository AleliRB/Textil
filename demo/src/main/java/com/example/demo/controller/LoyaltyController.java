package com.example.demo.controller;
 
import com.example.demo.config.UserDetailsImpl;
import com.example.demo.entity.PointsHistory;
import com.example.demo.entity.UserReward;
import com.example.demo.service.LoyaltyService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;
 
@RestController
@RequestMapping("/api/loyalty")
public class LoyaltyController {
 
    @Autowired
    private LoyaltyService loyaltyService;
 
    private Long getLoggedInUserId() {
        UserDetailsImpl userDetails = (UserDetailsImpl) SecurityContextHolder.getContext()
                .getAuthentication().getPrincipal();
        return userDetails.getId();
    }
 
    @GetMapping("/status")
    public ResponseEntity<Map<String, Object>> getLoyaltyStatus() {
        return ResponseEntity.ok(loyaltyService.getLoyaltyStatus(getLoggedInUserId()));
    }
 
    @GetMapping("/history")
    public ResponseEntity<List<PointsHistory>> getPointsHistory() {
        return ResponseEntity.ok(loyaltyService.getPointsHistory(getLoggedInUserId()));
    }
 
    @GetMapping("/validate-coupon")
    public ResponseEntity<?> validateCoupon(@RequestParam String code) {
        try {
            UserReward reward = loyaltyService.validateCoupon(getLoggedInUserId(), code.trim());
            return ResponseEntity.ok(Map.of(
                    "code", reward.getCode(),
                    "discountPercentage", reward.getDiscountPercentage(),
                    "description", reward.getDescription()
            ));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }
 
    @GetMapping("/coupons")
    public ResponseEntity<List<UserReward>> getAllCoupons() {
        return ResponseEntity.ok(loyaltyService.getAllUserCoupons(getLoggedInUserId()));
    }
}
