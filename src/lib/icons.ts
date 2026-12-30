import {
  Utensils,
  Home,
  Car,
  HeartPulse,
  ShoppingBag,
  Zap,
  Wifi,
  Coffee,
  Plane,
  GraduationCap,
  Smartphone,
  Gift,
  Dumbbell,
  Briefcase,
  Music,
  PawPrint,
  Wrench,
  Fuel,
  Baby,
  Receipt,
  type LucideIcon,
} from 'lucide-react';

export const CATEGORY_ICONS: { key: string; label: string; Icon: LucideIcon }[] = [
  { key: 'utensils', label: 'Food', Icon: Utensils },
  { key: 'home', label: 'Home', Icon: Home },
  { key: 'car', label: 'Transport', Icon: Car },
  { key: 'heart', label: 'Health', Icon: HeartPulse },
  { key: 'shopping-bag', label: 'Shopping', Icon: ShoppingBag },
  { key: 'coffee', label: 'Cafe', Icon: Coffee },
  { key: 'zap', label: 'Utilities', Icon: Zap },
  { key: 'wifi', label: 'Internet', Icon: Wifi },
  { key: 'fuel', label: 'Fuel', Icon: Fuel },
  { key: 'dumbbell', label: 'Fitness', Icon: Dumbbell },
  { key: 'smartphone', label: 'Phone', Icon: Smartphone },
  { key: 'graduation-cap', label: 'Education', Icon: GraduationCap },
  { key: 'plane', label: 'Travel', Icon: Plane },
  { key: 'gift', label: 'Gifts', Icon: Gift },
  { key: 'music', label: 'Fun', Icon: Music },
  { key: 'baby', label: 'Kids', Icon: Baby },
  { key: 'paw', label: 'Pets', Icon: PawPrint },
  { key: 'wrench', label: 'Repair', Icon: Wrench },
  { key: 'briefcase', label: 'Work', Icon: Briefcase },
  { key: 'receipt', label: 'Bills', Icon: Receipt },
];

export const COLOR_PALETTE = [
  '#f97316', // orange
  '#0ea5e9', // sky
  '#10b981', // emerald
  '#ef4444', // red
  '#8b5cf6', // violet
  '#ec4899', // pink
  '#f59e0b', // amber
  '#14b8a6', // teal
  '#6366f1', // indigo
  '#64748b', // slate
];

export function getCategoryIcon(key: string): LucideIcon {
  const found = CATEGORY_ICONS.find((item) => item.key === key);
  return found ? found.Icon : Receipt;
}
