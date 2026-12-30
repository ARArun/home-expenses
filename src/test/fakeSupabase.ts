import type {
  Category,
  Expense,
  Household,
  HouseholdMember,
  Invite,
  Subcategory,
} from '../types';

export interface FakeUser {
  id: string;
  email: string;
  name: string;
}

type Row = Record<string, unknown>;

interface Tables {
  households: Household[];
  household_members: HouseholdMember[];
  invites: Invite[];
  categories: Category[];
  subcategories: Subcategory[];
  expenses: Expense[];
}

type TableName = keyof Tables;

let seq = 1;
const nextId = (prefix: string) => `${prefix}-${seq++}`;

/**
 * In-memory fake Supabase database that mirrors the 6 public tables,
 * RLS isolation by active user, RPCs (`create_household_with_defaults`,
 * `accept_pending_invites`), and the last-admin guardrail trigger.
 * Never touches the network or production Supabase.
 */
export function createFakeSupabase(initialUser: FakeUser | null = null) {
  seq = 1;
  let currentUser: FakeUser | null = initialUser;

  const tables: Tables = {
    households: [],
    household_members: [],
    invites: [],
    categories: [],
    subcategories: [],
    expenses: [],
  };

  const isMember = (hid: string) =>
    Boolean(
      currentUser &&
        tables.household_members.some(
          (m) => m.household_id === hid && m.user_id === currentUser!.id,
        ),
    );

  const isAdmin = (hid: string) =>
    Boolean(
      currentUser &&
        tables.household_members.some(
          (m) => m.household_id === hid && m.user_id === currentUser!.id && m.role === 'admin',
        ),
    );

  const catHouseholdId = (cid: string) =>
    tables.categories.find((c) => c.id === cid)?.household_id ?? '';

  function filterReadable(table: TableName, rows: Row[]): Row[] {
    if (!currentUser) return [];
    switch (table) {
      case 'households':
        return rows.filter((r) => isMember(String(r.id)));
      case 'household_members':
      case 'categories':
      case 'expenses':
        return rows.filter((r) => isMember(String(r.household_id)));
      case 'subcategories':
        return rows.filter((r) => isMember(catHouseholdId(String(r.category_id))));
      case 'invites':
        return rows.filter(
          (r) =>
            isAdmin(String(r.household_id)) ||
            String(r.email).toLowerCase() === currentUser!.email.toLowerCase(),
        );
    }
  }

  function applyOp(
    table: TableName,
    op: 'select' | 'insert' | 'update' | 'delete',
    payload: unknown,
    filters: ((r: Row) => boolean)[],
    orders: { col: string; asc: boolean }[],
    single: boolean,
  ) {
    if (!currentUser) {
      return { data: null, error: { message: 'Not authenticated' } };
    }

    const store = tables[table] as unknown as Row[];

    if (op === 'select') {
      let result = filterReadable(table, store).filter((r) => filters.every((f) => f(r)));
      if (orders.length > 0) {
        result = [...result].sort((a, b) => {
          for (const o of orders) {
            const av = a[o.col];
            const bv = b[o.col];
            if (av === bv) continue;
            const cmp = String(av ?? '').localeCompare(String(bv ?? ''), undefined, {
              numeric: true,
            });
            return o.asc ? cmp : -cmp;
          }
          return 0;
        });
      }
      if (single) {
        return result[0]
          ? { data: result[0], error: null }
          : { data: null, error: { message: 'Row not found' } };
      }
      return { data: result, error: null };
    }

    if (op === 'insert') {
      const items = (Array.isArray(payload) ? payload : [payload]) as Row[];
      const inserted: Row[] = [];
      for (const raw of items) {
        // Basic RLS insert checks
        if (table === 'categories' || table === 'expenses') {
          if (!isMember(String(raw.household_id))) {
            return { data: null, error: { message: 'RLS violation: not a household member' } };
          }
        }
        if (table === 'subcategories') {
          if (!isMember(catHouseholdId(String(raw.category_id)))) {
            return { data: null, error: { message: 'RLS violation: not a household member' } };
          }
        }
        if (table === 'invites') {
          if (!isAdmin(String(raw.household_id))) {
            return { data: null, error: { message: 'RLS violation: admin required to invite' } };
          }
        }
        const row: Row = {
          id: raw.id ?? nextId(table.slice(0, 3)),
          created_at: raw.created_at ?? new Date().toISOString(),
          ...raw,
        };
        store.push(row);
        inserted.push(row);
      }
      return { data: single ? inserted[0] : inserted, error: null };
    }

    if (op === 'update') {
      const patch = payload as Row;
      const targets = store.filter((r) => filters.every((f) => f(r)));
      for (const row of targets) {
        if (table === 'households' && !isAdmin(String(row.id))) {
          return { data: null, error: { message: 'RLS violation: admin required' } };
        }
        if (table === 'household_members') {
          if (!isAdmin(String(row.household_id))) {
            return { data: null, error: { message: 'RLS violation: admin required' } };
          }
          if (row.role === 'admin' && patch.role && patch.role !== 'admin') {
            const otherAdmins = tables.household_members.filter(
              (m) =>
                m.household_id === String(row.household_id) &&
                m.role === 'admin' &&
                m.id !== String(row.id),
            );
            if (otherAdmins.length === 0) {
              return {
                data: null,
                error: { message: 'Cannot demote the last remaining admin of a household.' },
              };
            }
          }
        }
        if (
          (table === 'categories' || table === 'expenses') &&
          !isMember(String(row.household_id))
        ) {
          return { data: null, error: { message: 'RLS violation: not a household member' } };
        }
        if (table === 'subcategories' && !isMember(catHouseholdId(String(row.category_id)))) {
          return { data: null, error: { message: 'RLS violation: not a household member' } };
        }
        Object.assign(row, patch);
      }
      return { data: single ? targets[0] ?? null : targets, error: null };
    }

    if (op === 'delete') {
      const targets = store.filter((r) => filters.every((f) => f(r)));
      for (const row of targets) {
        if (table === 'household_members') {
          const isSelf = String(row.user_id) === currentUser.id;
          if (!isAdmin(String(row.household_id)) && !isSelf) {
            return { data: null, error: { message: 'RLS violation: cannot remove member' } };
          }
          if (row.role === 'admin') {
            const otherAdmins = tables.household_members.filter(
              (m) =>
                m.household_id === String(row.household_id) &&
                m.role === 'admin' &&
                m.id !== String(row.id),
            );
            if (otherAdmins.length === 0) {
              return {
                data: null,
                error: { message: 'Cannot remove the last remaining admin of a household.' },
              };
            }
          }
        }
        if (table === 'invites' && !isAdmin(String(row.household_id))) {
          return { data: null, error: { message: 'RLS violation: admin required' } };
        }
        if (
          (table === 'categories' || table === 'expenses') &&
          !isMember(String(row.household_id))
        ) {
          return { data: null, error: { message: 'RLS violation: not a household member' } };
        }
        if (table === 'subcategories' && !isMember(catHouseholdId(String(row.category_id)))) {
          return { data: null, error: { message: 'RLS violation: not a household member' } };
        }
      }

      const idsToDelete = new Set(targets.map((t) => t.id));
      const kept = store.filter((r) => !idsToDelete.has(r.id));
      (tables[table] as unknown as Row[]) = kept;

      // Emulate FK cascades / set nulls
      if (table === 'categories') {
        tables.subcategories = tables.subcategories.filter((s) => !idsToDelete.has(s.category_id));
        tables.expenses = tables.expenses.map((e) =>
          idsToDelete.has(e.category_id) ? { ...e, category_id: '' } : e,
        );
      }
      if (table === 'subcategories') {
        tables.expenses = tables.expenses.map((e) =>
          e.subcategory_id && idsToDelete.has(e.subcategory_id)
            ? { ...e, subcategory_id: null }
            : e,
        );
      }
      return { data: targets, error: null };
    }

    return { data: null, error: null };
  }

  function queryBuilder(table: TableName) {
    let op: 'select' | 'insert' | 'update' | 'delete' = 'select';
    let payload: unknown = null;
    const filters: ((r: Row) => boolean)[] = [];
    const orders: { col: string; asc: boolean }[] = [];
    let isSingle = false;

    const builder = {
      select(_cols?: string) {
        if (op === 'select') op = 'select';
        return builder;
      },
      insert(data: unknown) {
        op = 'insert';
        payload = data;
        return builder;
      },
      update(data: unknown) {
        op = 'update';
        payload = data;
        return builder;
      },
      delete() {
        op = 'delete';
        return builder;
      },
      eq(col: string, val: unknown) {
        filters.push((r) => r[col] === val);
        return builder;
      },
      in(col: string, vals: unknown[]) {
        const set = new Set(vals);
        filters.push((r) => set.has(r[col]));
        return builder;
      },
      order(col: string, opts?: { ascending?: boolean }) {
        orders.push({ col, asc: opts?.ascending !== false });
        return builder;
      },
      single() {
        isSingle = true;
        return builder;
      },
      then<TResult1 = unknown, TResult2 = never>(
        onfulfilled?: ((value: unknown) => TResult1 | PromiseLike<TResult1>) | null,
        onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
      ) {
        const res = applyOp(table, op, payload, filters, orders, isSingle);
        return Promise.resolve(res).then(onfulfilled, onrejected);
      },
    };
    return builder;
  }

  const client = {
    from: (table: TableName) => queryBuilder(table),
    rpc: async (fn: string, args: Record<string, unknown> = {}) => {
      if (!currentUser) {
        return { data: null, error: { message: 'Not authenticated' } };
      }

      if (fn === 'create_household_with_defaults') {
        const name = String(args.p_name ?? '').trim();
        if (!name) return { data: null, error: { message: 'Household name is required' } };
        const hid = nextId('hh');
        tables.households.push({
          id: hid,
          name,
          currency: String(args.p_currency ?? '₹'),
          created_by: currentUser.id,
          created_at: new Date().toISOString(),
        });
        tables.household_members.push({
          id: nextId('mem'),
          household_id: hid,
          user_id: currentUser.id,
          display_name: currentUser.name,
          email: currentUser.email.toLowerCase(),
          color: '#67A88C',
          role: 'admin',
          joined_at: new Date().toISOString(),
        });

        const defaults = [
          { name: 'Food', icon: 'utensils', color: '#E58E6B', subs: ['Groceries', 'Dining Out', 'Snacks'] },
          { name: 'Home', icon: 'home', color: '#6DA9CE', subs: ['Rent', 'Electricity', 'Water', 'Internet', 'Maintenance'] },
          { name: 'Transport', icon: 'car', color: '#67A88C', subs: ['Fuel', 'Cab / Auto', 'Public Transit'] },
          { name: 'Health', icon: 'heart', color: '#DE7D8C', subs: ['Medicine', 'Doctor', 'Fitness'] },
          { name: 'Shopping', icon: 'shopping-bag', color: '#9A8AD1', subs: ['Clothing', 'Household Items', 'Other'] },
        ];
        defaults.forEach((def, idx) => {
          const cid = nextId('cat');
          tables.categories.push({
            id: cid,
            household_id: hid,
            name: def.name,
            icon: def.icon,
            color: def.color,
            sort_order: idx,
          });
          def.subs.forEach((sName, sIdx) => {
            tables.subcategories.push({
              id: nextId('sub'),
              category_id: cid,
              name: sName,
              sort_order: sIdx,
            });
          });
        });

        return { data: hid, error: null };
      }

      if (fn === 'accept_pending_invites') {
        const email = currentUser.email.toLowerCase();
        let accepted = 0;
        for (const inv of tables.invites) {
          if (inv.email.toLowerCase() === email && inv.status === 'pending') {
            const exists = tables.household_members.some(
              (m) => m.household_id === inv.household_id && m.user_id === currentUser!.id,
            );
            if (!exists) {
              tables.household_members.push({
                id: nextId('mem'),
                household_id: inv.household_id,
                user_id: currentUser.id,
                display_name: currentUser.name,
                email,
                color: '#9A8AD1',
                role: 'member',
                joined_at: new Date().toISOString(),
              });
            }
            inv.status = 'accepted';
            accepted += 1;
          }
        }
        return { data: accepted, error: null };
      }

      return { data: null, error: { message: `Unknown RPC: ${fn}` } };
    },
    auth: {
      signInWithOAuth: async () => ({ data: {}, error: null }),
      signOut: async () => ({ error: null }),
      getSession: async () => ({ data: { session: null }, error: null }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
    },
  };

  return {
    client,
    tables,
    setUser(user: FakeUser | null) {
      currentUser = user;
    },
    reset(user: FakeUser | null = initialUser) {
      seq = 1;
      currentUser = user;
      tables.households = [];
      tables.household_members = [];
      tables.invites = [];
      tables.categories = [];
      tables.subcategories = [];
      tables.expenses = [];
    },
  };
}
