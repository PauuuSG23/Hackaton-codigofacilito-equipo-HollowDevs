# IncluIA — corrección SEC-12 y SEC-17

Base: commit 47b667f y pruebas de seguridad de fase 1. Fecha: 13 de diciembre de 2026 (Colombia).

## Cambios

- SEC-12: middleware ASGI que cuenta los bytes reales antes del procesamiento JSON/multipart y de invocar endpoints. Conserva la comprobación temprana de Content-Length, el límite por IP, CORS, el identificador de solicitud y Cache-Control. Conserva el límite global existente: (MAX_IMAGE_SIZE_MB + 1) MiB. No cambia los límites particulares de imágenes y audio. El búfer por solicitud está limitado; la concurrencia y los tiempos de recepción deben limitarse también en el servidor/proxy de producción.
- SEC-17: el borrado de conversación incluye sus mensajes, análisis visuales y actividades vinculadas del mismo propietario en una transacción del repositorio. Los análisis independientes y de otras conversaciones/sesiones se conservan. Se elimina el análisis vinculado a la conversación incluso si también referencia un trámite; no se elimina el trámite. Guardar un análisis asociado comprueba la versión de la conversación en esa misma transacción; una eliminación o cambio concurrente impide guardar un análisis huérfano (409).
- Se retiran ambas marcas xfail. Se refuerzan las comprobaciones de rechazo antes de inferencia y borrado real de registros en memoria y SQLite, y se agregan pruebas de fragmentos ASGI y de conflicto durante inferencia. Total: 32 pruebas de seguridad (antes 27).

## Resultados del revisor

- Seguridad: 31 passed, 1 skipped.
- Backend completo: 76 passed, 1 skipped.
- PyAV no está instalado en el entorno del revisor. Se usaron FastAPI 0.128.2, Starlette 0.50.0 y Pillow 12.3.0, diferentes de las versiones actualizadas del equipo. Los proveedores de IA se simularon. No se ejecutó el frontend ni se contactó AWS.

Repetir en el entorno del equipo:

```powershell
python -m pytest -q tests/test_security_regression.py -rxX
python -m pytest -q -rxX
```

Objetivo con PyAV instalado: 32 y 77 pruebas aprobadas respectivamente, sin XFAIL. Verificar en navegador chat, carga de captura, dictado, Polly y eliminación de una conversación de prueba.

## Límites y pendientes

No se realiza limpieza de análisis huérfanos creados antes de este parche, ni borrado físico garantizado de SQLite, WAL, copias de seguridad, caché del navegador o datos procesados por servicios externos. Revisar política de retención y eliminación de trámites separadamente. El adaptador DynamoDB no se probó; mantiene su límite transaccional de 100 registros. No se modifican los prompts, las cuotas globales de AWS ni las dependencias. La seguridad del despliegue y el comportamiento de Nova frente a prompt injection requieren pruebas adicionales.
