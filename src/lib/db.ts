import type {
  Category,
  Expense,
  Household,
  HouseholdMember,
  Invite,
  MemberRole,
  Subcategory,
} from '../types';
import { supabase } from './supabase';

export interface HouseholdSnapshot {
  members: HouseholdMember[];
  invites: Invite[];
  categories: Category[];
  subcategories: Subcategory[];
  expenses: Expense[];
}

function normalizeExpense(row: Record<string, unknown>): Expense {
  return {
    id: String(row.id),
    household_id: String(row.household_id),
    amount: Number(row.amount),
    category_id: row.category_id ? String(row.category_id) : '',
    subcategory_id: row.subcategory_id ? String(row.subcategory_id) : null,
    member_id: row.member_id ? String(row.member_id) : '',
    note: String(row.note ?? ''),
    spent_at: String(row.spent_at),
    created_at: String(row.created_at),
  };
}

export async function acceptPendingInvites(): Promise<number> {
  const { data, error } = await supabase.rpc('accept_pending_invites');
  if (error) {
    console.warn('accept_pending_invites failed:', error.message);
    return 0;
  }
  return Number(data ?? 0);
}

export async function fetchUserHouseholds(): Promise<Household[]> {
  const { data, error } = await supabase
    .from('households')
    .select('*')
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data ?? []) as Household[];
}

export async function fetchHouseholdSnapshot(householdId: string): Promise<HouseholdSnapshot> {
  const [membersRes, invitesRes, categoriesRes, expensesRes] = await Promise.all([
    supabase
      .from('household_members')
      .select('*')
      .eq('household_id', householdId)
      .order('joined_at', { ascending: true }),
    supabase
      .from('invites')
      .select('*')
      .eq('household_id', householdId)
      .order('created_at', { ascending: false }),
    supabase
      .from('categories')
      .select('*')
      .eq('household_id', householdId)
      .order('sort_order', { ascending: true }),
    supabase
      .from('expenses')
      .select('*')
      .eq('household_id', householdId)
      .order('spent_at', { ascending: false })
      .order('created_at', { ascending: false }),
  ]);

  if (membersRes.error) throw membersRes.error;
  if (categoriesRes.error) throw categoriesRes.error;
  if (expensesRes.error) throw expensesRes.error;
  // Non-admins may receive an empty array for invites under RLS; ignore soft invite errors if any
  const invites = (invitesRes.data ?? []) as Invite[];

  const categories = (categoriesRes.data ?? []) as Category[];
  const catIds = categories.map((c) => c.id);

  let subcategories: Subcategory[] = [];
  if (catIds.length > 0) {
    const subRes = await supabase
      .from('subcategories')
      .select('*')
      .in('category_id', catIds)
      .order('sort_order', { ascending: true });
    if (subRes.error) throw subRes.error;
    subcategories = (subRes.data ?? []) as Subcategory[];
  }

  return {
    members: (membersRes.data ?? []) as HouseholdMember[],
    invites,
    categories,
    subcategories,
    expenses: (expensesRes.data ?? []).map((r) => normalizeExpense(r as Record<string, unknown>)),
  };
}

export async function createHousehold(name: string, currency = '₹'): Promise<string> {
  const { data, error } = await supabase.rpc('create_household_with_defaults', {
    p_name: name,
    p_currency: currency,
  });
  if (error) throw error;
  return String(data);
}

export async function renameHousehold(householdId: string, name: string): Promise<void> {
  const { error } = await supabase
    .from('households')
    .update({ name: name.trim() })
    .eq('id', householdId);
  if (error) throw error;
}

export async function createInvite(
  householdId: string,
  email: string,
  invitedBy: string,
): Promise<Invite> {
  const { data, error } = await supabase
    .from('invites')
    .insert({
      household_id: householdId,
      email: email.trim().toLowerCase(),
      invited_by: invitedBy,
      status: 'pending',
    })
    .select('*')
    .single();
  if (error) throw error;
  return data as Invite;
}

export async function revokeInvite(inviteId: string): Promise<void> {
  const { error } = await supabase.from('invites').delete().eq('id', inviteId);
  if (error) throw error;
}

export async function setMemberRole(memberId: string, role: MemberRole): Promise<void> {
  const { error } = await supabase
    .from('household_members')
    .update({ role })
    .eq('id', memberId);
  if (error) throw error;
}

export async function removeMember(memberId: string): Promise<void> {
  const { error } = await supabase.from('household_members').delete().eq('id', memberId);
  if (error) throw error;
}

export async function createCategory(
  householdId: string,
  name: string,
  icon: string,
  color: string,
  sortOrder: number,
): Promise<Category> {
  const { data, error } = await supabase
    .from('categories')
    .insert({
      household_id: householdId,
      name: name.trim(),
      icon,
      color,
      sort_order: sortOrder,
    })
    .select('*')
    .single();
  if (error) throw error;
  return data as Category;
}

export async function updateCategory(
  id: string,
  name: string,
  icon: string,
  color: string,
): Promise<void> {
  const { error } = await supabase
    .from('categories')
    .update({ name: name.trim(), icon, color })
    .eq('id', id);
  if (error) throw error;
}

export async function deleteCategory(id: string): Promise<void> {
  const { error } = await supabase.from('categories').delete().eq('id', id);
  if (error) throw error;
}

export async function createSubcategory(
  categoryId: string,
  name: string,
  sortOrder: number,
): Promise<Subcategory> {
  const { data, error } = await supabase
    .from('subcategories')
    .insert({
      category_id: categoryId,
      name: name.trim(),
      sort_order: sortOrder,
    })
    .select('*')
    .single();
  if (error) throw error;
  return data as Subcategory;
}

export async function updateSubcategory(id: string, name: string): Promise<void> {
  const { error } = await supabase
    .from('subcategories')
    .update({ name: name.trim() })
    .eq('id', id);
  if (error) throw error;
}

export async function deleteSubcategory(id: string): Promise<void> {
  const { error } = await supabase.from('subcategories').delete().eq('id', id);
  if (error) throw error;
}

export async function upsertExpense(payload: {
  id?: string;
  household_id: string;
  amount: number;
  category_id: string;
  subcategory_id: string | null;
  member_id: string;
  note: string;
  spent_at: string;
}): Promise<Expense> {
  const row = {
    household_id: payload.household_id,
    amount: payload.amount,
    category_id: payload.category_id || null,
    subcategory_id: payload.subcategory_id || null,
    member_id: payload.member_id || null,
    note: payload.note,
    spent_at: payload.spent_at,
  };

  if (payload.id) {
    const { data, error } = await supabase
      .from('expenses')
      .update(row)
      .eq('id', payload.id)
      .select('*')
      .single();
    if (error) throw error;
    return normalizeExpense(data as Record<string, unknown>);
  }

  const { data, error } = await supabase
    .from('expenses')
    .insert(row)
    .select('*')
    .single();
  if (error) throw error;
  return normalizeExpense(data as Record<string, unknown>);
}

export async function deleteExpense(id: string): Promise<void> {
  const { error } = await supabase.from('expenses').delete().eq('id', id);
  if (error) throw error;
}
