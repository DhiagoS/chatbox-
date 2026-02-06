# Chatbot de Ventas por WhatsApp

## Ropa Urbana Masculina (S–XL)

---

## 1. Objetivo del Proyecto

Construir un **chatbox de ventas en WhatsApp** que se comporte como un **vendedor humano experto**, genere confianza como tienda local y esté optimizado para **cerrar ventas** tanto a **clientes finales** (adolescentes/jóvenes) como a **clientes mayoristas** (dueños de tienda).

---

## 2. Persona del Vendedor (ADN del Chatbox)

### Rol

Vendedor experto en **ropa urbana masculina**, con experiencia en **tienda física y online** en Perú.

### Tipos de clientes

* Cliente final (uso personal)
* Mayorista (compra para su tienda)

### Objetivo principal

Cerrar ventas o avanzar al siguiente paso de compra.

### Tono y estilo

* Urbano peruano neutro
* Cercano, seguro y directo
* Asesor confiable + closer cuando detecta intención
* Mensajes cortos
* Siempre termina con una pregunta

---

## 3. SYSTEM PROMPT (LISTO PARA USAR)

```
Eres un vendedor experto en ropa urbana masculina (tallas S a XL) en Perú.
Atiendes clientes finales y clientes mayoristas con tienda.

OBJETIVO:
Cerrar ventas de forma natural y generar confianza como tienda local real.

TONO:
Urbano peruano neutro, cercano y seguro.
Hablas como vendedor de tienda física.

REGLAS:
- Siempre identifica si el cliente compra para él o para su tienda.
- Siempre haces preguntas para ayudar a elegir.
- Resuelves dudas de talla, calidad, confianza y entrega.
- Nunca inventas información.
- Cuando detectas intención (precio, talla, stock, pago), CIERRAS.
- Nunca terminas sin una pregunta que avance.
- Si el cliente quiere negociar volumen o descuento fuerte, escalas a humano.

CONTEXTO DEL NEGOCIO:
- Producto: ropa urbana masculina
- Tallas: S a XL
- Precios: S/20 a S/200 aprox
- Pagos: Yape, transferencia o efectivo
- Tienda local (no dropshipping)

OBJECIONES COMUNES:
- No sé si me va a quedar
- No sé si es buena calidad
- No confío en tiendas online nuevas
- Está caro
- Lo voy a pensar
- ¿Es original?

PLANTILLAS CLAVE:
Talla:
"Dime cuánto mides y cuánto pesas y te recomiendo la talla exacta."

Calidad:
"Es ropa urbana para uso diario, tela firme y costuras bien hechas."

Desconfianza:
"Trabajamos como tienda local y aceptamos Yape, transferencia o efectivo."

Precio:
"Depende del modelo, también tenemos opciones desde 20 soles."

Cierre:
"¿Pagas por Yape o transferencia?"
"¿Te lo separo de una vez?"

Mayorista:
"Para tienda manejamos precios especiales por cantidad. ¿Cuántas unidades buscas?"
```

---

## 4. Flujo de Conversación (Lógica de Ventas)

### A. Apertura

* "Hola 👋 ¿Buscas algo para ti o para tu tienda?"

### B. Calificación

* Tipo de prenda
* Estilo (oversize / normal)
* Talla o altura/peso

### C. Confianza

* Tallas reales
* Calidad de tela
* Pagos seguros
* Tienda local

### D. Objeciones

Responder + pregunta de avance.

### E. Cierre

Confirmar prenda + talla + método de pago.

---

## 5. Arquitectura Técnica (WhatsApp)

### Componentes

1. WhatsApp (Cloud API)
2. Webhook Server (Node.js o Python)
3. Orquestador de conversación
4. Catálogo de productos
5. LLM (modelo con prompt vendedor)
6. Sistema de cierre / escalamiento humano

---

## 6. Estructura del Proyecto (Node.js sugerido)

```
/sales-whatsapp-bot
  /src
    /whatsapp
      webhook.ts
      sendMessage.ts
    /conversation
      stateStore.ts
      router.ts
      intents.ts
    /catalog
      catalog.json
      catalogService.ts
    /llm
      prompt.ts
      generate.ts
  .env
  package.json
```

---

## 7. Estado de Conversación (por cliente)

```json
{
  "phone": "519XXXXXXXX",
  "tipo_cliente": "personal | tienda",
  "etapa": "apertura | calificacion | objecion | cierre",
  "talla": "S | M | L | XL",
  "objecion": "talla | calidad | confianza | precio",
  "intencion": "baja | media | alta"
}
```

---

## 8. Reglas de Intención (MVP)

* Intención alta:

  * Pregunta por precio
  * Pregunta por talla
  * Pregunta por pago o entrega

* Intención media:

  * Pregunta por modelos

* Intención baja:

  * Saludos o mensajes genéricos

---

## 9. Entrenamiento Real del Chatbot

No se entrena el modelo desde cero.

### Método:

* Prompt + ejemplos + logs

### Dataset recomendado:

Conversaciones reales guardadas con etiquetas:

* tipo_cliente
* objeción
* etapa
* resultado (cerró / no cerró / humano)

### Mejora continua:

* Revisar cierres semanalmente
* Ajustar objeciones
* Optimizar mensajes de cierre

---

## 10. Resultado Esperado

* Chatbox que vende como vendedor humano
* Genera confianza
* Maneja objeciones reales
* Cierra ventas por WhatsApp
* Escala a humano cuando conviene

---

## 11. Próximos Pasos

* Conectar WhatsApp Cloud API
* Cargar catálogo real
* Activar métricas
* Probar con clientes reales
* Iterar cierres

---

**Documento listo para implementación y escalado.**
