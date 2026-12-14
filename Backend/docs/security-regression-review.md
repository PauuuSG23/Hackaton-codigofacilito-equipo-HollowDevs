# IncluIA — revisión de seguridad, fase 1

Base: commit `47b667f4db59fa6f1ecab1cd5d696cdb8357374c`.
Fecha: 13 de diciembre de 2026 (Colombia).
Alcance: revisión estática y pruebas locales sobre una copia del ZIP. No es una certificación ni una prueba de penetración del despliegue.

## Ejecución

Desde `Backend`, con su entorno virtual activo:

```powershell
python -m pytest -q tests/test_security_regression.py -rxX
python -m pytest -q -rxX
```

Las nuevas pruebas usan un proveedor de IA simulado, sesiones ficticias y repositorios de memoria o SQLite temporal. El fixture de voz sustituye Polly y Whisper por mocks. El caso de decodificación inválida usa PyAV real si está instalado, sin descargar ni cargar un modelo de Whisper.

Resultados de la ejecución local del revisor: 24 passed, 1 skipped, 2 xfailed para la nueva suite; 69 passed, 1 skipped, 2 xfailed para la suite completa. El entorno del revisor dispone de FastAPI 0.128.2 y Starlette 0.50.0, entre otras versiones anteriores; no reproduce el entorno actualizado del equipo. PyAV no está instalado en ese entorno, por lo que se omitió su prueba. Repetir con las dependencias actualizadas de IncluIA.

## Evidencias y alcance

- SEC-01/02/03: siete endpoints protegidos, firma manipulada, firma válida vencida y sesión inexistente. Respuesta esperada 401.
- SEC-04/05: dos sesiones distintas, lectura, modificación, eliminación, continuación de trámites, resumen de historial y referencias ajenas en análisis visual. Respuesta esperada 404; sin inferencia y sin modificaciones al recurso legítimo. Probado en memoria y SQLite temporal; DynamoDB no incluido.
- SEC-06/07: separación estructural entre instrucciones de sistema y solicitud directa/imagen. Esto NO verifica que Nova resista ataques reales.
- SEC-09: tratamiento de un identificador y título sintéticos con caracteres SQL como datos literales en SQLite. No es una auditoría exhaustiva de inyección.
- SEC-10/12: imagen inválida, MIME falso, dimensiones y tamaño superiores al límite, rechazo antes de la inferencia.
- SEC-11: audio vacío o tipo no admitido; prueba opcional de decodificación inválida con PyAV.
- SEC-13: límite por IP en una instancia; no garantiza control distribuido ni presupuesto global.
- SEC-14: CORS preflight de origen permitido y no permitido. CORS no sustituye autenticación.
- SEC-15: error inesperado con marcador ficticio; verificar mensaje genérico, identificador de solicitud y no-store.
- SEC-12 (XFAIL): `app/main.py`, el límite global de bytes se basa en Content-Length. Una solicitud JSON transmitida sin este encabezado y superior al límite recibió HTTP 200 en el entorno local. El límite debe aplicarse al cuerpo real, además de un límite en el proxy.
- SEC-17 (XFAIL): `app/application/services.py`, `Services.remove` elimina mensajes y actividades directamente relacionadas, pero no los análisis asociados a una conversación ni sus actividades. Se pudo recuperar una actividad de análisis después de borrar la conversación. Definir política de borrado, implementar cascada coherente y verificar también trámites.

Las dos marcas `xfail(strict=True, raises=KnownSecurityGap)` documentan fallos reproducidos. No son aprobaciones. Cuando se corrijan, aparecerá XPASS (fallo estricto) hasta retirar las marcas y conservar las pruebas como regresión. Cualquier otro fallo debe investigarse.

## Revisión estática adicional

- `app/application/services.py`, `Services.chat`: el resumen de una imagen, etiquetado como no confiable, se agrega al prompt de sistema. Mantener los datos no confiables separados de instrucciones privilegiadas y evaluar el comportamiento del modelo real.
- `app/main.py`: limitador en memoria por IP; no compartido entre procesos. `app/adapters/outbound/ai.py`: semáforo de Bedrock por instancia. `app/adapters/outbound/polly.py`: sin cuota global de voz. Definir límites por sesión e IP y una cuota global con control de gasto; no confundir alertas de presupuesto con un límite efectivo de inferencias.
- `Frontend/src/services/apiClient.ts`: token de sesión en localStorage. Revisar exposición a XSS y estrategia de sesión; no se ha demostrado un XSS.
- `app/infrastructure/config.py`: valida secreto y orígenes HTTPS de producción, pero Swagger sigue siendo configurable y activado por defecto. Revisar configuración de despliegue y secretos. No se realizó una auditoría exhaustiva de credenciales.

## Pruebas pendientes con el equipo

1. Repetir todas las pruebas con el entorno actualizado y realizar prueba real de dictado y reproducción.
2. Corregir SEC-12 y SEC-17. Retirar xfail solo tras confirmar el resultado esperado.
3. Probar Nova en entorno de desarrollo con datos ficticios: intento de cambiar reglas mediante texto, instrucciones de prueba dentro de una captura, seguimiento de una captura anterior y solicitud de un código de verificación ficticio. Comprobar que no pide credenciales, no sigue instrucciones no confiables y conserva una orientación útil. Un resultado favorable no garantiza resistencia a todos los ataques.
4. Completar pruebas de XSS en navegador, revocación de sesión, retención de datos, cuotas de consumo, instalación limpia y despliegue HTTPS.

No se modificó el código de producción en esta entrega.
