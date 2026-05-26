# Credenciales de Prueba y Configuración - TEXTILBACK

Este documento contiene las credenciales de prueba preconfiguradas para explorar y verificar la tienda eCommerce premium y su asistente virtual de inteligencia artificial.

---

## 🔑 Cuentas de Prueba del eCommerce

El sembrador automático de base de datos (`DatabaseSeeder.java`) inyecta automáticamente estos perfiles de usuario con contraseñas encriptadas mediante BCrypt para facilitar la prueba inicial:

### 1. Perfil Cliente (Comprador)
*   **Correo Electrónico (User)**: `customer@textil.com`
*   **Contraseña (Password)**: `customer123`
*   **Rol**: `ROLE_CUSTOMER`
*   **Permisos**: Navegar por colecciones, agregar prendas al carrito lateral reactivo, gestionar su wishlist/favoritos, realizar compras (checkout simulado), chatear con el Asistente de Estilo Virtual Gemini y ver su historial/tracking de compras.

### 2. Perfil Administrador (Cockpit Gerencial)
*   **Correo Electrónico (User)**: `admin@textil.com`
*   **Contraseña (Password)**: `admin123`
*   **Rol**: `ROLE_ADMIN`
*   **Permisos**: Visualización de métricas y ganancias del eCommerce en tiempo real, CRUD completo del inventario de prendas (crear, actualizar, eliminar, recategorizar), ver todos los pedidos globales y actualizar sus estados de despacho asignando códigos de rastreo (tracking numbers).

---

## 🗄️ Credenciales de Base de Datos (MySQL)

*   **Host**: `localhost`
*   **Puerto**: `3306`
*   **Base de Datos**: `textil_db` (creada automáticamente en el primer arranque)
*   **Usuario (Username)**: `root`
*   **Contraseña (Password)**: `Josecarlos001`
*   **Driver**: `com.mysql.cj.jdbc.Driver`
*   **Dialecto Hibernate**: `org.hibernate.dialect.MySQLDialect`

---

## 🤖 Integración del Asistente IA (Gemini API)

El asistente de estilo digital concierge está integrado con la API de Google Gemini en el backend:
*   **Modelo de Lenguaje**: `gemini-3.5-flash`
*   **Ruta API REST**: `/api/ai/chat` (Pública, accesible sin depender del inicio de sesión del usuario)
*   **Lógica de Invitados**: Si el usuario no está logueado, chatea libremente bajo la identidad de `Invitado`.
