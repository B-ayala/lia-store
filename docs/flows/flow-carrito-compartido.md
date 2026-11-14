# Flujo: carrito compartido entre dispositivos

## Objetivo
Que quien inició sesión vea el mismo carrito en el celular y en la computadora.

## Actores
- Usuario con sesión (rol user), front, API del backend, tabla `public.carts`.

## Pre-condiciones
- Script SQL `2026-11-14_create_carts.sql` aplicado y backend con `/api/cart` desplegado.
- Sin sesión (o como admin) el carrito sigue viviendo solo en el navegador.

## Pasos principales (happy path)
1. Al iniciar sesión o cargar la app con sesión, el front pide `GET /api/cart`.
2. Primera vez de esa cuenta en ese navegador: se unen el carrito del navegador y el de la cuenta (si un producto está en los dos, gana el del navegador) y se guarda el resultado. Las veces siguientes manda el de la cuenta.
3. Precio, stock y talles se leen frescos del catálogo; los productos que ya no se venden se descartan.
4. Cada cambio del carrito se guarda con `PUT /api/cart` (espera de 0,8 s; al ocultar la pestaña se guarda de inmediato).
5. Al volver a la pestaña se vuelve a leer la cuenta, así aparecen los cambios hechos en otro dispositivo.

## Caminos alternativos
- Cerrar sesión (o sesión vencida): el carrito de la cuenta se quita del navegador y vuelve al iniciar sesión.
- Compra terminada: el carrito se vacía y se guarda vacío en la cuenta.
- Dos dispositivos cambian a la vez: gana el último guardado.

## Errores esperados
- Backend caído, sin la tabla o 5xx → el carrito sigue funcionando en ese navegador, sin sincronizar y sin mensaje.
- Body inválido en `PUT` → 400 `VALIDATION_ERROR`, no se guarda.
- Sin token → 401.

## Diagrama
```mermaid
sequenceDiagram
  participant C as Celular
  participant API as Backend /api/cart
  participant PC as Computadora
  C->>API: PUT items (agrega un producto)
  PC->>API: GET (al iniciar sesión o volver a la pestaña)
  API-->>PC: items
  PC->>PC: lee precio y stock frescos y reemplaza su carrito
  PC->>API: PUT items (quita un producto)
  C->>API: GET (al volver a la pestaña)
  API-->>C: items sin ese producto
```

## Datos involucrados
- Entrada y salida: `{ items: [{ productId, quantity, unitVariants[] }] }` (máx. 50 productos, 100 unidades por línea).
- Persistencia: `public.carts` (una fila por cuenta, `items` jsonb). No guarda precios ni nombres.
- Navegador: `damiana-bella-cart` (carrito) y `lia:cart-owner` (cuenta dueña del carrito ya sincronizado).
