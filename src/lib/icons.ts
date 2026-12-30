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
  '#E58E6B', // pastel peach
  '#6DA9CE', // pastel sky
  '#67A88C', // pastel sage
  '#DE7D8C', // pastel rose
  '#9A8AD1', // pastel lavender
  '#D986AC', // pastel blush
  '#D9B15F', // pastel butter
  '#5FA8A1', // pastel mint-teal
  '#7D91CC', // pastel periwinkle
  '#8C9692', // pastel eucalyptus
];

export function getCategoryIcon(key: string): LucideIcon {
  const found = CATEGORY_ICONS.find((item) => item.key === key);
  return found ? found.Icon : Receipt;
}
