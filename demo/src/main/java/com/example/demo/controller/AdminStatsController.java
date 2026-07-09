package com.example.demo.controller;

import com.example.demo.entity.*;
import com.example.demo.repository.OrderRepository;
import com.example.demo.repository.ProductRepository;
import com.example.demo.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.format.TextStyle;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/admin/stats")
@PreAuthorize("hasRole('ADMIN')")
public class AdminStatsController {

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private UserRepository userRepository;

    @GetMapping
    public ResponseEntity<Map<String, Object>> getAdminStats() {
        List<Order> orders = orderRepository.findAll();
        List<Product> allProducts = productRepository.findAll();
        List<User> users = userRepository.findAll();

        // 1. Filter out CANCELLED orders for financial metrics
        List<Order> validOrders = orders.stream()
                .filter(o -> o.getStatus() != OrderStatus.CANCELLED)
                .collect(Collectors.toList());

        // 2. Metrics
        BigDecimal totalSales = validOrders.stream()
                .map(Order::getTotalAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        LocalDateTime now = LocalDateTime.now();
        BigDecimal monthlyEarnings = validOrders.stream()
                .filter(o -> o.getCreatedAt().getMonth() == now.getMonth() && o.getCreatedAt().getYear() == now.getYear())
                .map(Order::getTotalAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        long ordersCount = orders.size();
        long customersCount = users.stream()
                .filter(u -> u.getRole() != null && u.getRole().getName().name().equals("ROLE_CUSTOMER"))
                .count();

        // 3. Products with low stock (stock <= 5)
        List<Product> lowStockProducts = allProducts.stream()
                .filter(p -> !p.isDeleted() && p.getStock() <= 5)
                .collect(Collectors.toList());

        // 4. Top selling products
        Map<Product, Integer> productSalesCount = new HashMap<>();
        for (Order o : validOrders) {
            for (OrderItem item : o.getOrderItems()) {
                Product p = item.getProduct();
                if (p != null) {
                    productSalesCount.put(p, productSalesCount.getOrDefault(p, 0) + item.getQuantity());
                }
            }
        }

        List<Map<String, Object>> topSellingList = productSalesCount.entrySet().stream()
                .sorted(Map.Entry.<Product, Integer>comparingByValue().reversed())
                .limit(5)
                .map(entry -> {
                    Map<String, Object> map = new HashMap<>();
                    map.put("id", entry.getKey().getId());
                    map.put("name", entry.getKey().getName());
                    map.put("price", entry.getKey().getPrice());
                    map.put("imageUrl", entry.getKey().getImageUrl());
                    map.put("sales", entry.getValue());
                    return map;
                })
                .collect(Collectors.toList());

        // 5. Recent orders
        List<Map<String, Object>> recentOrders = orders.stream()
                .sorted(Comparator.comparing(Order::getCreatedAt).reversed())
                .limit(6)
                .map(o -> {
                    Map<String, Object> map = new HashMap<>();
                    map.put("id", o.getId());
                    map.put("orderNumber", o.getOrderNumber());
                    map.put("customerName", o.getUser() != null ? o.getUser().getName() : "Cliente Invitado");
                    map.put("createdAt", o.getCreatedAt());
                    map.put("totalAmount", o.getTotalAmount());
                    map.put("status", o.getStatus());
                    return map;
                })
                .collect(Collectors.toList());

        // 6. Chart: Sales by Month (last 6 months)
        Map<String, BigDecimal> salesByMonthMap = new LinkedHashMap<>();
        for (int i = 5; i >= 0; i--) {
            LocalDateTime temp = now.minusMonths(i);
            String monthName = temp.getMonth().getDisplayName(TextStyle.SHORT, new Locale("es", "ES"));
            salesByMonthMap.put(monthName, BigDecimal.ZERO);
        }

        for (Order o : validOrders) {
            if (o.getCreatedAt().isAfter(now.minusMonths(6))) {
                String mName = o.getCreatedAt().getMonth().getDisplayName(TextStyle.SHORT, new Locale("es", "ES"));
                if (salesByMonthMap.containsKey(mName)) {
                    salesByMonthMap.put(mName, salesByMonthMap.get(mName).add(o.getTotalAmount()));
                }
            }
        }

        List<Map<String, Object>> salesByMonthData = new ArrayList<>();
        salesByMonthMap.forEach((month, sales) -> {
            Map<String, Object> item = new HashMap<>();
            item.put("label", month);
            item.put("value", sales);
            salesByMonthData.add(item);
        });

        // 7. Chart: Revenue Growth (Daily sales of the last 15 days)
        Map<String, BigDecimal> dailyEarningsMap = new LinkedHashMap<>();
        for (int i = 14; i >= 0; i--) {
            LocalDateTime temp = now.minusDays(i);
            String dayLabel = temp.getDayOfMonth() + " " + temp.getMonth().getDisplayName(TextStyle.SHORT, new Locale("es", "ES"));
            dailyEarningsMap.put(dayLabel, BigDecimal.ZERO);
        }

        for (Order o : validOrders) {
            if (o.getCreatedAt().isAfter(now.minusDays(15))) {
                String dLabel = o.getCreatedAt().getDayOfMonth() + " " + o.getCreatedAt().getMonth().getDisplayName(TextStyle.SHORT, new Locale("es", "ES"));
                if (dailyEarningsMap.containsKey(dLabel)) {
                    dailyEarningsMap.put(dLabel, dailyEarningsMap.get(dLabel).add(o.getTotalAmount()));
                }
            }
        }

        List<Map<String, Object>> earningsGrowthData = new ArrayList<>();
        dailyEarningsMap.forEach((day, sales) -> {
            Map<String, Object> item = new HashMap<>();
            item.put("label", day);
            item.put("value", sales);
            earningsGrowthData.add(item);
        });

        // 8. Chart: Categories Sales Distribution
        Map<String, Integer> categorySalesMap = new HashMap<>();
        for (Order o : validOrders) {
            for (OrderItem item : o.getOrderItems()) {
                if (item.getProduct() != null) {
                    String catName = item.getProduct().getCategory() != null ? item.getProduct().getCategory().getName() : "Sin Categoría";
                    categorySalesMap.put(catName, categorySalesMap.getOrDefault(catName, 0) + item.getQuantity());
                }
            }
        }

        List<Map<String, Object>> categoriesSalesData = categorySalesMap.entrySet().stream()
                .map(entry -> {
                    Map<String, Object> item = new HashMap<>();
                    item.put("name", entry.getKey());
                    item.put("value", entry.getValue());
                    return item;
                })
                .collect(Collectors.toList());

        // Build Response
        Map<String, Object> response = new HashMap<>();
        response.put("totalSales", totalSales);
        response.put("monthlyEarnings", monthlyEarnings);
        response.put("ordersCount", ordersCount);
        response.put("customersCount", customersCount);
        response.put("lowStockCount", lowStockProducts.size());
        response.put("lowStockProducts", lowStockProducts);
        response.put("topSellingProducts", topSellingList);
        response.put("recentOrders", recentOrders);
        response.put("salesByMonth", salesByMonthData);
        response.put("earningsGrowth", earningsGrowthData);
        response.put("salesByCategory", categoriesSalesData);

        return ResponseEntity.ok(response);
    }
}
