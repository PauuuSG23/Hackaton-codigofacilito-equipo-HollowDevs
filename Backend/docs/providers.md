# Extensión de proveedores

1. Implementa el puerto de generación definido en `app/application/ports.py` con `generate(AIRequest)->AIResponse` y `ready()`; incluye `close()` para liberar recursos.
2. Convierte mensajes, bytes de imagen, esquema y parámetros de modelo al formato nativo. Normaliza texto, nombre de proveedor, modelo, métricas y errores.
3. Registra el constructor en `AI_FACTORIES` dentro de `app/infrastructure/container.py` y habilita su nombre y parámetros en `Settings`.
4. Crea pruebas de contrato que no exijan igualdad literal del texto.
5. Selecciona con `AI_PROVIDER` u override de capacidad y reinicia. No cambies rutas ni Services.

Ollama: `/api/chat`, `/api/tags`, `/api/show`, envío de imagen Base64, esquema JSON. AWS: `bedrock-runtime.converse`, imagen PNG como bytes y validación posterior de JSON. Nova 2 Lite no exige soporte nativo de salidas estructuradas para esta implementación. Los modelos deben verificarse en un entorno real; Bedrock readiness solo comprueba disponibilidad de credenciales, no permisos efectivos ni disponibilidad del modelo. Ollama verifica el modelo instalado y la visión antes de enviar imágenes. No se descarga ni se usa ningún modelo automáticamente.

Para motores de datos, implementa `Repository.get/list/commit/ready` y `close`, añade registro y configuración. El contrato de commit debe ser atómico y verificar versiones. Usa la suite de repositorios como referencia. La interfaz es deliberadamente pequeña y trabaja con registros, no con consultas SQL arbitrarias. Antes de crecer, separar repositorios especializados.
