# Despliegue de IncluIA en AWS

## Aplicación en producción

https://18.222.188.48

## Requisitos

- Amazon EC2 con Ubuntu y arquitectura x86_64.
- Docker, Docker Compose y Buildx.
- Nginx y Certbot 5.4 o superior.
- Rol IAM con permisos para Bedrock, Polly y DynamoDB.
- Tabla DynamoDB incluia con claves pk y sk de tipo String.
- Región AWS us-east-2.
- Puertos HTTP 80 y HTTPS 443 habilitados.
- Puerto SSH restringido a direcciones autorizadas.

## Configuración inicial

En una instalación nueva, copiar la plantilla de variables
deploy/production.env.example a Backend/.env.

Generar un secreto de sesión seguro mediante:

    openssl rand -hex 32

Reemplazar el marcador SESSION_SECRET por el secreto generado.
No reemplazar el secreto de una instalación existente.

Si se utiliza otra IP pública, actualizar la configuración
de CORS, Nginx, Certbot y la URL del frontend.

## Despliegue del backend

Desde la raíz del proyecto en Ubuntu:

    chmod 600 Backend/.env
    sudo docker compose -f compose.production.yml build
    sudo docker compose -f compose.production.yml up -d

El modelo Faster Whisper base se descarga durante
la construcción de la imagen Docker.

## Verificación del backend

    sudo docker compose -f compose.production.yml ps
    curl http://127.0.0.1:8000/health
    curl http://127.0.0.1:8000/ready

## Compilación del frontend

    sudo docker run --rm \
      --user "$(id -u):$(id -g)" \
      -e HOME=/tmp \
      -e VITE_API_BASE_URL=https://18.222.188.48 \
      -e VITE_API_TIMEOUT=120000 \
      -v "$PWD/Frontend:/app" \
      -w /app \
      node:22-bookworm-slim \
      sh -c 'npm ci && npm run build'

## Publicación del frontend

    sudo mkdir -p /var/www/incluia
    sudo mkdir -p /var/www/certbot
    sudo cp -a Frontend/dist/. /var/www/incluia/
    sudo chmod -R a+rX /var/www/incluia

## HTTPS

Instalar Nginx y Certbot.

Antes de instalar la configuración HTTPS definitiva,
habilitar temporalmente HTTP en Nginx y servir la ruta
/.well-known/acme-challenge/ desde /var/www/certbot.

Obtener el certificado:

    sudo /snap/bin/certbot certonly \
      --preferred-profile shortlived \
      --webroot \
      --webroot-path /var/www/certbot \
      --ip-address 18.222.188.48 \
      --cert-name incluia-ip

## Configuración definitiva de Nginx

    sudo cp deploy/nginx.conf /etc/nginx/sites-available/incluia
    sudo ln -sfn /etc/nginx/sites-available/incluia /etc/nginx/sites-enabled/incluia
    sudo rm -f /etc/nginx/sites-enabled/default
    sudo nginx -t && sudo systemctl reload nginx

## Renovación automática del certificado

    sudo mkdir -p /etc/letsencrypt/renewal-hooks/deploy
    sudo install -m 755 deploy/reload-nginx.sh /etc/letsencrypt/renewal-hooks/deploy/reload-nginx.sh
    sudo /snap/bin/certbot renew --dry-run --run-deploy-hooks

## Seguridad y mantenimiento

- No publicar archivos .env, claves PEM ni credenciales.
- Utilizar roles IAM en lugar de claves AWS permanentes.
- Supervisar los créditos y el consumo de AWS.
- Mantener EC2 activo mientras se necesite la aplicación.
- Utilizar datos ficticios durante las demostraciones.
- Los límites de peticiones no garantizan un tope de gastos.

## Equipo

HollowDevs - Hackatón Código Facilito 2026, Reto 3.