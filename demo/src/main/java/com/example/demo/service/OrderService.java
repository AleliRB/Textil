package com.example.demo.service;

import com.example.demo.dto.CheckoutDto;
import com.example.demo.entity.*;
import com.example.demo.exception.BadRequestException;
import com.example.demo.exception.ResourceNotFoundException;
import com.example.demo.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Service
public class OrderService {

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private CartService cartService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PaymentRepository paymentRepository;

    @Transactional
    public Order checkout(Long userId, CheckoutDto checkoutDto) {
        Cart cart = cartService.getCartForUser(userId);
        if (cart.getCartItems().isEmpty()) {
            throw new BadRequestException("El carrito está vacío. No se puede realizar el pedido.");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Usuario no encontrado"));

        BigDecimal totalAmount = BigDecimal.ZERO;
        List<OrderItem> orderItems = new ArrayList<>();

        // 1. Validate Stock and Calculate Total
        for (CartItem cartItem : cart.getCartItems()) {
            Product product = cartItem.getProduct();
            if (product.isDeleted() || product.getStock() < cartItem.getQuantity()) {
                throw new BadRequestException("El producto '" + product.getName() + "' no tiene suficiente stock en este momento");
            }

            // Deduct stock in MySQL
            product.setStock(product.getStock() - cartItem.getQuantity());
            productRepository.save(product);

            // Create Order Item
            OrderItem orderItem = OrderItem.builder()
                    .product(product)
                    .quantity(cartItem.getQuantity())
                    .price(product.getPrice())
                    .build();

            orderItems.add(orderItem);

            // Add to total
            BigDecimal itemTotal = product.getPrice().multiply(BigDecimal.valueOf(cartItem.getQuantity()));
            totalAmount = totalAmount.add(itemTotal);
        }

        // 2. Generate Unique Order Number
        String dateStr = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMdd"));
        String uniqueId = UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        String orderNumber = "TX-" + dateStr + "-" + uniqueId;

        // 3. Save Order
        Order order = Order.builder()
                .user(user)
                .orderNumber(orderNumber)
                .totalAmount(totalAmount)
                .status(OrderStatus.PENDING)
                .shippingAddress(checkoutDto.getShippingAddress())
                .build();

        // Establish bi-directional association
        for (OrderItem item : orderItems) {
            item.setOrder(order);
        }
        order.setOrderItems(orderItems);

        Order savedOrder = orderRepository.save(order);

        // 4. Simulate Payment
        PaymentStatus paymentStatus = PaymentStatus.COMPLETED; // Automated success simulation
        String transactionId = "TRX-" + UUID.randomUUID().toString().substring(0, 12).toUpperCase();

        Payment payment = Payment.builder()
                .order(savedOrder)
                .paymentMethod(checkoutDto.getPaymentMethod())
                .amount(totalAmount)
                .transactionId(transactionId)
                .status(paymentStatus)
                .build();

        paymentRepository.save(payment);

        // 5. Update Order Status to PAID on successful payment
        if (paymentStatus == PaymentStatus.COMPLETED) {
            savedOrder.setStatus(OrderStatus.PAID);
            orderRepository.save(savedOrder);
        }

        // 6. Clear shopping cart
        cartService.clearCart(userId);

        return savedOrder;
    }

    @Transactional(readOnly = true)
    public List<Order> getOrderHistory(Long userId) {
        return orderRepository.findByUserIdOrderByCreatedAtDesc(userId);
    }

    @Transactional(readOnly = true)
    public Order getOrderById(Long orderId, Long userId, boolean isAdmin) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Pedido no encontrado"));

        // Enforce ownership security
        if (!isAdmin && !order.getUser().getId().equals(userId)) {
            throw new BadRequestException("Acceso no autorizado a este pedido");
        }

        return order;
    }

    @Transactional(readOnly = true)
    public List<Order> getAllOrders() {
        return orderRepository.findAll();
    }

    @Transactional
    public Order updateOrderStatus(Long orderId, OrderStatus status, String trackingNumber) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Pedido no encontrado"));

        order.setStatus(status);
        if (trackingNumber != null && !trackingNumber.isBlank()) {
            order.setTrackingNumber(trackingNumber);
        }

        return orderRepository.save(order);
    }

    @Transactional(readOnly = true)
    public Order trackOrderPublic(String orderNumber) {
        return orderRepository.findByOrderNumber(orderNumber)
                .orElseThrow(() -> new ResourceNotFoundException("Pedido no encontrado con el codigo: " + orderNumber));
    }
}
