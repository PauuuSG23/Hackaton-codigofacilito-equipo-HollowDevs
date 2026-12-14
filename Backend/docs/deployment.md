# Despliegue orientativo en EC2 (no ejecutado)

1. Preparar instancia Linux, rol IAM de mínimo privilegio con permisos necesarios de Bedrock y DynamoDB, y control de red. Verificar región y disponibilidad del modelo. No colocar claves permanentes en la instancia.
2. Instalar Docker/Compose. Copiar el código aprobado de la rama. Crear `.env` por fuera del repositorio con `APP_ENV=production`, secreto aleatorio, proveedores seleccionados y orígenes HTTPS exactos. Usar Secrets Manager u otra inyección segura.
3. Para SQLite, conservar volumen persistente y migrar con `docker compose run --rm backend alembic upgrade head`. Para DynamoDB, aprovisionar la tabla de forma explícita y verificar IAM.
4. Construir y arrancar `docker compose up -d --build backend`. Revisar `/health`, `/ready` y logs. No exponer el puerto 8000 directamente a Internet: usar proxy o ALB con TLS y límites de cuerpo, seguridad de red y políticas de costo.
5. Configurar integración de logs a CloudWatch y alarmas de presupuesto. Las pruebas reales de inferencia solo después de autorización.

Para problemas de conexión: confirmar URL de Ollama, que el modelo está en `ollama list`, que el host/contendor correcto está configurado y que `/ready` reporta la dependencia. Para 503 en AWS, revisar región, credenciales, perfil y permisos. Para 401, crear sesión nueva; fijar secreto para sobrevivir reinicios.
