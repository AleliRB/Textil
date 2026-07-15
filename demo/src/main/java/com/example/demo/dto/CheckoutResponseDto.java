package com.example.demo.dto;
 
import com.example.demo.entity.Order;
import lombok.*;
import java.util.List;
 
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CheckoutResponseDto {
    private Order order;
    private List<String> notifications;
}
