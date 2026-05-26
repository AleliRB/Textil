package com.example.demo.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "ai_preferences")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AIPreference {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", referencedColumnName = "id", nullable = false)
    private User user;

    @Column(name = "preferred_styles", columnDefinition = "TEXT")
    private String preferredStyles; // e.g., "minimalista, elegante"

    @Column(name = "body_type")
    private String bodyType; // e.g., "atlético", "delgado", "promedio"

    @Column(name = "favorite_colors")
    private String favoriteColors; // e.g., "negro, azul marino, gris"

    @Column(columnDefinition = "TEXT")
    private String notes; // Custom style notes, e.g., "Prefiere prendas sueltas"

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @PrePersist
    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
