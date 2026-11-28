import React from 'react';
import {
  Briefcase,
  Building2,
  Car,
  Film,
  GraduationCap,
  HeartPulse,
  MoreHorizontal,
  PiggyBank,
  Plane,
  Receipt,
  ShoppingBag,
  ShoppingCart,
  TrendingUp,
  User,
  Utensils,
  Wallet,
} from 'lucide-react';
import { Category } from '../types/finance';

export interface CategoryMeta {
  color: string;
  shortLabel: string;
  bgClass: string;
  iconColorClass: string;
  Icon: React.ComponentType<{ className?: string }>;
}

export const CATEGORY_META: Record<Category, CategoryMeta> = {
  'Food & Dining': {
    color: '#16A34A',
    shortLabel: 'Food',
    bgClass: 'bg-[#FDF1D6] dark:bg-[#3A2E14]',
    iconColorClass: 'text-[#D97706] dark:text-[#FBBF24]',
    Icon: Utensils,
  },
  Groceries: {
    color: '#22C55E',
    shortLabel: 'Groceries',
    bgClass: 'bg-[#E6F4EA] dark:bg-[#173322]',
    iconColorClass: 'text-[#15803D] dark:text-[#4ADE80]',
    Icon: ShoppingCart,
  },
  Travel: {
    color: '#2563EB',
    shortLabel: 'Travel',
    bgClass: 'bg-[#E3EFFC] dark:bg-[#162944]',
    iconColorClass: 'text-[#2563EB] dark:text-[#60A5FA]',
    Icon: Plane,
  },
  Shopping: {
    color: '#F59E0B',
    shortLabel: 'Shopping',
    bgClass: 'bg-[#FEF3C7] dark:bg-[#3B2A10]',
    iconColorClass: 'text-[#D97706] dark:text-[#FBBF24]',
    Icon: ShoppingBag,
  },
  Bills: {
    color: '#7C3AED',
    shortLabel: 'Bills',
    bgClass: 'bg-[#EFE8FD] dark:bg-[#2A1D42]',
    iconColorClass: 'text-[#7C3AED] dark:text-[#A78BFA]',
    Icon: Receipt,
  },
  Education: {
    color: '#0EA5E9',
    shortLabel: 'Education',
    bgClass: 'bg-[#E0F2FE] dark:bg-[#123042]',
    iconColorClass: 'text-[#0284C7] dark:text-[#38BDF8]',
    Icon: GraduationCap,
  },
  Healthcare: {
    color: '#E11D48',
    shortLabel: 'Healthcare',
    bgClass: 'bg-[#FCE7EB] dark:bg-[#3F1620]',
    iconColorClass: 'text-[#E11D48] dark:text-[#FB7185]',
    Icon: HeartPulse,
  },
  Entertainment: {
    color: '#EC4899',
    shortLabel: 'Entertainment',
    bgClass: 'bg-[#FCE7F3] dark:bg-[#3D162C]',
    iconColorClass: 'text-[#DB2777] dark:text-[#F472B6]',
    Icon: Film,
  },
  Personal: {
    color: '#6366F1',
    shortLabel: 'Personal',
    bgClass: 'bg-[#E0E7FF] dark:bg-[#1E2346]',
    iconColorClass: 'text-[#4F46E5] dark:text-[#818CF8]',
    Icon: User,
  },
  Salary: {
    color: '#144E2D',
    shortLabel: 'Salary',
    bgClass: 'bg-[#E3F3E6] dark:bg-[#163322]',
    iconColorClass: 'text-[#144E2D] dark:text-[#4ADE80]',
    Icon: Wallet,
  },
  Freelance: {
    color: '#16A34A',
    shortLabel: 'Freelance',
    bgClass: 'bg-[#E3F3E6] dark:bg-[#163322]',
    iconColorClass: 'text-[#15803D] dark:text-[#4ADE80]',
    Icon: Briefcase,
  },
  Business: {
    color: '#0D9488',
    shortLabel: 'Business',
    bgClass: 'bg-[#CCFBF1] dark:bg-[#123532]',
    iconColorClass: 'text-[#0F766E] dark:text-[#2DD4BF]',
    Icon: Building2,
  },
  'Pocket Money': {
    color: '#F59E0B',
    shortLabel: 'Pocket Money',
    bgClass: 'bg-[#FEF3C7] dark:bg-[#3B2A10]',
    iconColorClass: 'text-[#D97706] dark:text-[#FBBF24]',
    Icon: PiggyBank,
  },
  Investments: {
    color: '#059669',
    shortLabel: 'Investments',
    bgClass: 'bg-[#D1FAE5] dark:bg-[#123828]',
    iconColorClass: 'text-[#059669] dark:text-[#34D399]',
    Icon: TrendingUp,
  },
  Other: {
    color: '#9CA3AF',
    shortLabel: 'Other',
    bgClass: 'bg-[#F1F3F0] dark:bg-[#232824]',
    iconColorClass: 'text-[#6B7280] dark:text-[#9CA3AF]',
    Icon: MoreHorizontal,
  },
};

export function getCategoryMeta(category: Category): CategoryMeta {
  return CATEGORY_META[category] || CATEGORY_META.Other;
}

export { Car };
