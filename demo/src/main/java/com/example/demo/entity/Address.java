package com.example.demo.entity;
 
import jakarta.persistence.*;
import lombok.*;
 
@Entity
@Table(name = "addresses")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Address {
 
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
 
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;
 
    @Column(name = "receiver_name", nullable = false)
    private String receiverName;
 
    @Column(nullable = false)
    private String phone;
 
    @Column(nullable = false)
    private String country;
 
    @Column(nullable = false)
    private String region;
 
    @Column(nullable = false)
    private String province;
 
    @Column(nullable = false)
    private String district;
 
    @Column(name = "exact_address", nullable = false, columnDefinition = "TEXT")
    private String exactAddress;
 
    private String reference;
 
    @Column(name = "postal_code")
    private String postalCode;
 
    @Builder.Default
    @Column(name = "address_type", nullable = false)
    private String addressType = "CASA"; // CASA, DEPARTAMENTO, OFICINA
 
    @Builder.Default
    @Column(name = "is_default", nullable = false)
    private boolean isDefault = false;
}
