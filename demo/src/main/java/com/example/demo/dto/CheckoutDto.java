package com.example.demo.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class CheckoutDto {

    @NotBlank(message = "La dirección de envío es obligatoria")
    private String shippingAddress;

    @NotBlank(message = "El método de pago es obligatorio")
    private String paymentMethod; // e.g. "TARJETA_CREDITO", "PAYPAL"
 
    private String couponCode; // Opcional
}
