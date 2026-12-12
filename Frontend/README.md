# IncluIA · Frontend

Plataforma de inclusión digital que ayuda a adultos mayores y a personas con dificultades tecnológicas a entender pantallas, realizar trámites y completar formularios con ayuda de IA.

React 18 · TypeScript · Vite · Tailwind CSS · React Router · Framer Motion · Lucide · Web Speech API · LocalStorage.

## Puesta en marcha

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # genera dist/ para desplegar (S3 + CloudFront, Amplify…)
npm run preview    # sirve dist/ en local
```

Copia `.env.example` a `.env` y configura el backend:

```
VITE_API_URL=https://api.tu-dominio.com   # vacío = modo demostración
VITE_API_TIMEOUT=30000
```

> **Despliegue como SPA:** configura el hosting para devolver `index.html` ante rutas desconocidas (en CloudFront, respuesta de error 403/404 → `/index.html` con código 200).

## Modo demostración

Si `VITE_API_URL` está vacío o `GET /health` falla, la app entra en **modo demostración**. Se nota siempre:

- Un aviso «Modo demostración» en la barra superior.
- Una etiqueta «Respuesta de demostración» en cada mensaje del asistente.
- Avisos en Analizar pantalla, Leer y comprender, Mis trámites e Historial.

En este modo:

| Función | Comportamiento sin backend |
|---|---|
| Asistente | Respuestas predefinidas por palabras clave (`services/demoEngine.ts`) |
| Analizar pantalla | Explicación **de ejemplo**, marcada como tal. Sí usa datos reales del archivo: nombre, peso y dimensiones |
| Simplificar | Reglas fijas: frases cortas y palabras más comunes. No es IA, y se indica |
| Traducir | No se simula: se avisa de que hace falta el servidor de IA |
| Trámites / historial | Datos ficticios guardados en LocalStorage |

## Contrato con el backend (FastAPI + Amazon Bedrock / Nova 2 Lite)

El navegador **nunca** llama a Bedrock ni contiene credenciales de AWS. Todas las llamadas pasan por `src/services/`.

| Método | Ruta | Cuerpo → Respuesta |
|---|---|---|
| GET | `/health` | → `{ status, model? }` |
| POST | `/api/chat` | `{ message, image?, tramite_id?, history:[{role,content}] }` → `{ reply, actions?:[{label,to}] }` |
| POST | `/api/analizar` | `{ image (dataURL), goal, context:[{goal,summary,nextAction}], language }` → `{ summary, steps:[{title,detail,icon?}], elements:[{label,kind,description?}], nextAction, warnings? }` |
| POST | `/api/simplificar` | `{ text, language }` → `{ text }` |
| POST | `/api/traducir` | `{ text, target }` → `{ text }` |
| GET | `/api/tramites` | → `Tramite[]` (ver `src/types`) |
| PATCH | `/api/tramites/{id}` | `{ completed_steps, status }` → `Tramite` |
| GET | `/api/historial` | → `HistoryItem[]` |

`reply` admite un formato ligero que se muestra sin `innerHTML`: `1.` listas numeradas, `-` viñetas, `**negrita**` y `[texto](url)`. Los errores se traducen a mensajes comprensibles (`services/apiClient.ts`). El backend debe permitir CORS desde el dominio del frontend.

## Estructura

```
src/
  assets/      ilustración de la pareja de adultos mayores (recortada del mockup)
  components/  ui/ (Button, Toggle, Modal, ConfirmDialog, Tabs, ProgressBar, HeroBanner…),
               layout/ (Sidebar, TopBar, ProfileModal), chat/, tramites/
  contexts/    Accesibilidad, Backend (health), AppData (LocalStorage), Toast
  data/        trámites y actividades de demostración
  hooks/       useSpeech, useSpeechRecognition, useChat, useHistoryItems…
  layouts/     AppLayout (barra lateral fija / menú desplegable en móvil)
  pages/       Inicio, Asistente, Analizar, Mis trámites, Especificación,
               Continuación guiada, Historial, Leer y comprender, Accesibilidad
  services/    cliente HTTP, servicios por endpoint y motor de demostración
  styles/      tokens.css (variables de diseño: claro, oscuro, alto contraste) + index.css
  types/ utils/
```

## Rutas

`/` · `/asistente` · `/analizar` · `/tramites` · `/tramites/:id` · `/tramites/:id/continuar` · `/historial` · `/leer` · `/accesibilidad`

## Accesibilidad

- Tamaño de letra (87,5 % a 150 %), modo oscuro, alto contraste, tipografía Atkinson Hyperlegible, reducción de animaciones e indicador de enfoque reforzado. Todo se guarda en LocalStorage y se aplica a toda la app.
- Lectura en voz alta con pausa, reanudación y velocidad ajustable. Dictado por voz cuando el navegador lo permite.
- Enlace «Saltar al contenido principal», foco gestionado al cambiar de página y en las ventanas modales, roles ARIA (switch, tabs, progressbar, dialog), objetivos táctiles de 44 px o más, y estados con icono y texto, no solo con color.

## Privacidad

IncluIA no pide contraseñas ni documentos. Avisa de que hay que tapar los datos personales antes de compartir capturas. Las imágenes completas solo se mantienen en memoria; en LocalStorage se guarda una miniatura reducida. Desde **Mi perfil** se puede borrar el historial, restablecer las preferencias o borrar todos los datos locales.

## Pendiente de verificar

Los requisitos, documentos, tiempos y pasos de los trámites son **ejemplos de demostración** (`dataVerified: false`) y se indican así en la interfaz. El único enlace oficial incluido es `https://www.sena.edu.co`. Confírmalo antes de publicar.
