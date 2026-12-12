// ---------- Accesibilidad ----------
export type FontFamilyOption = 'inter' | 'atkinson';
export type VoiceLang = 'es-CO' | 'es-ES' | 'es-MX';

export interface AccessibilitySettings {
  fontScale: number; // 0.875 – 1.5
  highContrast: boolean;
  darkMode: boolean;
  voiceReading: boolean;
  speechRate: number; // 0.6 – 1.6
  fontFamily: FontFamilyOption;
  language: VoiceLang;
  reduceMotion: boolean;
  strongFocus: boolean;
}

// ---------- Conversaciones ----------
export type Role = 'user' | 'assistant';

export interface ChatAction {
  label: string;
  to: string; // ruta interna o URL externa
}

export interface ChatMessage {
  id: string;
  role: Role;
  content: string; // texto con formato ligero (listas, **negrita**, [enlaces](url))
  createdAt: string; // ISO
  image?: { name: string; thumb: string };
  actions?: ChatAction[];
  demo?: boolean; // respuesta generada por el modo de demostración
  error?: boolean;
}

export interface Conversation {
  id: string;
  backendId?: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messages: ChatMessage[];
  tramiteId?: string;
}

// ---------- Análisis de pantalla ----------
export type ElementKind = 'boton' | 'campo' | 'enlace' | 'menu' | 'texto' | 'imagen';

export interface AnalysisStep {
  title: string;
  detail: string;
  icon?: 'monitor' | 'file' | 'pointer' | 'form' | 'search' | 'alert';
}

export interface AnalysisResult {
  summary: string;
  steps: AnalysisStep[];
  elements: { label: string; kind: ElementKind; description?: string }[];
  nextAction: string;
  warnings?: string[];
  demo: boolean;
}

export interface AnalysisRound {
  id: string;
  createdAt: string;
  imageName: string;
  imageMeta: string;
  thumb: string;
  goal: string;
  result: AnalysisResult;
}

export interface AnalysisSession {
  id: string;
  title: string;
  goal: string;
  createdAt: string;
  updatedAt: string;
  status: ActivityStatus;
  rounds: AnalysisRound[];
}

// ---------- Lectura ----------
export interface ReadingSession {
  id: string;
  createdAt: string;
  updatedAt: string;
  original: string;
  result: string;
  mode: 'simplificar' | 'traducir' | 'escuchar';
}

// ---------- Trámites ----------
export type TramiteStatus = 'pendiente' | 'en_progreso' | 'completado';
export type TramiteIcon = 'medical' | 'graduation' | 'certificate' | 'document';
export type Difficulty = 'Baja' | 'Media' | 'Alta';

export interface TramiteStep {
  id?: string;
  title: string;
  short: string;
  explanation: string;
  tips?: string[];
  mock: 'portal' | 'login' | 'search' | 'form' | 'confirm' | 'download' | 'prepare';
}

export interface TramiteLogEntry {
  at: string;
  text: string;
}

export interface Tramite {
  id: string;
  name: string;
  shortName: string;
  institution: string;
  description: string;
  summary: string;
  icon: TramiteIcon;
  status: TramiteStatus;
  completedSteps: number;
  steps: TramiteStep[];
  estimatedTime: string;
  difficulty: Difficulty;
  requirements: string[];
  documents: { name: string; note: string }[];
  faqs: { q: string; a: string }[];
  officialUrl?: string;
  officialUrlVerified?: boolean;
  dataVerified: boolean; // false => requisitos/tiempos son ejemplos de demostración
  createdAt: string;
  updatedAt: string;
  deadline?: string;
  log: TramiteLogEntry[];
}

// ---------- Historial ----------
export type ActivityType = 'conversacion' | 'analisis' | 'tramite' | 'lectura';
export type ActivityStatus = 'completada' | 'en_seguimiento' | 'en_progreso' | 'pendiente';

export interface HistoryItem {
  key: string;
  id: string;
  type: ActivityType;
  title: string;
  subtitle: string;
  createdAt: string;
  updatedAt: string;
  durationMin?: number;
  status: ActivityStatus;
  summary: string;
  topics: string[];
  progress?: number;
  log: TramiteLogEntry[];
  messages: { role: Role; text: string; at: string }[];
  tramite?: Tramite;
}

// ---------- Servicios ----------
export interface ServiceResult<T> {
  data: T;
  demo: boolean;
}

export type BackendStatus = 'checking' | 'online' | 'offline' | 'demo';
