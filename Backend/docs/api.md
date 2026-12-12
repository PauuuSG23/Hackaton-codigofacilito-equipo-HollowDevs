# Contratos HTTP e integración provisional

Base: `http://localhost:8000`. La documentación interactiva se genera en `/docs`. Todos los recursos de usuario exigen `Authorization: Bearer <access_token>` salvo creación de sesión y catálogo. Los endpoints de estado no exigen sesión.

| Método y ruta | Entrada | Salida |
|---|---|---|
| GET /health | — | status |
| GET /ready, /api/status | — | status, dependencies |
| POST /api/sessions | — | session_id, access_token, expires_in |
| GET /api/sessions/me | — | sesión |
| POST /api/conversations | title | conversación |
| GET /api/conversations | limit, offset | items, total, limit, offset |
| GET /api/conversations/{id} | — | conversación y messages |
| DELETE /api/conversations/{id} | — | 204 |
| POST /api/chat | message, conversation_id opcional | response, message, conversation_id, simulated |
| POST /api/analizar | multipart: image, goal, conversation_id y procedure_id opcionales | status, id, analysis, simulated |
| GET /api/tramites/catalogo | — | items |
| POST /api/tramites | template_id o name, steps, requirements, documents; generate opcional | trámite |
| GET /api/tramites | limit, offset, status | items, total, limit, offset |
| GET /api/tramites/{id} | — | trámite |
| PATCH /api/tramites/{id} | name, institution, description | trámite |
| POST /api/tramites/{id}/continuar | — | trámite |
| POST /api/tramites/{id}/completar-paso | step_id | trámite |
| POST /api/tramites/{id}/finalizar | — | trámite |
| POST /api/tramites/{id}/cancelar | — | trámite |
| DELETE /api/tramites/{id} | — | 204 |
| GET /api/historial | limit, offset, status, type, date_from/date_to ISO UTC | items, total, limit, offset |
| GET /api/historial/{id} | — | actividad y resource |
| GET /api/historial/{id}/resumen | — | summary, simulated |
| DELETE /api/historial/{id} | — | 204 |
| POST /api/simplificar, /api/traducir, /api/resumir, /api/explicar | text, language, level | result, operation, simulated |

Errores: `{"error":{"code":"...","message":"...","request_id":"..."}}`. Un recurso de otra sesión retorna 404 para evitar revelar existencia. Las mutaciones de estado emplean confirmación por step_id y versión optimista.

## Mapeo provisional (archivos frontend no inspeccionados)

| Vista documentada o prevista | Endpoint | Estado |
|---|---|---|
| Asistente | /api/chat, /api/conversations | backend probado con FakeAI; integración no realizada |
| Captura | /api/analizar | contrato multipart; integración no realizada |
| Continuar trámite | /api/tramites/{id}/continuar y /completar-paso | integración no realizada |
| Detalles e historial | /api/tramites/{id}, /api/historial | integración no realizada |
| Lectura/comprensión | /api/simplificar, /api/traducir, /api/resumir | integración no realizada |

Configurar `VITE_API_BASE_URL=http://localhost:8000`. No exponer llaves AWS en variables VITE. Centralizar fetch, sesión y errores en un servicio frontend, después de auditar sus tipos y mecanismos actuales. Este proyecto no altera React. No guardar tokens persistentes en LocalStorage sin revisar XSS; para producción considerar cookies HttpOnly, SameSite y CSRF o un proveedor OIDC. Los cuerpos de entrada tienen esquemas Pydantic y la visión valida su salida; aún faltan modelos de respuesta explícitos para todos los endpoints.
