import type { Category, Expense, Household, HouseholdMember, Invite, Subcategory } from '../types';

export const mockHousehold: Household = {
  id: 'hh-1',
  name: 'Our Home',
  currency: '₹',
  created_by: 'u-1',
  created_at: '2026-12-01T00:00:00.000Z',
};

export const mockAdmin: HouseholdMember = {
  id: 'm-1',
  household_id: 'hh-1',
  user_id: 'u-1',
  display_name: 'Arun',
  email: 'arun@example.com',
  color: '#67A88C',
  role: 'admin',
  joined_at: '2026-12-01T00:00:00.000Z',
};

export const mockMember: HouseholdMember = {
  id: 'm-2',
  household_id: 'hh-1',
  user_id: 'u-2',
  display_name: 'Priya',
  email: 'priya@example.com',
  color: '#9A8AD1',
  role: 'member',
  joined_at: '2026-12-02T00:00:00.000Z',
};

export const mockMembers: HouseholdMember[] = [mockAdmin, mockMember];

export const mockCategories: Category[] = [
  { id: 'c-food', household_id: 'hh-1', name: 'Food', icon: 'utensils', color: '#E58E6B', sort_order: 0 },
  { id: 'c-home', household_id: 'hh-1', name: 'Home', icon: 'home', color: '#6DA9CE', sort_order: 1 },
];

export const mockSubcategories: Subcategory[] = [
  { id: 's-groc', category_id: 'c-food', name: 'Groceries', sort_order: 0 },
  { id: 's-dine', category_id: 'c-food', name: 'Dining Out', sort_order: 1 },
  { id: 's-rent', category_id: 'c-home', name: 'Rent', sort_order: 0 },
];

export const mockExpenses: Expense[] = [
  {
    id: 'e-1',
    household_id: 'hh-1',
    amount: 1450,
    category_id: 'c-food',
    subcategory_id: 's-groc',
    member_id: 'm-2',
    note: 'Fresh vegetables',
    spent_at: '2026-12-10',
    created_at: '2026-12-10T10:00:00.000Z',
  },
  {
    id: 'e-2',
    household_id: 'hh-1',
    amount: 18000,
    category_id: 'c-home',
    subcategory_id: 's-rent',
    member_id: 'm-1',
    note: 'Monthly rent',
    spent_at: '2026-12-01',
    created_at: '2026-12-01T09:00:00.000Z',
  },
];

export const mockInvites: Invite[] = [
  {
    id: 'inv-1',
    household_id: 'hh-1',
    email: 'amma@example.com',
    invited_by: 'u-1',
    status: 'pending',
    created_at: '2026-12-05T00:00:00.000Z',
  },
];
