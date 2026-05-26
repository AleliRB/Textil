package com.example.demo.dto;

import com.example.demo.entity.Product;
import lombok.*;
import java.util.ArrayList;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AIChatResponseDto {
    private String response;
    @Builder.Default
    private List<Product> recommendedProducts = new ArrayList<>();
}
