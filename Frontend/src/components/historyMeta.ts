import { FileText, ListChecks, Monitor, Volume2, type LucideIcon } from 'lucide-react';
import type { ActivityType } from '../types';

export const HISTORY_ICONS: Record<ActivityType, LucideIcon> = {
  conversacion: FileText,
  analisis: Monitor,
  tramite: ListChecks,
  lectura: Volume2,
};

export const TYPE_LABEL: Record<ActivityType, string> = {
  conversacion: 'Conversación',
  analisis: 'Análisis de pantalla',
  tramite: 'Trámite',
  lectura: 'Lectura',
};
