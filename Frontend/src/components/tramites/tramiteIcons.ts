import { BriefcaseMedical, FileBadge, FileText, GraduationCap, type LucideIcon } from 'lucide-react';
import type { TramiteIcon } from '../../types';

export const TRAMITE_ICONS: Record<TramiteIcon, LucideIcon> = {
  medical: BriefcaseMedical,
  graduation: GraduationCap,
  certificate: FileBadge,
  document: FileText,
};
