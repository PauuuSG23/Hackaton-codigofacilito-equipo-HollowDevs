/**
 * Motor del MODO DE DEMOSTRACIÓN.
 * Respuestas predefinidas por reglas sencillas, usadas solo cuando el backend no está conectado.
 * Todas las respuestas se marcan con `demo: true` y la interfaz lo indica de forma visible.
 * No son respuestas de un modelo de IA.
 */
import type { AnalysisResult, ChatAction } from '../types';

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const has = (text: string, ...words: string[]) => words.some((w) => text.includes(w));
const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');

export interface DemoChatReply {
  reply: string;
  actions?: ChatAction[];
}

export async function demoChat(message: string, hasImage: boolean): Promise<DemoChatReply> {
  await wait(900 + Math.random() * 600);
  const t = normalize(message);

  if (has(t, 'contrasena', 'clave', 'pin', 'codigo de seguridad', 'tarjeta', 'cvv', 'numero de cuenta')) {
    return {
      reply:
        '**Cuidado con tus datos privados.** 🔒\nNunca compartas contraseñas, claves, códigos de verificación ni datos de tarjetas, ni siquiera conmigo.\n- Escríbelos solo en la página oficial de tu entidad.\n- Si alguien te los pide por teléfono o mensaje, no los des.\n¿Quieres que te explique cómo reconocer una página oficial?',
    };
  }

  if (hasImage) {
    return {
      reply:
        'Recibí tu imagen. En el **modo de demostración** no puedo ver su contenido de verdad.\nPara que te explique qué hay en tu pantalla:\n1. Abre el apartado **Analizar pantalla**.\n2. Sube allí la misma captura.\n3. Cuando el servidor de IA esté conectado, te diré qué botón pulsar.\nRecuerda tapar tus datos personales antes de compartir una captura.',
      actions: [{ label: 'Ir a Analizar pantalla', to: '/analizar' }],
    };
  }

  if (has(t, 'cita', 'medic', 'doctor', 'eps', 'salud')) {
    return {
      reply:
        '¡Claro! Te acompaño a **solicitar tu cita médica**. Vamos con calma, un paso a la vez.\n1. Abre la página o la aplicación de tu entidad de salud.\n2. Busca el botón «Solicitar cita» o «Citas».\n3. Elige la especialidad (por ejemplo, Medicina general).\n4. Selecciona la fecha y la hora que prefieras.\n5. Revisa los datos y confirma tu cita.\nEmpecemos por el primero: ¿ya tienes la página abierta?',
      actions: [
        { label: 'Continuar trámite guiado', to: '/tramites/cita-medica/continuar' },
        { label: 'Analizar mi pantalla', to: '/analizar' },
      ],
    };
  }

  if (has(t, 'sena', 'curso', 'inscrip', 'estudiar')) {
    return {
      reply:
        'Te ayudo con la **inscripción a un curso del SENA**.\n1. Ten a mano tu documento de identidad y un correo electrónico activo.\n2. Entra al portal oficial: [sena.edu.co](https://www.sena.edu.co).\n3. Busca el curso que te interesa.\n4. Llena el formulario de inscripción.\n5. Confirma y guarda el comprobante.\nSi quieres, abrimos el trámite guiado y lo hacemos juntos.',
      actions: [
        { label: 'Ver detalles del trámite', to: '/tramites/curso-sena' },
        { label: 'Continuar paso a paso', to: '/tramites/curso-sena/continuar' },
      ],
    };
  }

  if (has(t, 'certificado', 'afiliacion', 'descargar')) {
    return {
      reply:
        'Vamos a **descargar tu certificado de afiliación**.\n1. Entra a la página de tu entidad de salud.\n2. Busca la opción «Certificados» o «Consultas».\n3. Elige «Certificado de afiliación».\n4. Pulsa «Descargar» y guarda el archivo.\n¿Te guío desde el primer paso?',
      actions: [{ label: 'Abrir trámite guiado', to: '/tramites/certificado-afiliacion/continuar' }],
    };
  }

  if (has(t, 'formulario', 'llenar', 'diligenciar', 'campo')) {
    return {
      reply:
        'Un formulario se llena **campo por campo**. Te dejo unos consejos:\n- Lee el nombre de cada casilla antes de escribir.\n- Los campos con asterisco (*) son obligatorios.\n- Si no entiendes una palabra, pégala en **Leer y comprender**.\n- Antes de enviar, revisa todo con calma.\n¿Quieres subir una captura del formulario para revisarlo juntos?',
      actions: [
        { label: 'Analizar el formulario', to: '/analizar' },
        { label: 'Leer y comprender', to: '/leer' },
      ],
    };
  }

  if (has(t, 'pantalla', 'captura', 'boton', 'no entiendo', 'que hago')) {
    return {
      reply:
        'Puedo ayudarte a entender lo que ves. La forma más fácil es:\n1. Toma una captura de tu pantalla.\n2. Ábrela en **Analizar pantalla**.\n3. Escribe qué quieres hacer.\nAsí te diré qué botón pulsar. Recuerda tapar tus datos personales antes.',
      actions: [{ label: 'Ir a Analizar pantalla', to: '/analizar' }],
    };
  }

  if (has(t, 'leer', 'voz', 'escuchar', 'texto')) {
    return {
      reply:
        'En **Leer y comprender** puedes pegar cualquier texto y escucharlo en voz alta, a la velocidad que prefieras. También puedes pedir una versión más sencilla.',
      actions: [{ label: 'Abrir Leer y comprender', to: '/leer' }],
    };
  }

  if (has(t, 'hola', 'buenos dias', 'buenas')) {
    return {
      reply:
        '¡Hola! 😊 Estoy aquí para ayudarte. Puedes pedirme, por ejemplo:\n- «Quiero pedir una cita médica».\n- «No entiendo este formulario».\n- «¿Qué botón tengo que pulsar?».',
    };
  }

  if (has(t, 'gracias')) {
    return { reply: '¡Con mucho gusto! Si necesitas algo más, aquí estaré. Puedes escribirme o hablarme con el micrófono.' };
  }

  return {
    reply:
      'Entiendo. Para ayudarte mejor, cuéntame **qué quieres lograr** con una frase sencilla. Por ejemplo:\n- «Quiero solicitar una cita».\n- «Necesito descargar un certificado».\n- «No sé qué botón pulsar».\nEstoy en **modo de demostración**: mis respuestas son ejemplos predefinidos.',
    actions: [{ label: 'Ver mis trámites', to: '/tramites' }],
  };
}

export async function demoAnalyze(goal: string, meta: { width: number; height: number; name: string }, round: number): Promise<AnalysisResult> {
  await wait(1600 + Math.random() * 700);
  const g = goal.trim();
  const objetivo = g ? `«${g}»` : 'tu objetivo';
  return {
    demo: true,
    summary: `Ejemplo de demostración: no se ha analizado el contenido real de «${meta.name}» (${meta.width} × ${meta.height} px). Así se verá la explicación cuando el servidor de IA esté conectado.`,
    steps:
      round === 0
        ? [
            { icon: 'monitor', title: 'Ubica el nombre del sitio.', detail: 'Mira la parte de arriba de la pantalla: allí suele estar el nombre de la página o de la entidad.' },
            { icon: 'file', title: 'Identifica el botón principal.', detail: `Busca el botón más grande o de color más llamativo relacionado con ${objetivo}.` },
            { icon: 'pointer', title: 'Haz clic para continuar.', detail: 'Pulsa ese botón una sola vez y espera a que cargue la página siguiente.' },
          ]
        : [
            { icon: 'form', title: 'Revisa la nueva página.', detail: 'Lee el título para confirmar que estás en el lugar correcto.' },
            { icon: 'search', title: 'Busca los campos o las opciones.', detail: 'Si hay casillas para escribir, llénalas de una en una.' },
            { icon: 'pointer', title: 'Confirma antes de seguir.', detail: 'Pulsa «Continuar» o «Siguiente» solo cuando todo esté revisado.' },
          ],
    elements: [
      { label: 'Botón principal', kind: 'boton', description: 'Ejemplo: «Iniciar trámite» o «Continuar».' },
      { label: 'Menú superior', kind: 'menu', description: 'Ejemplo: Inicio · Trámites · Ayuda.' },
      { label: 'Campo de búsqueda', kind: 'campo', description: 'Ejemplo: para buscar un trámite por su nombre.' },
    ],
    nextAction:
      round === 0
        ? 'Ejemplo: haz clic en el botón principal de la página. Cuando lo hagas, pulsa «Continuar» y sube una nueva captura.'
        : 'Ejemplo: completa la información que te pidan y sube otra captura si tienes dudas.',
    warnings: ['Tapa o recorta tus datos personales antes de compartir una captura.'],
  };
}

const SIMPLE_WORDS: [RegExp, string][] = [
  [/\bdiligenciar\b/gi, 'llenar'],
  [/\bdiligencie\b/gi, 'llene'],
  [/\bradicar\b/gi, 'entregar'],
  [/\bradique\b/gi, 'entregue'],
  [/\befectuar\b/gi, 'hacer'],
  [/\brealizar\b/gi, 'hacer'],
  [/\bposteriormente\b/gi, 'después'],
  [/\bpreviamente\b/gi, 'antes'],
  [/\bprevio a\b/gi, 'antes de'],
  [/\ben virtud de\b/gi, 'por'],
  [/\bno obstante\b/gi, 'pero'],
  [/\bcon el fin de\b/gi, 'para'],
  [/\ba efectos de\b/gi, 'para'],
  [/\bdeberá\b/gi, 'debe'],
  [/\bdeberán\b/gi, 'deben'],
  [/\bfacilitar\b/gi, 'dar'],
  [/\badjuntar\b/gi, 'subir'],
  [/\bcumplimentar\b/gi, 'llenar'],
  [/\bsolicitante\b/gi, 'persona que lo pide'],
  [/\bplazo\b/gi, 'tiempo límite'],
];

/** Simplificación de demostración: reglas fijas (frases cortas + palabras más comunes). No es IA. */
export async function demoSimplify(text: string): Promise<string> {
  await wait(900);
  let t = text.replace(/\s+/g, ' ').replace(/\([^)]*\)/g, '').trim();
  SIMPLE_WORDS.forEach(([re, rep]) => {
    t = t.replace(re, rep);
  });
  const sentences = t
    .split(/(?<=[.!?;:])\s+/)
    .map((s) => s.replace(/[;:]$/, '.').trim())
    .filter((s) => s.length > 2);
  if (sentences.length === 0) return '';
  const items = sentences.map((s) => `- ${s.charAt(0).toUpperCase()}${s.slice(1)}`);
  return `**En pocas palabras:**\n${items.join('\n')}`;
}
