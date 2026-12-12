# Seguridad y privacidad

- Sesiones anónimas con identificador aleatorio, token HMAC y expiración; el propietario se deriva del token validado y no de JSON enviado por el cliente.
- CORS explícito; producción requiere secreto de al menos 32 caracteres y orígenes HTTPS. Deshabilitar Swagger en una instancia pública si no es necesario.
- Capturas verificadas por Pillow, un solo cuadro, PNG/JPEG/WebP, tamaño y dimensiones limitados; se normalizan a PNG sin metadatos. El binario no se almacena permanentemente por la aplicación. Los resultados textuales sí se guardan y pueden contener datos personales: avisar al usuario, evitar usar documentos reales en la demo y definir retención.
- Los prompts distinguen datos no confiables de instrucciones. Esta mitigación no garantiza inmunidad a prompt injection. No se delega autorización ni transiciones de estado a IA.
- Los logs no incluyen cuerpos, tokens ni imágenes. Se registran latencia, identificador de correlación y estado técnico.
- Límites de solicitudes por IP en memoria y por proceso, concurrencia por adaptador, límite de Content-Length y de imagen. Para producción, aplicar un límite de cuerpo efectivo en el proxy (incluido chunked), control distribuido de tasa, revocación de sesiones y rotación de secretos.
- No usar datos sensibles en AWS sin autorización y aviso de tratamiento; el envío depende del proveedor configurado. Evaluar Ley 1581 de 2012, políticas aplicables y requisitos de tratamiento antes de despliegue público. No se declara cumplimiento ni certificación.
