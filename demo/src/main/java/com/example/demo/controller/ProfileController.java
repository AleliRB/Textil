package com.example.demo.controller;
 
import com.example.demo.config.UserDetailsImpl;
import com.example.demo.entity.Address;
import com.example.demo.entity.User;
import com.example.demo.exception.BadRequestException;
import com.example.demo.exception.ResourceNotFoundException;
import com.example.demo.repository.AddressRepository;
import com.example.demo.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.transaction.annotation.Transactional;
 
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
 
@RestController
@RequestMapping("/api/profile")
public class ProfileController {
 
    @Autowired
    private UserRepository userRepository;
 
    @Autowired
    private AddressRepository addressRepository;
 
    @Autowired
    private PasswordEncoder passwordEncoder;
 
    private Long getLoggedInUserId() {
        UserDetailsImpl userDetails = (UserDetailsImpl) SecurityContextHolder.getContext()
                .getAuthentication().getPrincipal();
        return userDetails.getId();
    }
 
    @GetMapping
    public ResponseEntity<User> getProfile() {
        User user = userRepository.findById(getLoggedInUserId())
                .orElseThrow(() -> new ResourceNotFoundException("Usuario no encontrado"));
        return ResponseEntity.ok(user);
    }
 
    @PutMapping
    public ResponseEntity<User> updateProfile(@RequestBody Map<String, String> body) {
        User user = userRepository.findById(getLoggedInUserId())
                .orElseThrow(() -> new ResourceNotFoundException("Usuario no encontrado"));
 
        if (body.containsKey("name")) user.setName(body.get("name"));
        if (body.containsKey("lastName")) user.setLastName(body.get("lastName"));
        if (body.containsKey("email")) user.setEmail(body.get("email"));
        if (body.containsKey("phone")) user.setPhone(body.get("phone"));
        if (body.containsKey("address")) user.setAddress(body.get("address"));
        if (body.containsKey("city")) user.setCity(body.get("city"));
        if (body.containsKey("country")) user.setCountry(body.get("country"));
        if (body.containsKey("postalCode")) user.setPostalCode(body.get("postalCode"));
 
        return ResponseEntity.ok(userRepository.save(user));
    }
 
    @DeleteMapping
    public ResponseEntity<?> deleteProfile() {
        User user = userRepository.findById(getLoggedInUserId())
                .orElseThrow(() -> new ResourceNotFoundException("Usuario no encontrado"));
        user.setDeletedAt(LocalDateTime.now());
        userRepository.save(user);
 
        Map<String, String> response = new HashMap<>();
        response.put("message", "Cuenta eliminada exitosamente");
        return ResponseEntity.ok(response);
    }
 
    @PostMapping("/change-password")
    public ResponseEntity<?> changePassword(@RequestBody Map<String, String> body) {
        String currentPassword = body.get("currentPassword");
        String newPassword = body.get("newPassword");
 
        if (currentPassword == null || newPassword == null || currentPassword.isBlank() || newPassword.isBlank()) {
            throw new BadRequestException("Los datos de contraseña no pueden estar vacíos");
        }
 
        User user = userRepository.findById(getLoggedInUserId())
                .orElseThrow(() -> new ResourceNotFoundException("Usuario no encontrado"));
 
        if (!passwordEncoder.matches(currentPassword, user.getPasswordHash())) {
            throw new BadRequestException("La contraseña actual es incorrecta");
        }
 
        user.setPasswordHash(passwordEncoder.encode(newPassword));
        userRepository.save(user);
 
        Map<String, String> response = new HashMap<>();
        response.put("message", "Contraseña cambiada exitosamente");
        return ResponseEntity.ok(response);
    }
 
    @PostMapping("/toggle-2fa")
    public ResponseEntity<?> toggle2FA() {
        User user = userRepository.findById(getLoggedInUserId())
                .orElseThrow(() -> new ResourceNotFoundException("Usuario no encontrado"));
 
        user.setTwoFactorEnabled(!user.isTwoFactorEnabled());
        if (user.isTwoFactorEnabled() && (user.getTwoFactorSecret() == null || user.getTwoFactorSecret().isBlank())) {
            user.setTwoFactorSecret("SECRET_" + java.util.UUID.randomUUID().toString().substring(0, 10).toUpperCase());
        }
        userRepository.save(user);
 
        Map<String, Object> response = new HashMap<>();
        response.put("twoFactorEnabled", user.isTwoFactorEnabled());
        response.put("message", user.isTwoFactorEnabled() ? "Autenticación 2FA activada" : "Autenticación 2FA desactivada");
        return ResponseEntity.ok(response);
    }
 
    @GetMapping("/addresses")
    public ResponseEntity<List<Address>> getAddresses() {
        return ResponseEntity.ok(addressRepository.findByUserId(getLoggedInUserId()));
    }
 
    @PostMapping("/addresses")
    @Transactional
    public ResponseEntity<Address> addAddress(@RequestBody Address addressDetails) {
        User user = userRepository.findById(getLoggedInUserId())
                .orElseThrow(() -> new ResourceNotFoundException("Usuario no encontrado"));
 
        Address address = Address.builder()
                .user(user)
                .receiverName(addressDetails.getReceiverName())
                .phone(addressDetails.getPhone())
                .country(addressDetails.getCountry())
                .region(addressDetails.getRegion())
                .province(addressDetails.getProvince())
                .district(addressDetails.getDistrict())
                .exactAddress(addressDetails.getExactAddress())
                .reference(addressDetails.getReference())
                .postalCode(addressDetails.getPostalCode())
                .addressType(addressDetails.getAddressType() != null ? addressDetails.getAddressType() : "CASA")
                .isDefault(addressDetails.isDefault())
                .build();
 
        if (address.isDefault()) {
            List<Address> defaults = addressRepository.findByUserIdAndIsDefaultTrue(getLoggedInUserId());
            for (Address d : defaults) {
                d.setDefault(false);
                addressRepository.save(d);
            }
        }
 
        Address saved = addressRepository.save(address);
        return ResponseEntity.ok(saved);
    }
 
    @PutMapping("/addresses/{id}")
    @Transactional
    public ResponseEntity<Address> updateAddress(@PathVariable Long id, @RequestBody Address details) {
        Address address = addressRepository.findByIdAndUserId(id, getLoggedInUserId())
                .orElseThrow(() -> new ResourceNotFoundException("Dirección no encontrada"));
 
        address.setReceiverName(details.getReceiverName());
        address.setPhone(details.getPhone());
        address.setCountry(details.getCountry());
        address.setRegion(details.getRegion());
        address.setProvince(details.getProvince());
        address.setDistrict(details.getDistrict());
        address.setExactAddress(details.getExactAddress());
        address.setReference(details.getReference());
        address.setPostalCode(details.getPostalCode());
        address.setAddressType(details.getAddressType() != null ? details.getAddressType() : "CASA");
 
        if (details.isDefault() && !address.isDefault()) {
            List<Address> defaults = addressRepository.findByUserIdAndIsDefaultTrue(getLoggedInUserId());
            for (Address d : defaults) {
                d.setDefault(false);
                addressRepository.save(d);
            }
            address.setDefault(true);
        } else {
            address.setDefault(details.isDefault());
        }
 
        return ResponseEntity.ok(addressRepository.save(address));
    }
 
    @DeleteMapping("/addresses/{id}")
    public ResponseEntity<?> deleteAddress(@PathVariable Long id) {
        Address address = addressRepository.findByIdAndUserId(id, getLoggedInUserId())
                .orElseThrow(() -> new ResourceNotFoundException("Dirección no encontrada"));
 
        addressRepository.delete(address);
        Map<String, String> response = new HashMap<>();
        response.put("message", "Dirección eliminada con éxito");
        return ResponseEntity.ok(response);
    }
 
    @PutMapping("/addresses/{id}/default")
    @Transactional
    public ResponseEntity<Address> setDefaultAddress(@PathVariable Long id) {
        Address address = addressRepository.findByIdAndUserId(id, getLoggedInUserId())
                .orElseThrow(() -> new ResourceNotFoundException("Dirección no encontrada"));
 
        List<Address> defaults = addressRepository.findByUserIdAndIsDefaultTrue(getLoggedInUserId());
        for (Address d : defaults) {
            d.setDefault(false);
            addressRepository.save(d);
        }
 
        address.setDefault(true);
        return ResponseEntity.ok(addressRepository.save(address));
    }
}
