package com.example.demo.dto;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TokenRefreshResponseDto {
    private String token;
    @Builder.Default
    private String type = "Bearer";
    private String refreshToken;
}
