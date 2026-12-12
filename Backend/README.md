# IncluIA | Backend

Backend de referencia ejecutable para HollowDevs. Monolito modular con puertos y adaptadores. El núcleo no importa clientes AWS, HTTPX, FastAPI ni SQLAlchemy desde el dominio. No es una certificación de seguridad ni una versión lista para producción.

## Inicio local (Windows)

Desde la raíz del repositorio, en CMD:

```bat
cd Backend
py -3.13 -m venv .venv
.venv\Scripts\activate.bat
python -m pip install -r requirements.txt
copy .env.example .env
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

En PowerShell, los equivalentes de activación y copia son:

```powershell
.\.venv\Scripts\Activate.ps1
Copy-Item .env.example .env
```

Si la política de PowerShell impide activar el entorno, usa `\.venv\Scripts\python.exe` con la ruta relativa correcta (`.\.venv\Scripts\python.exe`) en lugar de `python`. En Linux: `python3.13 -m venv .venv; source .venv/bin/activate; pip install -r requirements.txt; cp .env.example .env`.

Edita `.env` y pega el secreto generado en `SESSION_SECRET`. Sin él, el secreto es efímero y los tokens dejan de funcionar al reiniciar. No subas `.env` a Git.

Instala [Ollama](https://ollama.com/download) y, cuando decidas descargar el modelo (aprox. 3.2 GB), ejecuta:

```text
ollama pull qwen2.5vl:3b
ollama list
```

Si el servicio no está iniciado, `ollama serve` en otra terminal. Mantén `AI_PROVIDER=ollama`, `DATABASE_PROVIDER=sqlite` y ejecuta:

```text
alembic upgrade head
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Visita http://localhost:8000/docs y http://localhost:8000/ready. En Swagger, envía `POST /api/sessions`, copia `access_token` y usa `Authorization: Bearer <token>` en los endpoints que exigen sesión (campo de cabecera de cada operación). Nunca compartas tokens.

Ejemplo de prueba local sin modelo (solo desarrollo): `.env` con `APP_ENV=development`, `AI_PROVIDER=fake`, `DATABASE_PROVIDER=sqlite`. Las respuestas son simuladas y no prueban calidad de IA.

## AWS

Configura `AI_PROVIDER=bedrock`, `AWS_REGION=us-east-1`, `BEDROCK_MODEL_ID=us.amazon.nova-2-lite-v1:0`. Usa credenciales de un perfil AWS CLI o un rol IAM. Verifica permisos `bedrock:InvokeModel` para el perfil y modelos de destino correspondientes. No ejecutes inferencias sin autorización de costos. El perfil de inferencia debe existir en la región y cuenta. Consulta [Nova 2 Lite](https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-amazon-nova-2-lite.html) y [Converse](https://docs.aws.amazon.com/nova/latest/nova2-userguide/using-converse-api.html).

Para combinar capacidades: `AI_PROVIDER=ollama`, `AI_VISION_PROVIDER=bedrock` (envía capturas a AWS); los overrides vacíos usan el proveedor general. `AI_STRUCTURED_PROVIDER` selecciona generación de planes; el análisis de capturas conserva el proveedor de visión para validar su propia salida estructurada. No hay fallback automático.

Para DynamoDB, crea explícitamente una tabla con claves `pk` y `sk` de tipo String. Cambia `DATABASE_PROVIDER=dynamodb` y configura el nombre y región. Ejemplo local (no crea recursos AWS):

```text
docker compose --profile dynamodb up -d dynamodb
aws dynamodb create-table --table-name incluia --attribute-definitions AttributeName=pk,AttributeType=S AttributeName=sk,AttributeType=S --key-schema AttributeName=pk,KeyType=HASH AttributeName=sk,KeyType=RANGE --billing-mode PAY_PER_REQUEST --endpoint-url http://localhost:8001 --region us-east-1
```

La AWS CLI necesita credenciales ficticias para DynamoDB Local. Configúralas solo en un perfil separado (`--profile local`) y nunca reutilices credenciales reales para pruebas locales. En `.env` usa `DYNAMODB_ENDPOINT_URL=http://localhost:8001` si el backend se ejecuta en el host; `http://dynamodb:8000` si está en Compose. Para AWS real deja el endpoint vacío. El cambio de motor NO migra registros. Conservar y migrar datos exige un procedimiento aparte.

## Docker

Con `.env` configurado: `docker compose up -d --build backend`. Ollama en Windows/Docker Desktop: se usa `host.docker.internal`. Si eliges el perfil `ollama`, descarga el modelo explícitamente en el contenedor y cambia `DOCKER_OLLAMA_URL=http://ollama:11434`. Para producción, revisa `docs/deployment.md` y `docs/security.md`.

## Pruebas

```text
pytest -q
pytest --cov=app --cov-report=term-missing --cov-fail-under=80
python -m compileall -q app
```

La suite no utiliza AWS real ni modelos locales. El registro real se incluye en `docs/test-results.txt`. Las versiones directas están fijadas en `requirements.txt`; `requirements-lock.txt` fija el conjunto transitivo observado en Linux/Python 3.13. Verifica instalaciones en Windows y dependencias condicionales. No se han ejecutado Ruff, Mypy, Docker ni CI remoto.

## Documentación

- [Arquitectura](docs/architecture.md)
- [API e integración](docs/api.md)
- [Proveedores](docs/providers.md)
- [Persistencia](docs/database.md)
- [Seguridad](docs/security.md)
- [Despliegue](docs/deployment.md)
- [Estado, pruebas y pendientes](docs/status.md)
