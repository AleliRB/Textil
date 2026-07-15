package com.example.demo.config;

import com.example.demo.entity.*;
import com.example.demo.repository.CategoryRepository;
import com.example.demo.repository.ProductRepository;
import com.example.demo.repository.RoleRepository;
import com.example.demo.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Component
public class DatabaseSeeder implements CommandLineRunner {
    private static final Logger logger = LoggerFactory.getLogger(DatabaseSeeder.class);

    @Autowired
    private RoleRepository roleRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private CategoryRepository categoryRepository;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private org.springframework.jdbc.core.JdbcTemplate jdbcTemplate;

    @Override
    public void run(String... args) throws Exception {
        logger.info("Verificando y sembrando base de datos si es necesario...");

        // Ensure review_images column image_data is LONGTEXT
        try {
            logger.info("Asegurando tipo de datos LONGTEXT en la tabla review_images...");
            jdbcTemplate.execute("ALTER TABLE review_images MODIFY COLUMN image_data LONGTEXT");
            logger.info("¡Tabla review_images modificada con éxito a LONGTEXT!");
        } catch (Exception e) {
            logger.warn("No se pudo alterar la tabla review_images (puede ser que la base de datos se esté inicializando por primera vez o que la columna no exista aún): " + e.getMessage());
        }

        // 1. Seed Roles
        if (roleRepository.count() == 0) {
            logger.info("Sembrando roles...");
            roleRepository.save(Role.builder().name(RoleName.ROLE_CUSTOMER).build());
            roleRepository.save(Role.builder().name(RoleName.ROLE_ADMIN).build());
            roleRepository.save(Role.builder().name(RoleName.ROLE_SELLER).build());
        }

        // 2. Seed Users
        if (userRepository.count() == 0) {
            logger.info("Sembrando usuarios por defecto...");
            Role adminRole = roleRepository.findByName(RoleName.ROLE_ADMIN).get();
            Role customerRole = roleRepository.findByName(RoleName.ROLE_CUSTOMER).get();

            // Default Admin (admin@textil.com / admin123)
            userRepository.save(User.builder()
                    .name("Alejandra Admin")
                    .email("admin@textil.com")
                    .passwordHash(passwordEncoder.encode("admin123"))
                    .role(adminRole)
                    .phone("+51 987654321")
                    .address("Av. Larco 123, Miraflores, Lima")
                    .build());

            // Default Customer (customer@textil.com / customer123)
            User customer = userRepository.save(User.builder()
                    .name("Alejandra Cliente")
                    .email("customer@textil.com")
                    .passwordHash(passwordEncoder.encode("customer123"))
                    .role(customerRole)
                    .phone("+51 999888777")
                    .address("Calle Alcanfores 456, Lima")
                    .points(450)
                    .level("Plata")
                    .build());
 
            // Seed initial points history
            jdbcTemplate.execute("INSERT INTO points_history (user_id, points, description, created_at) VALUES (" + customer.getId() + ", 200, 'Bono de bienvenida al Club VIP', NOW())");
            jdbcTemplate.execute("INSERT INTO points_history (user_id, points, description, created_at) VALUES (" + customer.getId() + ", 250, 'Puntos acumulados por compra TX-20260708-A9B8C7D6', NOW())");
 
            // Seed initial badges
            jdbcTemplate.execute("INSERT INTO user_badges (user_id, name, description, icon, earned_at) VALUES (" + customer.getId() + ", 'Primera Compra', 'Felicidades por realizar tu primer pedido premium en TextilValle.', 'shopping-bag', NOW())");
            jdbcTemplate.execute("INSERT INTO user_badges (user_id, name, description, icon, earned_at) VALUES (" + customer.getId() + ", 'Rango Plata', 'Alcanzaste la categoría VIP Plata en TextilValle.', 'award', NOW())");
 
            // Seed initial coupon
            jdbcTemplate.execute("INSERT INTO user_rewards (user_id, code, discount_percentage, description, used, created_at, expiry_date) VALUES (" + customer.getId() + ", 'BIENVENIDA10', 10.00, 'Cupón de bienvenida: 10% de descuento', 0, NOW(), DATE_ADD(NOW(), INTERVAL 30 DAY))");
 
            logger.info("Usuarios creados con datos de fidelidad: admin@textil.com (admin123) y customer@textil.com (customer123)");
        }

        // 3. Seed Categories
        if (categoryRepository.count() == 0) {
            logger.info("Sembrando categorías...");
            categoryRepository.save(Category.builder().name("Camisetas y Camisas").description("Prendas superiores ligeras y versátiles").slug("camisetas-y-camisas").imageUrl("https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800").active(true).build());
            categoryRepository.save(Category.builder().name("Pantalones y Jeans").description("Prendas inferiores modernas de corte premium").slug("pantalones-y-jeans").imageUrl("https://images.unsplash.com/photo-1541099649105-f69ad21f3246?w=800").active(true).build());
            categoryRepository.save(Category.builder().name("Abrigos y Sacos").description("Prendas de abrigo elegantes y protectoras").slug("abrigos-y-sacos").imageUrl("https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=800").active(true).build());
            categoryRepository.save(Category.builder().name("Calzado y Accesorios").description("Complementos perfectos para elevar tu outfit").slug("calzado-y-accesorios").imageUrl("https://images.unsplash.com/photo-1549298916-b41d501d3772?w=800").active(true).build());
        }

        // 4. Seed 15 Premium Products
        if (productRepository.count() == 0) {
            logger.info("Sembrando catálogo de 15 productos de alta gama con estilos diversos...");
            Category tops = categoryRepository.findByName("Camisetas y Camisas").get();
            Category bottoms = categoryRepository.findByName("Pantalones y Jeans").get();
            Category coats = categoryRepository.findByName("Abrigos y Sacos").get();
            Category shoes = categoryRepository.findByName("Calzado y Accesorios").get();

            List<Product> products = new ArrayList<>();

            // 1. Camiseta Lino Minimalista (Minimalista)
            products.add(Product.builder()
                    .name("Camiseta Lino")
                    .description("Camiseta tejida en lino 100% orgánico. De caída fluida, fresca e ideal para un look veraniego sofisticado y limpio.")
                    .price(new BigDecimal("45.00"))
                    .stock(50)
                    .category(tops)
                    .imageUrl("https://www.textildelvalle.pe/es/wp-content/uploads/2020/10/producto-1.jpg")
                    .style("minimalista")
                    .build());

            // 2. Pantalón Chino Classic (Casual)
            products.add(Product.builder()
                    .name("Pantalón Chino Classic")
                    .description("Pantalón chino de algodón elástico de corte slim. Perfecto para el día a día o eventos semiformales combinando confort y estilo.")
                    .price(new BigDecimal("59.90"))
                    .stock(40)
                    .category(bottoms)
                    .imageUrl("https://images.unsplash.com/photo-1473968512647-3e447244af8f?w=800")
                    .style("casual")
                    .build());

            // 3. Abrigo Trench Elegance (Elegante)
            products.add(Product.builder()
                    .name("Abrigo Trench Elegance")
                    .description("Abrigo clásica cruzada con cinturón. Repelente al agua y con un acabado sastre impecable para proyectar elegancia pura.")
                    .price(new BigDecimal("189.00"))
                    .stock(15)
                    .category(coats)
                    .imageUrl("https://www.textildelvalle.pe/es/wp-content/uploads/2020/10/producto-8.jpg")
                    .style("elegante")
                    .build());

            // 4. Saco Cortavientos Deportivo (Deportivo)
            products.add(Product.builder()
                    .name("Polo Cortavientos Deportivo")
                    .description("Polo técnica impermeable y ultraligera. Equipada con capucha ajustable y costuras reforzadas para rendimiento deportivo o trekking.")
                    .price(new BigDecimal("75.00"))
                    .stock(30)
                    .category(coats)
                    .imageUrl("https://www.textildelvalle.pe/es/wp-content/uploads/2020/10/producto-10.jpg")
                    .style("deportivo")
                    .build());

            // 5. Jeans Urban Cargo (Urbano)
            products.add(Product.builder()
                    .name("Jeans Urban Cargo")
                    .description("Jeans denim reforzados con bolsillos laterales estilo cargo. Silueta holgada y desgastes sutiles para un look urbano audaz.")
                    .price(new BigDecimal("69.90"))
                    .stock(35)
                    .category(bottoms)
                    .imageUrl("https://images.unsplash.com/photo-1542272604-787c3835535d?w=800")
                    .style("urbano")
                    .build());

            // 6. Camisa Formal Oxford (Elegante)
            products.add(Product.builder()
                    .name("Camisa Formal Oxford")
                    .description("Camisa de vestir de algodón Oxford con cuello italiano. De calce estructurado que garantiza una presencia formal insuperable.")
                    .price(new BigDecimal("55.00"))
                    .stock(25)
                    .category(tops)
                    .imageUrl("https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=800")
                    .style("elegante")
                    .build());

            // 7. Gorra de Algodón Minimalista (Minimalista)
            products.add(Product.builder()
                    .name("Gorra de Algodón Minimalista")
                    .description("Gorra clásica de sarga de algodón sin logos. Cierre metálico ajustable y diseño desestructurado de perfil bajo.")
                    .price(new BigDecimal("25.00"))
                    .stock(100)
                    .category(shoes)
                    .imageUrl("https://images.unsplash.com/photo-1534215754734-18e55d13e346?w=800")
                    .style("minimalista")
                    .build());

            // 8. Hoodie Deportivo Oversize (Deportivo)
            products.add(Product.builder()
                    .name("Conjunto Deportivo Oversize")
                    .description("Polerón con capucha de felpa gruesa de algodón peinado. Diseño oversize cómodo ideal para calentamientos o un look athleisure.")
                    .price(new BigDecimal("65.00"))
                    .stock(60)
                    .category(tops)
                    .imageUrl("https://www.textildelvalle.pe/es/wp-content/uploads/2020/10/producto-12.jpg")
                    .style("deportivo")
                    .build());

            // 9. Chaqueta de Cuero Biker (Urbano)
            products.add(Product.builder()
                    .name("Chaqueta de Cuero Biker")
                    .description("Chaqueta biker confeccionada en cuero sintético premium de alta durabilidad con cierres asimétricos metálicos y solapas clásicas.")
                    .price(new BigDecimal("149.00"))
                    .stock(20)
                    .category(coats)
                    .imageUrl("https://images.unsplash.com/photo-1551028719-00167b16eac5?w=800")
                    .style("urbano")
                    .build());

            // 10. Blazer Modern Casual (Casual)
            products.add(Product.builder()
                    .name("Blazer Modern Casual")
                    .description("Saco sport de punto texturizado. Desestructurado para amoldarse al cuerpo de forma relajada sin perder el porte ejecutivo elegante.")
                    .price(new BigDecimal("99.00"))
                    .stock(20)
                    .category(coats)
                    .imageUrl("https://www.textildelvalle.pe/es/wp-content/uploads/2020/10/producto-9.jpg")
                    .style("casual")
                    .build());

            // 11. Cardigan de Lana Minimalista (Minimalista)
            products.add(Product.builder()
                    .name("Cardigan de Lana Minimalista")
                    .description("Cardigan de punto acanalado con botones de madera, tejido en mezcla de lana merino ultra suave de tono neutro.")
                    .price(new BigDecimal("85.00"))
                    .stock(18)
                    .category(coats)
                    .imageUrl("https://images.unsplash.com/photo-1614975058789-41316d0e2e9c?w=800")
                    .style("minimalista")
                    .build());

            // 12. Vestido Midi Seda Elegancia (Elegante)
            products.add(Product.builder()
                    .name("Vestido Midi Seda Elegancia")
                    .description("Vestido de corte midi confeccionado en seda satín brillante. Con tirantes finos ajustables y escote drapeado elegante.")
                    .price(new BigDecimal("150.00"))
                    .stock(12)
                    .category(tops)
                    .imageUrl("https://www.textildelvalle.pe/es/wp-content/uploads/2020/10/producto-3.jpg")
                    .style("elegante")
                    .build());

            // 13. Joggers Sports Performance (Deportivo)
            products.add(Product.builder()
                    .name("Joggers Sports Performance")
                    .description("Pantalón jogger técnico de tejido transpirable dry-fit con pretina elástica y cordones. Ideal para entrenar confortablemente.")
                    .price(new BigDecimal("49.90"))
                    .stock(45)
                    .category(bottoms)
                    .imageUrl("https://images.unsplash.com/photo-1517438476312-10d79c077509?w=800")
                    .style("deportivo")
                    .build());

            // 14. Zapatillas Urban Retro (Urbano)
            products.add(Product.builder()
                    .name("Zapatillas Urban Retro")
                    .description("Sneakers de corte retro con apliques de gamuza y suela de caucho vulcanizado, cómodas y combinables con todo estilo de calle.")
                    .price(new BigDecimal("89.00"))
                    .stock(30)
                    .category(shoes)
                    .imageUrl("https://images.unsplash.com/photo-1549298916-b41d501d3772?w=800")
                    .style("urbano")
                    .build());

            // 15. Suéter Cuello Alto Classic (Casual)
            products.add(Product.builder()
                    .name("Suéter Cuello Alto Classic")
                    .description("Suéter de cuello alto tejido en algodón hilado de tacto ultra blando. Color beige atemporal ideal para combinar en capas otoñales.")
                    .price(new BigDecimal("70.00"))
                    .stock(25)
                    .category(coats)
                    .imageUrl("https://images.unsplash.com/photo-1616313254127-6fa872b7b51d?w=800")
                    .style("casual")
                    .build());

            productRepository.saveAll(products);
            logger.info("Sembrión exitoso del catálogo textil premium con 15 productos reales!");
        }

        logger.info("Inicialización de Base de Datos completada exitosamente.");
    }
}
