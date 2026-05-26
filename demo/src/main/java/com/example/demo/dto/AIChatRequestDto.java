package com.example.demo.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class AIChatRequestDto {

    @NotBlank(message = "El mensaje no puede estar vacío")
    private String message;
}
