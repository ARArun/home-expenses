export type MemberRole = 'admin' | 'member';
export type InviteStatus = 'pending' | 'accepted' | 'revoked';

export interface Household {
  id: string;
  name: string;
  currency: string;
  created_by: string;
  created_at: string;
}

export interface HouseholdMember {
  id: string;
  household_id: string;
  user_id: string;
  display_name: string;
  email: string;
  color: string;
  role: MemberRole;
  joined_at: string;
}

export interface Invite {
  id: string;
  household_id: string;
  email: string;
  invited_by: string;
  status: InviteStatus;
  created_at: string;
}

export interface Category {
  id: string;
  household_id: string;
  name: string;
  icon: string;
  color: string;
  sort_order: number;
}

export interface Subcategory {
  id: string;
  category_id: string;
  name: string;
  sort_order: number;
}

export interface Expense {
  id: string;
  household_id: string;
  amount: number;
  category_id: string;
  subcategory_id: string | null;
  member_id: string;
  note: string;
  spent_at: string; // YYYY-MM-DD
  created_at: string;
}

export interface AppData {
  current_user_id: string;
  active_household_id: string;
  households: Household[];
  members: HouseholdMember[];
  invites: Invite[];
  categories: Category[];
  subcategories: Subcategory[];
  expenses: Expense[];
}

export type MainTab = 'transactions' | 'stats' | 'settings';
export type TxViewTab = 'daily' | 'calendar' | 'monthly';
