# Hackaton-codigofacilito-equipo-HollowDevs
IncluIA | Asistente de inclusión digital con Amazon Bedrock y Nova 2 Lite que guía a adultos mayores y personas con dificultades tecnológicas mediante capturas, instrucciones paso a paso y voz. Hackatón Código Facilito 2026, Reto 3. Equipo: Jhon Sebastián Medina Garzón, María Paula Salamanca Gómez y Julian Felipe Peralta Becerra.


## Aplicación desplegada

**Demo oficial:** https://18.222.188.48

IncluIA se encuentra desplegado en Amazon Web Services mediante Amazon EC2, Docker y Nginx, con acceso público mediante HTTPS.

## Funcionalidades principales

- Asistente conversacional con inteligencia artificial.
- Análisis multimodal de imágenes y capturas de pantalla.
- Orientación paso a paso para trámites digitales.
- Síntesis de voz mediante Amazon Polly.
- Reconocimiento de voz mediante Faster Whisper.
- Historial de conversaciones.
- Gestión de sesiones y privacidad.
- Accesibilidad visual y diseño responsive.
- Persistencia de datos mediante Amazon DynamoDB.

## Arquitectura de producción

Usuario → HTTPS → Nginx → React y FastAPI.

El backend utiliza una arquitectura hexagonal basada en dominio, aplicación, infraestructura y adaptadores.

## Tecnologías e infraestructura

| Tecnología | Responsabilidad |
|---|---|
| React y TypeScript | Interfaz de usuario. |
| FastAPI y Python | Backend y API REST. |
| Amazon Bedrock | Inteligencia artificial generativa. |
| Amazon Nova 2 Lite | Procesamiento multimodal. |
| Amazon Polly | Síntesis de voz. |
| Amazon DynamoDB | Persistencia de datos. |
| Amazon EC2 | Alojamiento en la nube. |
| AWS IAM | Gestión de permisos. |
| Amazon EBS | Almacenamiento cifrado. |
| Faster Whisper | Reconocimiento de voz. |
| Docker | Contenedorización del backend. |
| Nginx | Servidor web y proxy inverso. |
| Let's Encrypt | Certificados HTTPS. |

## Seguridad y pruebas

- 77 pruebas automatizadas del backend aprobadas.
- 24 pruebas automatizadas del frontend aprobadas.
- 101 pruebas automatizadas aprobadas en total antes del despliegue.
- Comunicación cifrada mediante HTTPS.
- Acceso a servicios AWS mediante roles IAM.
- Validación de archivos y datos de entrada.
- Límites de solicitudes.
- Protección de sesiones y conversaciones.
- Renovación automática del certificado HTTPS.
- Acceso verificado desde computador y celular.

## Despliegue reproducible

Los archivos de producción se encuentran en:

- Backend/Dockerfile.production
- compose.production.yml
- deploy/nginx.conf
- deploy/reload-nginx.sh
- deploy/production.env.example

Consulta la [guía de despliegue](deploy/README.md).

La aplicación funciona independientemente de los computadores de los integrantes del equipo.

## Frontend — IncluIA

El frontend de IncluIA está orientado al desarrollo de una interfaz web accesible, responsive y modular, aplicando principios de diseño UI/UX, buenas prácticas de ingeniería de software y estándares de calidad. Su arquitectura facilita la reutilización de componentes, el mantenimiento y la integración con servicios de inteligencia artificial mediante Amazon Web Services (AWS).

### Stack tecnológico

| Tecnología | Propósito |
|---|---|
| React | Desarrollo de interfaces mediante componentes. |
| TypeScript | Tipado estático y prevención de errores. |
| Vite | Desarrollo, compilación y optimización. |
| Tailwind CSS | Estilización y diseño responsive. |
| React Router DOM | Gestión de rutas y navegación. |
| Lucide React | Iconografía. |
| Framer Motion | Animaciones y transiciones. |
| Web Speech API | Síntesis y reconocimiento de voz. |
| LocalStorage | Persistencia de preferencias no sensibles. |
| FastAPI | Integración con el backend. |
| Amazon Bedrock | Integración con inteligencia artificial. |
| Amazon Nova 2 Lite | Modelo generativo multimodal. |

### Arquitectura

El frontend sigue una arquitectura modular basada en componentes y separación de responsabilidades, diferenciando la capa de presentación, gestión del estado, navegación, servicios y persistencia.

**Flujo de comunicación:**

Usuario → React → API REST → FastAPI → Amazon Bedrock → Amazon Nova 2 Lite.

La comunicación con AWS se realiza exclusivamente desde el backend, evitando la exposición de credenciales en el cliente.

### Estándares de calidad y buenas prácticas

| Estándar o metodología | Aplicación |
|---|---|
| ISO/IEC 25010:2023 | Calidad, mantenibilidad, fiabilidad y eficiencia del software. |
| WCAG 2.2 — Nivel AA | Accesibilidad web. |
| WAI-ARIA | Compatibilidad con tecnologías de asistencia. |
| OWASP | Seguridad y protección de información. |
| Clean Code | Código legible, organizado y mantenible. |
| SOLID | Separación de responsabilidades. |
| DRY | Reutilización y reducción de código duplicado. |
| KISS | Reducción de complejidad innecesaria. |
| Conventional Commits | Estandarización del control de versiones. |
| Semantic Versioning | Gestión de versiones del software. |
| Core Web Vitals | Evaluación del rendimiento web. |

Estos estándares constituyen referencias y objetivos de desarrollo, sujetos a validación mediante pruebas.

### Diseño UI/UX y accesibilidad

- Diseño centrado en el usuario (UCD).
- Diseño responsive y navegación intuitiva.
- Sistema visual consistente y componentes reutilizables.
- Modo oscuro y alto contraste.
- Ajuste del tamaño del texto.
- Lectura de contenido mediante voz.
- Navegación mediante teclado.
- HTML semántico y atributos ARIA.
- Retroalimentación visual y gestión de errores.
- Reducción de la carga cognitiva.

### Seguridad

- Separación entre frontend y backend.
- Validación de formularios y archivos.
- Prevención de vulnerabilidades XSS.
- Comunicación mediante HTTPS en producción.
- Protección de credenciales y variables sensibles.
- Minimización del almacenamiento de datos personales.
- Manejo controlado de errores y solicitudes HTTP.

### Instalación y ejecución

**Instalar dependencias:**

`npm ci`

**Configurar variables de entorno:**

Crear el archivo `.env` a partir de `.env.example`.

**Ejecutar en desarrollo:**

`npm run dev`

**Generar compilación de producción:**

`npm run build`

**Visualizar la compilación:**

`npm run preview`

### Rendimiento y aseguramiento de calidad

| Indicador | Objetivo |
|---|---:|
| Lighthouse Performance | ≥ 90 |
| Lighthouse Accessibility | ≥ 95 |
| Lighthouse Best Practices | ≥ 90 |
| Largest Contentful Paint (LCP) | ≤ 2,5 s |
| Interaction to Next Paint (INP) | ≤ 200 ms |
| Cumulative Layout Shift (CLS) | ≤ 0,1 |
| Defectos críticos abiertos | 0 |

Se contempla la ejecución de pruebas funcionales, de integración, accesibilidad, compatibilidad y rendimiento para verificar la calidad del frontend antes de su despliegue.

### Despliegue

La aplicación está orientada a su despliegue en Amazon Web Services mediante Amazon EC2, Nginx y la compilación de producción generada por Vite, con integración al backend FastAPI y los servicios de Amazon Bedrock.

### Referencias técnicas

- [ISO/IEC 25010:2023](https://www.iso.org/standard/78176.html)
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/)
- [OWASP](https://owasp.org/)
- [Core Web Vitals](https://web.dev/articles/vitals)
- [Conventional Commits](https://www.conventionalcommits.org/)
- [Semantic Versioning](https://semver.org/)
- [Amazon Bedrock](https://docs.aws.amazon.com/bedrock/)
