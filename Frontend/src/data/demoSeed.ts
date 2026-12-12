import type { AnalysisSession, Conversation, ReadingSession } from '../types';

/** Actividades ficticias de DEMOSTRACIÓN para poblar el asistente y el historial. */
export const buildDemoConversations = (now = Date.now()): Conversation[] => {
  const ago = (min: number) => new Date(now - min * 60_000).toISOString();
  return [
    {
      id: 'conv-formulario',
      title: 'Explicación de formulario',
      createdAt: ago(41),
      updatedAt: ago(35),
      messages: [
        { id: 'f1', role: 'user', content: 'No entiendo qué tengo que poner en «Tipo de vinculación» en este formulario.', createdAt: ago(41) },
        { id: 'f2', role: 'assistant', demo: true, createdAt: ago(40), content: '«Tipo de vinculación» pregunta **cómo estás afiliado**. Las opciones más comunes son:\n- **Cotizante:** pagas tu afiliación.\n- **Beneficiario:** te afilió un familiar.\nSi no estás seguro, revisa tu carné o tu certificado de afiliación.' },
        { id: 'f3', role: 'user', content: 'Soy beneficiario. ¿Y después?', createdAt: ago(37) },
        { id: 'f4', role: 'assistant', demo: true, createdAt: ago(35), content: 'Muy bien. Ahora:\n1. Elige «Beneficiario» en la lista.\n2. Revisa que tu nombre esté bien escrito.\n3. Pulsa «Enviar» al final de la página.\n¡Ya casi terminas!' },
      ],
    },
    {
      id: 'conv-cita',
      title: 'Ayuda con cita médica',
      createdAt: ago(120),
      updatedAt: ago(118),
      tramiteId: 'cita-medica',
      messages: [
        { id: 'c1', role: 'assistant', demo: true, createdAt: ago(120), content: '¡Hola! Soy tu asistente de IncluIA. 👋\nPuedo ayudarte a realizar trámites, entender lo que ves en la pantalla, completar formularios y resolver dudas. ¿Qué te gustaría hacer hoy?' },
        { id: 'c2', role: 'user', createdAt: ago(119), content: 'Quiero solicitar una cita médica en línea, pero no sé por dónde empezar.' },
        { id: 'c3', role: 'assistant', demo: true, createdAt: ago(119), content: '¡Claro! Te acompaño paso a paso para solicitar tu cita médica. 🩺\nPrimero, abre el sitio de tu entidad de salud. ¿Ya tienes la página abierta en tu pantalla?' },
        { id: 'c4', role: 'user', createdAt: ago(118), content: 'Sí, ya la tengo abierta.' },
        {
          id: 'c5', role: 'assistant', demo: true, createdAt: ago(118),
          content: '**¡Perfecto! Ahora, sigue estos pasos:**\n1. Haz clic en el botón «Solicitar cita».\n2. Elige la especialidad (por ejemplo, Medicina general).\n3. Selecciona la fecha y la hora que prefieras.\n4. Confirma tu cita.\n¿Quieres que te guíe con lo que ves en tu pantalla ahora?',
          actions: [{ label: 'Analizar mi pantalla', to: '/analizar' }, { label: 'Continuar trámite guiado', to: '/tramites/cita-medica/continuar' }],
        },
      ],
    },
    {
      id: 'conv-consulta',
      title: 'Consulta de trámite',
      createdAt: ago(60 * 24 * 4 + 200),
      updatedAt: ago(60 * 24 * 4 + 190),
      messages: [
        { id: 'q1', role: 'user', createdAt: ago(60 * 24 * 4 + 200), content: '¿Cómo sé si ya quedé inscrito en el curso?' },
        { id: 'q2', role: 'assistant', demo: true, createdAt: ago(60 * 24 * 4 + 190), content: 'Normalmente recibes un **correo de confirmación**. También puedes:\n1. Entrar al portal con tu usuario.\n2. Buscar «Mis inscripciones».\n3. Revisar el estado del curso.' },
      ],
    },
  ];
};

export const buildDemoAnalyses = (now = Date.now()): AnalysisSession[] => {
  const ago = (min: number) => new Date(now - min * 60_000).toISOString();
  return [
    {
      id: 'an-tramites',
      title: 'Análisis de una pantalla',
      goal: 'Quiero iniciar un trámite en línea',
      createdAt: ago(60 * 24 + 160),
      updatedAt: ago(60 * 24 + 151),
      status: 'completada',
      rounds: [
        {
          id: 'r1',
          createdAt: ago(60 * 24 + 160),
          imageName: 'tramites-en-linea.png',
          imageMeta: '1.2 MB · 1280 × 720',
          thumb: '',
          goal: 'Quiero iniciar un trámite en línea',
          result: {
            demo: true,
            summary: 'Ejemplo de demostración guardado en el historial.',
            steps: [
              { icon: 'monitor', title: 'Estás en el sitio «Trámites en línea».', detail: 'Es una página para realizar trámites por internet.' },
              { icon: 'file', title: 'Identifica el botón principal.', detail: 'El botón morado que dice «Iniciar trámite» te permite comenzar un nuevo trámite.' },
              { icon: 'pointer', title: 'Haz clic para continuar.', detail: 'Selecciona «Iniciar trámite» para comenzar.' },
            ],
            elements: [
              { label: 'Iniciar trámite', kind: 'boton' },
              { label: 'Consultar estado', kind: 'boton' },
              { label: 'Inicio · Trámites · Ayuda', kind: 'menu' },
            ],
            nextAction: 'Haz clic en el botón morado «Iniciar trámite», que está en el centro de la pantalla.',
          },
        },
      ],
    },
  ];
};

export const buildDemoReadings = (now = Date.now()): ReadingSession[] => {
  const ago = (min: number) => new Date(now - min * 60_000).toISOString();
  return [
    {
      id: 'rd-voz',
      createdAt: ago(60 * 24 + 60 * 3),
      updatedAt: ago(60 * 24 + 60 * 3 - 4),
      mode: 'escuchar',
      original:
        'Para efectuar la radicación de su solicitud deberá diligenciar el formulario único y adjuntar los soportes correspondientes previo al vencimiento del plazo establecido.',
      result:
        '**En pocas palabras:**\n- Para hacer la entrega de su pedido debe llenar el formulario único y subir los documentos antes de que se acabe el tiempo límite.',
    },
  ];
};
