import type { Tramite } from '../types';

/**
 * Trámites de DEMOSTRACIÓN.
 * Los requisitos, tiempos y pasos son ejemplos ilustrativos (dataVerified: false).
 * Deben validarse con cada entidad antes de presentarse como información oficial.
 */
export const buildDemoTramites = (now = Date.now()): Tramite[] => {
  const ago = (min: number) => new Date(now - min * 60_000).toISOString();
  const deadline = new Date(now + 45 * 86_400_000).toISOString();

  return [
    {
      id: 'cita-medica',
      name: 'Solicitud de cita médica',
      shortName: 'Solicitud de cita médica',
      institution: 'Tu entidad de salud (EPS)',
      description: 'Agenda tu cita en el centro de salud de forma guiada.',
      summary:
        'Solicita una cita de medicina general o de especialista en la página o aplicación de tu entidad de salud, con el acompañamiento de IncluIA.',
      icon: 'medical',
      status: 'en_progreso',
      completedSteps: 3,
      estimatedTime: '10 a 20 minutos',
      difficulty: 'Baja',
      dataVerified: false,
      requirements: [
        'Estar afiliado a una entidad de salud.',
        'Tener tu número de documento a la mano.',
        'Contar con acceso a internet.',
        'Tener un teléfono o correo de contacto.',
      ],
      documents: [
        { name: 'Documento de identidad', note: '(solo el número; no compartas fotos aquí)' },
        { name: 'Teléfono o correo de contacto', note: '(para recibir la confirmación)' },
      ],
      faqs: [
        { q: '¿La cita tiene algún costo?', a: 'Depende de tu entidad y de tu tipo de afiliación. Puede haber una cuota moderadora. Confírmalo en la página oficial.' },
        { q: '¿Qué hago si no hay citas disponibles?', a: 'Prueba otro día u otra sede. También puedes llamar a la línea de atención de tu entidad.' },
        { q: '¿Puedo cancelar la cita?', a: 'Sí. Normalmente hay una opción «Mis citas» o «Cancelar cita». Hazlo con tiempo para que otra persona la pueda usar.' },
      ],
      steps: [
        { title: 'Preparación', short: 'Ten a mano tu documento y tus datos de contacto.', mock: 'prepare', explanation: 'Antes de empezar, busca tu documento de identidad y ten cerca un lápiz para anotar la fecha y la hora de la cita.', tips: ['No necesitas compartir fotos de tus documentos.'] },
        { title: 'Ingresar al portal', short: 'Abre la página de tu entidad de salud.', mock: 'portal', explanation: 'Abre el navegador y entra a la página oficial de tu entidad de salud. Comprueba que la dirección sea la oficial antes de escribir datos.' },
        { title: 'Elegir especialidad', short: 'Selecciona Medicina general u otra.', mock: 'search', explanation: 'Busca el botón «Solicitar cita». Después elige la especialidad, por ejemplo «Medicina general».' },
        { title: 'Confirmar datos', short: 'Revisa tu nombre y tus datos de contacto.', mock: 'form', explanation: 'La página te mostrará tus datos. Léelos con calma. Si algo está mal, corrígelo antes de seguir.', tips: ['Los campos con asterisco (*) son obligatorios.'] },
        { title: 'Agendar la cita', short: 'Elige fecha y hora, y confirma.', mock: 'confirm', explanation: 'Elige la fecha y la hora que te queden mejor. Pulsa «Confirmar» y anota los datos de tu cita.' },
      ],
      createdAt: ago(60 * 26),
      updatedAt: ago(42),
      log: [
        { at: ago(60 * 26), text: 'Iniciaste el trámite con IncluIA.' },
        { at: ago(60 * 25), text: 'Paso 1 confirmado: Preparación.' },
        { at: ago(60 * 2), text: 'Paso 2 confirmado: Ingresar al portal.' },
        { at: ago(42), text: 'Paso 3 confirmado: Elegir especialidad.' },
      ],
    },
    {
      id: 'curso-sena',
      name: 'Inscripción a un curso del SENA',
      shortName: 'Inscripción a curso',
      institution: 'SENA – Servicio Nacional de Aprendizaje',
      description: 'Regístrate en un curso en línea de tu interés.',
      summary:
        'Realiza la inscripción a un curso virtual o presencial del SENA de forma guiada y sencilla, con el acompañamiento de IncluIA.',
      icon: 'graduation',
      status: 'en_progreso',
      completedSteps: 2,
      estimatedTime: '10 a 15 minutos',
      difficulty: 'Baja',
      dataVerified: false,
      officialUrl: 'https://www.sena.edu.co',
      officialUrlVerified: true,
      requirements: [
        'El trámite es gratuito.',
        'Ser mayor de 14 años.',
        'Contar con acceso a internet.',
        'Disponer de un correo electrónico.',
      ],
      documents: [
        { name: 'Cédula de ciudadanía', note: '(en formato digital o a la mano)' },
        { name: 'Correo electrónico activo', note: '(para la confirmación)' },
      ],
      faqs: [
        { q: '¿El trámite tiene algún costo?', a: 'Los cursos de formación del SENA suelen ser gratuitos. Confírmalo siempre en el portal oficial.' },
        { q: '¿Qué cursos puedo encontrar?', a: 'Hay cursos virtuales y presenciales de muchos temas: tecnología, cocina, idiomas, emprendimiento y más.' },
        { q: '¿Qué hago si no tengo correo?', a: 'Puedes crear uno gratis. Si quieres, el asistente te explica cómo hacerlo paso a paso.' },
      ],
      steps: [
        { title: 'Preparación', short: 'Revisa la información y requisitos.', mock: 'prepare', explanation: 'Ten a mano tu cédula y tu correo electrónico. Piensa qué tema te gustaría estudiar.' },
        { title: 'Inicio del trámite', short: 'Ingresar al portal y buscar el trámite.', mock: 'portal', explanation: 'Entra al portal oficial del SENA y busca la sección de cursos o de formación.' },
        { title: 'Buscar el curso', short: 'Encuentra el curso de tu interés.', mock: 'search', explanation: 'Escribe el tema en el buscador, por ejemplo «Excel» o «Cocina». Elige un curso y lee su descripción con calma.' },
        { title: 'Diligenciar formulario', short: 'Completa tus datos de inscripción.', mock: 'form', explanation: 'Llena el formulario campo por campo. Si una palabra no se entiende, pregúntale al asistente.', tips: ['Escribe tu correo dos veces si te lo piden, y revisa que sea igual.'] },
        { title: 'Confirmación', short: 'Verifica y finaliza la inscripción.', mock: 'confirm', explanation: 'Revisa el resumen y pulsa «Inscribirme» o «Confirmar». Guarda el comprobante que te muestre la página.' },
      ],
      createdAt: ago(60 * 24 * 3),
      updatedAt: ago(60 * 19 + 12),
      log: [
        { at: ago(60 * 24 * 3), text: 'Iniciaste el trámite con IncluIA.' },
        { at: ago(60 * 24 * 2), text: 'Paso 1 confirmado: Preparación.' },
        { at: ago(60 * 19 + 12), text: 'Paso 2 confirmado: Inicio del trámite.' },
      ],
    },
    {
      id: 'certificado-afiliacion',
      name: 'Descarga de certificado de afiliación',
      shortName: 'Descarga de certificado',
      institution: 'Tu entidad de salud (EPS)',
      description: 'Obtén tu certificado oficial en formato digital.',
      summary:
        'Descarga el certificado que demuestra tu afiliación al sistema de salud, en formato PDF, desde la página de tu entidad.',
      icon: 'certificate',
      status: 'pendiente',
      completedSteps: 0,
      estimatedTime: '5 a 10 minutos',
      difficulty: 'Baja',
      dataVerified: false,
      requirements: [
        'Estar afiliado a una entidad de salud.',
        'Tener acceso a internet.',
        'Tener usuario en la página de tu entidad (si la pide).',
      ],
      documents: [
        { name: 'Número de documento', note: '(solo lo escribirás en la página oficial)' },
        { name: 'Correo electrónico', note: '(si la entidad envía el certificado por correo)' },
      ],
      faqs: [
        { q: '¿Para qué sirve el certificado?', a: 'Sirve para demostrar que estás afiliado. A veces lo piden en trabajos, bancos o colegios.' },
        { q: '¿Tiene algún costo?', a: 'Normalmente se descarga gratis. Confírmalo en la página oficial de tu entidad.' },
        { q: '¿Dónde queda guardado el archivo?', a: 'Por lo general, en la carpeta «Descargas» de tu computador o teléfono.' },
      ],
      steps: [
        { title: 'Iniciar trámite', short: 'Abre la página de tu entidad de salud.', mock: 'portal', explanation: 'Entra a la página oficial de tu entidad de salud y busca la sección «Certificados» o «Consultas».' },
        { title: 'Identificarte', short: 'Escribe tu tipo y número de documento.', mock: 'login', explanation: 'Elige tu tipo de documento y escribe el número. Si te pide contraseña, escríbela solo en la página oficial, nunca aquí.', tips: ['IncluIA nunca te pedirá tu contraseña.'] },
        { title: 'Elegir el certificado', short: 'Selecciona «Certificado de afiliación».', mock: 'search', explanation: 'En la lista de certificados, elige «Certificado de afiliación».' },
        { title: 'Descargar', short: 'Pulsa «Descargar» y guarda el archivo.', mock: 'download', explanation: 'Pulsa el botón «Descargar» o «Generar PDF». Abre el archivo para comprobar que se ve bien.' },
      ],
      createdAt: ago(60 * 24 * 5),
      updatedAt: ago(60 * 24 * 5),
      deadline,
      log: [{ at: ago(60 * 24 * 5), text: 'Guardaste este trámite para hacerlo más tarde.' }],
    },
  ];
};
