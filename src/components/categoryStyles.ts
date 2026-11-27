import { PIICategory } from '../engine/types';

export interface CategoryVisualStyle {
  dotColor: string;
  barColor: string;
  highlightOriginalClass: string;
  highlightSanitizedClass: string;
}

export const CATEGORY_VISUAL_STYLES: Record<PIICategory, CategoryVisualStyle> = {
  EMAIL: {
    dotColor: '#0D6E82',
    barColor: '#0D6E82',
    highlightOriginalClass:
      'bg-[#E6F4F7] text-[#0E272E] border-b border-[#0D6E82]',
    highlightSanitizedClass:
      'bg-[#D5EDF2] text-[#0E272E] border-b border-[#095666]',
  },
  INDIAN_PHONE: {
    dotColor: '#2563EB',
    barColor: '#3B82F6',
    highlightOriginalClass:
      'bg-[#EFF6FF] text-[#1E3A8A] border-b border-[#60A5FA]',
    highlightSanitizedClass:
      'bg-[#DBEAFE] text-[#1E3A8A] border-b border-[#2563EB]',
  },
  IP_ADDRESS: {
    dotColor: '#0F766E',
    barColor: '#14B8A6',
    highlightOriginalClass:
      'bg-[#ECFDF5] text-[#064E3B] border-b border-[#34D399]',
    highlightSanitizedClass:
      'bg-[#D1FAE5] text-[#064E3B] border-b border-[#059669]',
  },
  PAN: {
    dotColor: '#D97706',
    barColor: '#F5B749',
    highlightOriginalClass:
      'bg-[#FEF7E6] text-[#78350F] border-b border-[#F5B749]',
    highlightSanitizedClass:
      'bg-[#FDECC8] text-[#78350F] border-b border-[#D97706]',
  },
  AADHAAR: {
    dotColor: '#E11D48',
    barColor: '#F43F5E',
    highlightOriginalClass:
      'bg-[#FFF1F2] text-[#881337] border-b border-[#FDA4AF]',
    highlightSanitizedClass:
      'bg-[#FFE4E6] text-[#881337] border-b border-[#E11D48]',
  },
  CREDIT_CARD: {
    dotColor: '#4F46E5',
    barColor: '#6366F1',
    highlightOriginalClass:
      'bg-[#EEF2FF] text-[#312E81] border-b border-[#A5B4FC]',
    highlightSanitizedClass:
      'bg-[#E0E7FF] text-[#312E81] border-b border-[#4F46E5]',
  },
};
