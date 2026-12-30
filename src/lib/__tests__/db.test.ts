import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createFakeSupabase, type FakeUser } from '../../test/fakeSupabase';

const userA: FakeUser = { id: 'user-a', email: 'arun@example.com', name: 'Arun' };
const userB: FakeUser = { id: 'user-b', email: 'priya@example.com', name: 'Priya' };
const userC: FakeUser = { id: 'user-c', email: 'stranger@example.com', name: 'Stranger' };

const fake = createFakeSupabase(userA);

vi.mock('../supabase', () => ({
  supabase: fake.client,
  isSupabaseConfigured: true,
}));

// Import after mocking ../supabase
const db = await import('../db');

describe('db layer (in-memory local DB + RLS)', () => {
  beforeEach(() => {
    fake.reset(userA);
  });

  it('creates a household with creator as admin and 5 default categories', async () => {
    const hid = await db.createHousehold('Our Home', '₹');
    const households = await db.fetchUserHouseholds();
    expect(households).toHaveLength(1);
    expect(households[0].name).toBe('Our Home');

    const snap = await db.fetchHouseholdSnapshot(hid);
    expect(snap.members).toHaveLength(1);
    expect(snap.members[0].role).toBe('admin');
    expect(snap.categories.map((c) => c.name)).toEqual([
      'Food',
      'Home',
      'Transport',
      'Health',
      'Shopping',
    ]);
    expect(snap.subcategories.length).toBeGreaterThanOrEqual(15);
  });

  it('isolates data from uninvited users (RLS)', async () => {
    const hid = await db.createHousehold('Private Home');
    const snapA = await db.fetchHouseholdSnapshot(hid);
    await db.upsertExpense({
      household_id: hid,
      amount: 900,
      category_id: snapA.categories[0].id,
      subcategory_id: null,
      member_id: snapA.members[0].id,
      note: 'Secret expense',
      spent_at: '2026-12-10',
    });

    fake.setUser(userC);
    const housesC = await db.fetchUserHouseholds();
    expect(housesC).toHaveLength(0);

    const snapC = await db.fetchHouseholdSnapshot(hid);
    expect(snapC.members).toHaveLength(0);
    expect(snapC.categories).toHaveLength(0);
    expect(snapC.expenses).toHaveLength(0);
  });

  it('auto-joins invited user as member and enforces admin permissions', async () => {
    const hid = await db.createHousehold('Shared Home');
    await db.createInvite(hid, 'PRIYA@example.com', userA.id);

    fake.setUser(userB);
    const accepted = await db.acceptPendingInvites();
    expect(accepted).toBe(1);

    const housesB = await db.fetchUserHouseholds();
    expect(housesB).toHaveLength(1);

    const snapB = await db.fetchHouseholdSnapshot(hid);
    const memberB = snapB.members.find((m) => m.user_id === userB.id)!;
    expect(memberB.role).toBe('member');

    // Member can log expenses and create categories
    const exp = await db.upsertExpense({
      household_id: hid,
      amount: 250,
      category_id: snapB.categories[0].id,
      subcategory_id: null,
      member_id: memberB.id,
      note: 'Snacks',
      spent_at: '2026-12-12',
    });
    expect(exp.amount).toBe(250);

    const cat = await db.createCategory(hid, 'Pets', 'paw', '#9A8AD1', 5);
    expect(cat.name).toBe('Pets');

    // Member cannot invite or promote
    await expect(db.createInvite(hid, 'someone@example.com', userB.id)).rejects.toMatchObject({
      message: expect.stringMatching(/admin/i),
    });
    await expect(db.setMemberRole(memberB.id, 'admin')).rejects.toMatchObject({
      message: expect.stringMatching(/admin/i),
    });
  });

  it('blocks demoting or removing the last remaining admin', async () => {
    const hid = await db.createHousehold('Admin Guard Home');
    const snap = await db.fetchHouseholdSnapshot(hid);
    const adminA = snap.members[0];

    await expect(db.setMemberRole(adminA.id, 'member')).rejects.toMatchObject({
      message: expect.stringMatching(/last remaining admin/i),
    });
    await expect(db.removeMember(adminA.id)).rejects.toMatchObject({
      message: expect.stringMatching(/last remaining admin/i),
    });

    // Once another user is promoted to admin, demoting A is allowed
    await db.createInvite(hid, userB.email, userA.id);
    fake.setUser(userB);
    await db.acceptPendingInvites();

    fake.setUser(userA);
    const updated = await db.fetchHouseholdSnapshot(hid);
    const memberB = updated.members.find((m) => m.user_id === userB.id)!;
    await db.setMemberRole(memberB.id, 'admin');
    await expect(db.setMemberRole(adminA.id, 'member')).resolves.toBeUndefined();
  });

  it('preserves historical expenses when a category is deleted', async () => {
    const hid = await db.createHousehold('Cascade Home');
    const snap = await db.fetchHouseholdSnapshot(hid);
    const food = snap.categories.find((c) => c.name === 'Food')!;
    const sub = snap.subcategories.find((s) => s.category_id === food.id)!;

    await db.upsertExpense({
      household_id: hid,
      amount: 1200,
      category_id: food.id,
      subcategory_id: sub.id,
      member_id: snap.members[0].id,
      note: 'Lunch',
      spent_at: '2026-12-15',
    });

    await db.deleteCategory(food.id);

    const after = await db.fetchHouseholdSnapshot(hid);
    expect(after.categories.some((c) => c.id === food.id)).toBe(false);
    expect(after.subcategories.some((s) => s.category_id === food.id)).toBe(false);
    expect(after.expenses).toHaveLength(1);
    expect(after.expenses[0].amount).toBe(1200);
    expect(after.expenses[0].category_id).toBe('');
  });

  it('renames a subcategory and keeps linked expenses intact', async () => {
    const hid = await db.createHousehold('Rename Sub Home');
    const snap = await db.fetchHouseholdSnapshot(hid);
    const food = snap.categories.find((c) => c.name === 'Food')!;
    const groceries = snap.subcategories.find(
      (s) => s.category_id === food.id && s.name === 'Groceries',
    )!;

    await db.upsertExpense({
      household_id: hid,
      amount: 800,
      category_id: food.id,
      subcategory_id: groceries.id,
      member_id: snap.members[0].id,
      note: 'Weekly veggies',
      spent_at: '2026-12-16',
    });

    await db.updateSubcategory(groceries.id, 'Fresh Groceries');

    const after = await db.fetchHouseholdSnapshot(hid);
    const renamed = after.subcategories.find((s) => s.id === groceries.id)!;
    expect(renamed.name).toBe('Fresh Groceries');
    expect(after.expenses[0].subcategory_id).toBe(groceries.id);
  });
});
