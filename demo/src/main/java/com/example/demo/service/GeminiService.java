package com.example.demo.service;

import com.example.demo.dto.AIChatResponseDto;
import com.example.demo.entity.*;
import com.example.demo.repository.AIPreferenceRepository;
import com.example.demo.repository.ProductRepository;
import com.example.demo.repository.UserRepository;
import com.example.demo.exception.ResourceNotFoundException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestTemplate;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Service
public class GeminiService {
    private static final Logger logger = LoggerFactory.getLogger(GeminiService.class);

    @Value("${gemini.api.key}")
    private String apiKey;

    @Value("${gemini.api.url}")
    private String apiUrl;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private AIPreferenceRepository aiPreferenceRepository;

    @Autowired
    private OrderService orderService;

    @Autowired
    private WishlistService wishlistService;

    @Autowired
    private UserRepository userRepository;

    private final RestTemplate restTemplate = new RestTemplate();

    @Transactional
    public AIChatResponseDto getStyleAdvice(Long userId, String name, String userMessage) {
        AIPreference preference;
        List<Order> purchaseHistory = new ArrayList<>();
        List<Wishlist> wishlist = new ArrayList<>();

        if (userId != null && userId > 0L) {
            // 1. Retrieve user AI preferences or create a default
            preference = aiPreferenceRepository.findByUserId(userId)
                    .orElseGet(() -> aiPreferenceRepository.save(
                            AIPreference.builder()
                                    .user(userRepository.findById(userId)
                                            .orElseThrow(() -> new ResourceNotFoundException("Usuario no encontrado")))
                                    .preferredStyles("casual, minimalista")
                                    .bodyType("promedio")
                                    .favoriteColors("azul, negro, blanco")
                                    .notes("Ninguna")
                                    .build()
                    ));

            // Update preferences dynamically based on chat signals
            updatePreferencesFromMessage(preference, userMessage);

            // 2. Fetch User Context (Purchases & Wishlist)
            purchaseHistory = orderService.getOrderHistory(userId);
            wishlist = wishlistService.getWishlistForUser(userId);
        } else {
            // Guest mode: transient preference in memory, don't query User, Orders, or Wishlist
            preference = AIPreference.builder()
                    .preferredStyles("casual, minimalista")
                    .bodyType("promedio")
                    .favoriteColors("azul, negro, blanco")
                    .notes("Ninguna")
                    .build();

            // Update preferences dynamically based on chat signals without saving
            updatePreferencesFromMessage(preference, userMessage);
        }

        // 3. Fetch MySQL Clothing Catalog
        List<Product> catalog = productRepository.findAllActive();

        // 4. Check if Gemini API Key is available. If not, use local keyword fallback
        if (apiKey == null || apiKey.trim().isEmpty() || apiKey.equals("YOUR_API_KEY")) {
            logger.warn("GEMINI_API_KEY no configurado. Utilizando motor inteligente de respaldo local.");
            return getLocalStyleFallback(preference, purchaseHistory, wishlist, catalog, userMessage);
        }

        try {
            // Build Prompt
            String prompt = buildSystemPrompt(name, preference, purchaseHistory, wishlist, catalog, userMessage);

            // Setup API payload matching Gemini API structure
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);

            // Construct Gemini Request Body
            Map<String, Object> requestBody = new HashMap<>();
            List<Map<String, Object>> contents = new ArrayList<>();
            Map<String, Object> contentMap = new HashMap<>();
            List<Map<String, Object>> parts = new ArrayList<>();
            Map<String, Object> partMap = new HashMap<>();
            
            partMap.put("text", prompt);
            parts.add(partMap);
            contentMap.put("parts", parts);
            contents.add(contentMap);
            requestBody.put("contents", contents);

            HttpEntity<Map<String, Object>> requestEntity = new HttpEntity<>(requestBody, headers);

            // REST call with api key in the URL query param
            String endpointUrl = apiUrl + "?key=" + apiKey;

logger.info("URL Gemini: {}", endpointUrl);
logger.info("API Key (primeros 6): {}",
        apiKey.substring(0, Math.min(6, apiKey.length())));
            ResponseEntity<Map> responseEntity = restTemplate.postForEntity(endpointUrl, requestEntity, Map.class);

            if (responseEntity.getStatusCode() == HttpStatus.OK && responseEntity.getBody() != null) {
                Map responseBody = responseEntity.getBody();
                
                // Parse Gemini JSON structure: responseBody.candidates[0].content.parts[0].text
                List candidates = (List) responseBody.get("candidates");
                if (candidates != null && !candidates.isEmpty()) {
                    Map firstCandidate = (Map) candidates.get(0);
                    Map content = (Map) firstCandidate.get("content");
                    if (content != null) {
                        List responseParts = (List) content.get("parts");
                        if (responseParts != null && !responseParts.isEmpty()) {
                            Map firstPart = (Map) responseParts.get(0);
                            String aiRawText = (String) firstPart.get("text");

                            // Parse recommended product IDs from response
                            List<Product> recommendedProducts = parseRecommendedProducts(aiRawText, catalog);

                            // Clean the raw response text from the tags
                            String cleanText = aiRawText.replaceAll("\\[RECOMMENDED_IDS:.*?\\]", "").trim();

                            return AIChatResponseDto.builder()
                                    .response(cleanText)
                                    .recommendedProducts(recommendedProducts)
                                    .build();
                        }
                    }
                }
            }
            throw new Exception("Estructura de respuesta de Gemini inválida");

        } catch (Exception e) {
            logger.error("Error al conectar con la API de Gemini: {}. Usando respaldo local.", e.getMessage());
            return getLocalStyleFallback(preference, purchaseHistory, wishlist, catalog, userMessage);
        }
    }

    private String buildSystemPrompt(String name, AIPreference pref, List<Order> history, List<Wishlist> wishlist, List<Product> catalog, String message) {
        StringBuilder prompt = new StringBuilder();
        prompt.append("Eres el Asistente de Estilo Virtual y Personal Shopper de nuestra tienda de ropa premium 'TextilBACK'.\n");
        prompt.append("Eres un estilista de moda profesional, refinado, empático y apasionado por vestir a las personas.\n");
        prompt.append("Tu tarea es chatear en ESPAÑOL con el cliente ").append(name).append(" y sugerirle outfits, estilos y prendas reales de nuestra tienda.\n\n");

        prompt.append("--- PERFIL DEL CLIENTE ---\n");
        prompt.append("- Nombre: ").append(name).append("\n");
        prompt.append("- Estilos preferidos: ").append(pref.getPreferredStyles()).append("\n");
        prompt.append("- Contextura/Cuerpo: ").append(pref.getBodyType()).append("\n");
        prompt.append("- Colores favoritos: ").append(pref.getFavoriteColors()).append("\n");
        prompt.append("- Notas adicionales: ").append(pref.getNotes()).append("\n\n");

        if (!history.isEmpty()) {
            prompt.append("- Historial de compras recientes: ");
            for (Order o : history) {
                for (OrderItem oi : o.getOrderItems()) {
                    prompt.append(oi.getProduct().getName()).append(" (Estilo: ").append(oi.getProduct().getStyle()).append("), ");
                }
            }
            prompt.append("\n");
        }

        if (!wishlist.isEmpty()) {
            prompt.append("- Favoritos guardados (Wishlist): ");
            for (Wishlist w : wishlist) {
                prompt.append(w.getProduct().getName()).append(", ");
            }
            prompt.append("\n\n");
        }

        prompt.append("--- INVENTARIO DE LA TIENDA (PRODUCTOS REALES) ---\n");
        prompt.append("¡IMPORTANTE! RECOMIENDA ÚNICAMENTE prendas de esta lista. NUNCA inventes productos que no estén aquí.\n");
        for (Product p : catalog) {
            prompt.append("- [ID: ").append(p.getId()).append("] ").append(p.getName())
                  .append(" - Estilo: ").append(p.getStyle())
                  .append(" - Precio: $").append(p.getPrice())
                  .append(" - Descripción: ").append(p.getDescription()).append("\n");
        }
        prompt.append("\n");

        prompt.append("--- INSTRUCCIONES DE RESPUESTA ---\n");
        prompt.append("1. Responde de forma cálida, estructurada y elegante. EVITA el uso de emojis en tu respuesta, mantén un tono de lujo minimalista sin iconos de emoji.\n");
        prompt.append("2. Sugiere outfits combinando las prendas de la lista (ej. sugerir combinar un pantalón con una camisa y un abrigo).\n");
        prompt.append("3. Al final de tu respuesta (o en medio), inyecta OBLIGATORIAMENTE los IDs de los productos recomendados usando el formato exacto: `[RECOMMENDED_IDS: ID1, ID2, ...]` (por ejemplo: `[RECOMMENDED_IDS: 1, 3, 5]`). No uses corchetes vacíos, si no recomiendas nada, no agregues la etiqueta.\n");
        prompt.append("4. Sé conciso y no repitas textos innecesariamente.\n\n");

        prompt.append("Mensaje del cliente a responder:\n\"");
        prompt.append(message).append("\"\n");

        return prompt.toString();
    }

    private List<Product> parseRecommendedProducts(String aiResponse, List<Product> catalog) {
        List<Product> recommended = new ArrayList<>();
        Pattern pattern = Pattern.compile("\\[RECOMMENDED_IDS:\\s*([0-9,\\s]+)\\s*\\]");
        Matcher matcher = pattern.matcher(aiResponse);

        if (matcher.find()) {
            String idsStr = matcher.group(1);
            String[] ids = idsStr.split(",");
            for (String idStr : ids) {
                try {
                    Long id = Long.parseLong(idStr.trim());
                    catalog.stream()
                            .filter(p -> p.getId().equals(id))
                            .findFirst()
                            .ifPresent(recommended::add);
                } catch (NumberFormatException e) {
                    // Ignore malformed IDs
                }
            }
        }
        return recommended;
    }

    private void updatePreferencesFromMessage(AIPreference pref, String message) {
        String msgLower = message.toLowerCase();
        List<String> styles = new ArrayList<>();
        
        if (msgLower.contains("casual") || msgLower.contains("diario")) styles.add("casual");
        if (msgLower.contains("elegante") || msgLower.contains("formal") || msgLower.contains("fiesta") || msgLower.contains("traje")) styles.add("elegante");
        if (msgLower.contains("urban") || msgLower.contains("calle") || msgLower.contains("moderno") || msgLower.contains("jean")) styles.add("urbano");
        if (msgLower.contains("deport") || msgLower.contains("gimnasio") || msgLower.contains("correr") || msgLower.contains("sport")) styles.add("deportivo");
        if (msgLower.contains("minimalista") || msgLower.contains("sencillo") || msgLower.contains("simple")) styles.add("minimalista");

        if (!styles.isEmpty()) {
            String currentStyles = pref.getPreferredStyles();
            for (String style : styles) {
                if (currentStyles == null || !currentStyles.contains(style)) {
                    currentStyles = (currentStyles == null || currentStyles.isBlank()) ? style : currentStyles + ", " + style;
                }
            }
            pref.setPreferredStyles(currentStyles);
        }

        // Color updates
        if (msgLower.contains("rojo")) pref.setFavoriteColors(pref.getFavoriteColors() + ", rojo");
        if (msgLower.contains("negro")) pref.setFavoriteColors(pref.getFavoriteColors() + ", negro");
        if (msgLower.contains("blanco")) pref.setFavoriteColors(pref.getFavoriteColors() + ", blanco");
        if (msgLower.contains("azul")) pref.setFavoriteColors(pref.getFavoriteColors() + ", azul");
        if (msgLower.contains("beige") || msgLower.contains("marron")) pref.setFavoriteColors(pref.getFavoriteColors() + ", beige");

        if (pref.getUser() != null) {
            aiPreferenceRepository.save(pref);
        }
    }

    private AIChatResponseDto getLocalStyleFallback(AIPreference pref, List<Order> history, List<Wishlist> wishlist, List<Product> catalog, String userMessage) {
        String msgLower = userMessage.toLowerCase();
        List<Product> recommended = new ArrayList<>();
        StringBuilder aiResponse = new StringBuilder();

        aiResponse.append("Hola. Soy tu Asistente de Estilo Virtual. ");

        // Determine style from query
        String selectedStyle = "casual";
        if (msgLower.contains("elegante") || msgLower.contains("formal") || msgLower.contains("traje")) {
            selectedStyle = "elegante";
        } else if (msgLower.contains("urban") || msgLower.contains("calle") || msgLower.contains("moderno")) {
            selectedStyle = "urbano";
        } else if (msgLower.contains("deport") || msgLower.contains("sport")) {
            selectedStyle = "deportivo";
        } else if (msgLower.contains("minimalista") || msgLower.contains("sencillo")) {
            selectedStyle = "minimalista";
        } else {
            // Check preference
            if (pref.getPreferredStyles() != null) {
                String[] styles = pref.getPreferredStyles().split(",");
                selectedStyle = styles[0].trim();
            }
        }

        final String finalStyle = selectedStyle;
        List<Product> matchedProducts = catalog.stream()
                .filter(p -> p.getStyle().equalsIgnoreCase(finalStyle))
                .collect(Collectors.toList());

        if (!matchedProducts.isEmpty()) {
            recommended.addAll(matchedProducts.subList(0, Math.min(3, matchedProducts.size())));

            aiResponse.append("Analice tu solicitud y, basandome en un estilo ")
                      .append(finalStyle.toUpperCase())
                      .append(", he seleccionado outfits perfectos para ti con productos reales de nuestra tienda.\n\n");

            aiResponse.append("Te sugiero combinar las siguientes prendas:\n");
            for (Product p : recommended) {
                aiResponse.append("- **").append(p.getName()).append("** ($").append(p.getPrice())
                          .append("): ").append(p.getDescription()).append("\n");
            }
            aiResponse.append("\nQue te parece esta sugerencia? ¡Puedes agregarlas al carrito directamente aqui abajo!");

        } else {
            // Pick random active products
            recommended.addAll(catalog.subList(0, Math.min(3, catalog.size())));
            aiResponse.append("Encantado de ayudarte. He revisado nuestro catalogo textil. Aqui tienes algunas de nuestras mejores prendas de coleccion seleccionadas para ti:\n\n");
            for (Product p : recommended) {
                aiResponse.append("- **").append(p.getName()).append("** ($").append(p.getPrice()).append(")\n");
            }
            aiResponse.append("\nDime si buscas algun estilo en especial como minimalista, elegante, urbano o deportivo para armar un outfit completo.");
        }

        return AIChatResponseDto.builder()
                .response(aiResponse.toString())
                .recommendedProducts(recommended)
                .build();
    }
}
