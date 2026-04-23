import { ConflictSeverity, PolicyCategory } from '@/lib/types';

export const categoryLabelMap: Record<PolicyCategory, string> = {
  economy: '경제',
  balance: '밸런스',
  monetization: '머니타이제이션',
  ua: 'UA'
};

export const categoryColorMap: Record<PolicyCategory, string> = {
  economy: '#3B82F6',
  balance: '#22C55E',
  monetization: '#A855F7',
  ua: '#F97316'
};

export const severityColorMap: Record<ConflictSeverity, string> = {
  Critical: '#EF4444',
  Warning: '#F59E0B',
  Info: '#3B82F6'
};
