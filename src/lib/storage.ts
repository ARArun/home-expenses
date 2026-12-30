import type {
  AppData,
  Category,
  Expense,
  Household,
  HouseholdMember,
  Invite,
  MemberRole,
  Subcategory,
} from '../types';
import { generateId, toISODate } from './format';

const STORAGE_KEY = 'home_expenses_v1_data';

export function createDefaultCategories(householdId: string): {
  categories: Category[];
  subcategories: Subcategory[];
} {
  const defs: { name: string; icon: string; color: string; subs: string[] }[] = [
    { name: 'Food', icon: 'utensils', color: '#f97316', subs: ['Groceries', 'Dining Out', 'Snacks'] },
    { name: 'Home', icon: 'home', color: '#0ea5e9', subs: ['Rent', 'Electricity', 'Water', 'Internet', 'Maintenance'] },
    { name: 'Transport', icon: 'car', color: '#10b981', subs: ['Fuel', 'Cab / Auto', 'Public Transit'] },
    { name: 'Health', icon: 'heart', color: '#ef4444', subs: ['Medicine', 'Doctor', 'Fitness'] },
    { name: 'Shopping', icon: 'shopping-bag', color: '#8b5cf6', subs: ['Clothing', 'Household Items', 'Other'] },
  ];

  const categories: Category[] = [];
  const subcategories: Subcategory[] = [];

  defs.forEach((def, idx) => {
    const catId = generateId();
    categories.push({
      id: catId,
      household_id: householdId,
      name: def.name,
      icon: def.icon,
      color: def.color,
      sort_order: idx,
    });
    def.subs.forEach((subName, sIdx) => {
      subcategories.push({
        id: generateId(),
        category_id: catId,
        name: subName,
        sort_order: sIdx,
      });
    });
  });

  return { categories, subcategories };
}

function buildSeedData(): AppData {
  const now = new Date();
  const nowIso = now.toISOString();
  const y = now.getFullYear();
  const m = now.getMonth();

  const dateInCurrentMonth = (daysAgo: number) => {
    const d = new Date(y, m, Math.max(1, now.getDate() - daysAgo));
    return toISODate(d);
  };
  const dateInMonth = (monthOffset: number, day: number) => {
    const d = new Date(y, m - monthOffset, day);
    return toISODate(d);
  };

  const user1Id = 'user-arun';
  const user2Id = 'user-priya';
  const user3Id = 'user-amma';

  const h1Id = 'household-home';
  const h2Id = 'household-parents';

  const households: Household[] = [
    {
      id: h1Id,
      name: 'Our Home',
      currency: '₹',
      created_by: user1Id,
      created_at: nowIso,
    },
    {
      id: h2Id,
      name: 'Parents House',
      currency: '₹',
      created_by: user1Id,
      created_at: nowIso,
    },
  ];

  const members: HouseholdMember[] = [
    {
      id: 'mem-1',
      household_id: h1Id,
      user_id: user1Id,
      display_name: 'Arun',
      email: 'arun@example.com',
      color: '#0ea5e9',
      role: 'admin',
      joined_at: nowIso,
    },
    {
      id: 'mem-2',
      household_id: h1Id,
      user_id: user2Id,
      display_name: 'Priya',
      email: 'priya@example.com',
      color: '#ec4899',
      role: 'member',
      joined_at: nowIso,
    },
    {
      id: 'mem-3',
      household_id: h1Id,
      user_id: user3Id,
      display_name: 'Amma',
      email: 'amma@example.com',
      color: '#10b981',
      role: 'member',
      joined_at: nowIso,
    },
    {
      id: 'mem-4',
      household_id: h2Id,
      user_id: user1Id,
      display_name: 'Arun',
      email: 'arun@example.com',
      color: '#0ea5e9',
      role: 'admin',
      joined_at: nowIso,
    },
    {
      id: 'mem-5',
      household_id: h2Id,
      user_id: user3Id,
      display_name: 'Amma',
      email: 'amma@example.com',
      color: '#10b981',
      role: 'admin',
      joined_at: nowIso,
    },
  ];

  const invites: Invite[] = [
    {
      id: 'inv-1',
      household_id: h1Id,
      email: 'appa@example.com',
      invited_by: user1Id,
      status: 'pending',
      created_at: nowIso,
    },
  ];

  const h1Cats = createDefaultCategories(h1Id);
  const h2Cats = createDefaultCategories(h2Id);

  const catId = (cats: Category[], name: string) => cats.find((c) => c.name === name)!.id;
  const subId = (subs: Subcategory[], parentId: string, name: string) =>
    subs.find((s) => s.category_id === parentId && s.name === name)?.id ?? null;

  const food = catId(h1Cats.categories, 'Food');
  const home = catId(h1Cats.categories, 'Home');
  const transport = catId(h1Cats.categories, 'Transport');
  const health = catId(h1Cats.categories, 'Health');
  const shopping = catId(h1Cats.categories, 'Shopping');

  const h2Food = catId(h2Cats.categories, 'Food');
  const h2Home = catId(h2Cats.categories, 'Home');

  const expenses: Expense[] = [
    {
      id: generateId(),
      household_id: h1Id,
      amount: 1450,
      category_id: food,
      subcategory_id: subId(h1Cats.subcategories, food, 'Groceries'),
      member_id: 'mem-2',
      note: 'Fresh vegetables & milk',
      spent_at: dateInCurrentMonth(0),
      created_at: nowIso,
    },
    {
      id: generateId(),
      household_id: h1Id,
      amount: 420,
      category_id: transport,
      subcategory_id: subId(h1Cats.subcategories, transport, 'Cab / Auto'),
      member_id: 'mem-1',
      note: 'Auto to railway station',
      spent_at: dateInCurrentMonth(0),
      created_at: nowIso,
    },
    {
      id: generateId(),
      household_id: h1Id,
      amount: 2180,
      category_id: food,
      subcategory_id: subId(h1Cats.subcategories, food, 'Dining Out'),
      member_id: 'mem-1',
      note: 'Family dinner',
      spent_at: dateInCurrentMonth(1),
      created_at: nowIso,
    },
    {
      id: generateId(),
      household_id: h1Id,
      amount: 890,
      category_id: health,
      subcategory_id: subId(h1Cats.subcategories, health, 'Medicine'),
      member_id: 'mem-3',
      note: 'Monthly pharmacy refill',
      spent_at: dateInCurrentMonth(2),
      created_at: nowIso,
    },
    {
      id: generateId(),
      household_id: h1Id,
      amount: 1200,
      category_id: home,
      subcategory_id: subId(h1Cats.subcategories, home, 'Internet'),
      member_id: 'mem-1',
      note: 'Broadband bill',
      spent_at: dateInCurrentMonth(4),
      created_at: nowIso,
    },
    {
      id: generateId(),
      household_id: h1Id,
      amount: 3200,
      category_id: transport,
      subcategory_id: subId(h1Cats.subcategories, transport, 'Fuel'),
      member_id: 'mem-1',
      note: 'Full tank petrol',
      spent_at: dateInCurrentMonth(5),
      created_at: nowIso,
    },
    {
      id: generateId(),
      household_id: h1Id,
      amount: 2450,
      category_id: home,
      subcategory_id: subId(h1Cats.subcategories, home, 'Electricity'),
      member_id: 'mem-2',
      note: 'EB bill',
      spent_at: dateInCurrentMonth(7),
      created_at: nowIso,
    },
    {
      id: generateId(),
      household_id: h1Id,
      amount: 1850,
      category_id: shopping,
      subcategory_id: subId(h1Cats.subcategories, shopping, 'Household Items'),
      member_id: 'mem-2',
      note: 'Kitchen containers & mats',
      spent_at: dateInCurrentMonth(9),
      created_at: nowIso,
    },
    {
      id: generateId(),
      household_id: h1Id,
      amount: 18000,
      category_id: home,
      subcategory_id: subId(h1Cats.subcategories, home, 'Rent'),
      member_id: 'mem-1',
      note: 'Monthly house rent',
      spent_at: dateInMonth(0, 1),
      created_at: nowIso,
    },
    // Previous months for Monthly chart comparison
    {
      id: generateId(),
      household_id: h1Id,
      amount: 18000,
      category_id: home,
      subcategory_id: subId(h1Cats.subcategories, home, 'Rent'),
      member_id: 'mem-1',
      note: 'Monthly house rent',
      spent_at: dateInMonth(1, 1),
      created_at: nowIso,
    },
    {
      id: generateId(),
      household_id: h1Id,
      amount: 6420,
      category_id: food,
      subcategory_id: subId(h1Cats.subcategories, food, 'Groceries'),
      member_id: 'mem-2',
      note: 'Monthly groceries',
      spent_at: dateInMonth(1, 12),
      created_at: nowIso,
    },
    {
      id: generateId(),
      household_id: h1Id,
      amount: 18000,
      category_id: home,
      subcategory_id: subId(h1Cats.subcategories, home, 'Rent'),
      member_id: 'mem-1',
      note: 'Monthly house rent',
      spent_at: dateInMonth(2, 1),
      created_at: nowIso,
    },
    {
      id: generateId(),
      household_id: h1Id,
      amount: 4950,
      category_id: shopping,
      subcategory_id: subId(h1Cats.subcategories, shopping, 'Clothing'),
      member_id: 'mem-3',
      note: 'Festival clothes',
      spent_at: dateInMonth(2, 18),
      created_at: nowIso,
    },
    // Second household sample data
    {
      id: generateId(),
      household_id: h2Id,
      amount: 1650,
      category_id: h2Home,
      subcategory_id: subId(h2Cats.subcategories, h2Home, 'Electricity'),
      member_id: 'mem-5',
      note: 'EB bill',
      spent_at: dateInCurrentMonth(2),
      created_at: nowIso,
    },
    {
      id: generateId(),
      household_id: h2Id,
      amount: 920,
      category_id: h2Food,
      subcategory_id: subId(h2Cats.subcategories, h2Food, 'Groceries'),
      member_id: 'mem-4',
      note: 'Rice & dals',
      spent_at: dateInCurrentMonth(4),
      created_at: nowIso,
    },
  ];

  return {
    current_user_id: user1Id,
    active_household_id: h1Id,
    households,
    members,
    invites,
    categories: [...h1Cats.categories, ...h2Cats.categories],
    subcategories: [...h1Cats.subcategories, ...h2Cats.subcategories],
    expenses,
  };
}

export function loadAppData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppData;
      if (parsed && Array.isArray(parsed.households) && parsed.households.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Fallback to seed data if storage is unavailable or corrupted
  }
  const seed = buildSeedData();
  saveAppData(seed);
  return seed;
}

export function saveAppData(data: AppData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors in restricted environments
  }
}

export function resetAppData(): AppData {
  const seed = buildSeedData();
  saveAppData(seed);
  return seed;
}

export function getMemberRoleLabel(role: MemberRole): string {
  return role === 'admin' ? 'Admin' : 'Member';
}
