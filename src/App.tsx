import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import type { Session } from '@supabase/supabase-js';
import {
  ReceiptText,
  PieChart,
  Settings as SettingsIcon,
  Plus,
  Loader2,
  LogOut,
  RefreshCw,
} from 'lucide-react';
import type {
  Category,
  Expense,
  Household,
  HouseholdMember,
  Invite,
  MainTab,
  MemberRole,
  Subcategory,
} from './types';
import { supabase } from './lib/supabase';
import * as db from './lib/db';
import { toISODate } from './lib/format';
import { AuthScreen } from './components/AuthScreen';
import { HouseholdSwitcher } from './components/HouseholdSwitcher';
import { TransactionsView } from './components/TransactionsView';
import { StatsView } from './components/StatsView';
import { SettingsView } from './components/SettingsView';
import { QuickEntryModal } from './components/QuickEntryModal';

const ACTIVE_HOUSEHOLD_KEY = 'home_expenses_active_household_id';

export function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [households, setHouseholds] = useState<Household[]>([]);
  const [activeHouseholdId, setActiveHouseholdId] = useState<string>(() => {
    try {
      return localStorage.getItem(ACTIVE_HOUSEHOLD_KEY) ?? '';
    } catch {
      return '';
    }
  });
  const [householdsLoading, setHouseholdsLoading] = useState(false);

  const [members, setMembers] = useState<HouseholdMember[]>([]);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [subcategories, setSubcategories] = useState<Subcategory[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [snapshotLoading, setSnapshotLoading] = useState(false);

  const [appError, setAppError] = useState<string | null>(null);
  const [newHouseholdName, setNewHouseholdName] = useState('');
  const [creatingFirst, setCreatingFirst] = useState(false);
  const [checkingInvites, setCheckingInvites] = useState(false);

  const [activeTab, setActiveTab] = useState<MainTab>('transactions');

  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [monthIndex, setMonthIndex] = useState(today.getMonth());

  const [entryOpen, setEntryOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [entryDefaultDate, setEntryDefaultDate] = useState<string | undefined>(undefined);

  const showError = useCallback((err: unknown) => {
    const msg =
      err instanceof Error
        ? err.message
        : err && typeof err === 'object' && 'message' in err
          ? String((err as { message: unknown }).message)
          : String(err);
    setAppError(msg);
    setTimeout(() => {
      setAppError((curr) => (curr === msg ? null : curr));
    }, 6000);
  }, []);

  // Persist last active household id locally
  useEffect(() => {
    if (!activeHouseholdId) return;
    try {
      localStorage.setItem(ACTIVE_HOUSEHOLD_KEY, activeHouseholdId);
    } catch {
      // Ignore storage errors
    }
  }, [activeHouseholdId]);

  // Listen to Supabase auth state
  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session ?? null);
      setAuthLoading(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setAuthLoading(false);
      if (!nextSession) {
        setHouseholds([]);
        setMembers([]);
        setInvites([]);
        setCategories([]);
        setSubcategories([]);
        setExpenses([]);
      }
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const loadHouseholds = useCallback(
    async (acceptInvitesFirst = false, preferredId?: string) => {
      if (!session?.user) return;
      setHouseholdsLoading(true);
      try {
        if (acceptInvitesFirst) {
          await db.acceptPendingInvites();
        }
        const list = await db.fetchUserHouseholds();
        setHouseholds(list);
        setActiveHouseholdId((prev) => {
          const target = preferredId ?? prev;
          if (target && list.some((h) => h.id === target)) return target;
          return list[0]?.id ?? '';
        });
      } catch (err) {
        showError(err);
      } finally {
        setHouseholdsLoading(false);
      }
    },
    [session?.user, showError],
  );

  // On login, accept pending invites & load households
  useEffect(() => {
    if (session?.user?.id) {
      loadHouseholds(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.user?.id]);

  const loadSnapshot = useCallback(
    async (hid: string, silent = false) => {
      if (!hid) return;
      if (!silent) setSnapshotLoading(true);
      try {
        const snap = await db.fetchHouseholdSnapshot(hid);
        setMembers(snap.members);
        setInvites(snap.invites);
        setCategories(snap.categories);
        setSubcategories(snap.subcategories);
        setExpenses(snap.expenses);
      } catch (err) {
        showError(err);
      } finally {
        if (!silent) setSnapshotLoading(false);
      }
    },
    [showError],
  );

  useEffect(() => {
    if (!session?.user || !activeHouseholdId) return;
    loadSnapshot(activeHouseholdId);
  }, [session?.user, activeHouseholdId, loadSnapshot]);

  // Debounced Realtime refetch for the active household
  const refetchTimerRef = useRef<number | null>(null);
  const scheduleSilentRefresh = useCallback(
    (hid: string) => {
      if (refetchTimerRef.current) window.clearTimeout(refetchTimerRef.current);
      refetchTimerRef.current = window.setTimeout(() => {
        loadSnapshot(hid, true);
      }, 200);
    },
    [loadSnapshot],
  );

  useEffect(() => {
    if (!session?.user || !activeHouseholdId) return;

    const channel = supabase
      .channel(`household:${activeHouseholdId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'expenses', filter: `household_id=eq.${activeHouseholdId}` },
        () => scheduleSilentRefresh(activeHouseholdId),
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'categories', filter: `household_id=eq.${activeHouseholdId}` },
        () => scheduleSilentRefresh(activeHouseholdId),
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'subcategories' },
        () => scheduleSilentRefresh(activeHouseholdId),
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'household_members',
          filter: `household_id=eq.${activeHouseholdId}`,
        },
        () => scheduleSilentRefresh(activeHouseholdId),
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'invites', filter: `household_id=eq.${activeHouseholdId}` },
        () => scheduleSilentRefresh(activeHouseholdId),
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'households', filter: `id=eq.${activeHouseholdId}` },
        () => loadHouseholds(false, activeHouseholdId),
      )
      .subscribe();

    return () => {
      if (refetchTimerRef.current) window.clearTimeout(refetchTimerRef.current);
      supabase.removeChannel(channel);
    };
  }, [session?.user, activeHouseholdId, scheduleSilentRefresh, loadHouseholds]);

  const activeHousehold = useMemo(
    () => households.find((h) => h.id === activeHouseholdId) ?? households[0] ?? null,
    [households, activeHouseholdId],
  );

  const currentMember = useMemo(
    () => members.find((m) => m.user_id === session?.user?.id) ?? members[0] ?? null,
    [members, session?.user?.id],
  );

  // Actions
  const handleSelectHousehold = (householdId: string) => {
    setActiveHouseholdId(householdId);
  };

  const handleCreateHousehold = async (name: string) => {
    try {
      const newId = await db.createHousehold(name, '₹');
      await loadHouseholds(false, newId);
    } catch (err) {
      showError(err);
    }
  };

  const handleSaveExpense = async (payload: {
    id?: string;
    amount: number;
    category_id: string;
    subcategory_id: string | null;
    member_id: string;
    note: string;
    spent_at: string;
  }) => {
    if (!activeHousehold) return;
    try {
      await db.upsertExpense({ ...payload, household_id: activeHousehold.id });
      await loadSnapshot(activeHousehold.id, true);
    } catch (err) {
      showError(err);
    }
  };

  const handleDeleteExpense = async (id: string) => {
    if (!activeHousehold) return;
    try {
      await db.deleteExpense(id);
      setExpenses((prev) => prev.filter((e) => e.id !== id));
    } catch (err) {
      showError(err);
    }
  };

  const handleRenameHousehold = async (name: string) => {
    if (!activeHousehold) return;
    try {
      await db.renameHousehold(activeHousehold.id, name);
      setHouseholds((prev) =>
        prev.map((h) => (h.id === activeHousehold.id ? { ...h, name } : h)),
      );
    } catch (err) {
      showError(err);
    }
  };

  const handleInviteEmail = async (email: string) => {
    if (!activeHousehold || !session?.user) return;
    try {
      const inv = await db.createInvite(activeHousehold.id, email, session.user.id);
      setInvites((prev) => [inv, ...prev]);
    } catch (err) {
      showError(err);
    }
  };

  const handleRevokeInvite = async (inviteId: string) => {
    try {
      await db.revokeInvite(inviteId);
      setInvites((prev) => prev.filter((i) => i.id !== inviteId));
    } catch (err) {
      showError(err);
    }
  };

  const handleToggleRole = async (memberId: string, nextRole: MemberRole) => {
    try {
      await db.setMemberRole(memberId, nextRole);
      setMembers((prev) => prev.map((m) => (m.id === memberId ? { ...m, role: nextRole } : m)));
    } catch (err) {
      showError(err);
    }
  };

  const handleRemoveMember = async (memberId: string) => {
    try {
      await db.removeMember(memberId);
      setMembers((prev) => prev.filter((m) => m.id !== memberId));
    } catch (err) {
      showError(err);
    }
  };

  const handleLeaveHousehold = async () => {
    if (!activeHousehold || !currentMember) return;
    try {
      await db.removeMember(currentMember.id);
      await loadHouseholds(false);
    } catch (err) {
      showError(err);
    }
  };

  const handleAddCategory = async (name: string, icon: string, color: string) => {
    if (!activeHousehold) return;
    try {
      const maxOrder = categories.reduce((m, c) => Math.max(m, c.sort_order), -1);
      const created = await db.createCategory(activeHousehold.id, name, icon, color, maxOrder + 1);
      setCategories((prev) => [...prev, created]);
    } catch (err) {
      showError(err);
    }
  };

  const handleUpdateCategory = async (id: string, name: string, icon: string, color: string) => {
    try {
      await db.updateCategory(id, name, icon, color);
      setCategories((prev) =>
        prev.map((c) => (c.id === id ? { ...c, name, icon, color } : c)),
      );
    } catch (err) {
      showError(err);
    }
  };

  const handleDeleteCategory = async (id: string) => {
    try {
      await db.deleteCategory(id);
      setCategories((prev) => prev.filter((c) => c.id !== id));
      setSubcategories((prev) => prev.filter((s) => s.category_id !== id));
    } catch (err) {
      showError(err);
    }
  };

  const handleAddSubcategory = async (categoryId: string, name: string) => {
    try {
      const siblings = subcategories.filter((s) => s.category_id === categoryId);
      const maxOrder = siblings.reduce((m, s) => Math.max(m, s.sort_order), -1);
      const created = await db.createSubcategory(categoryId, name, maxOrder + 1);
      setSubcategories((prev) => [...prev, created]);
    } catch (err) {
      showError(err);
    }
  };

  const handleUpdateSubcategory = async (id: string, name: string) => {
    try {
      await db.updateSubcategory(id, name);
      setSubcategories((prev) =>
        prev.map((s) => (s.id === id ? { ...s, name } : s)),
      );
    } catch (err) {
      showError(err);
    }
  };

  const handleDeleteSubcategory = async (id: string) => {
    try {
      await db.deleteSubcategory(id);
      setSubcategories((prev) => prev.filter((s) => s.id !== id));
      setExpenses((prev) =>
        prev.map((e) => (e.subcategory_id === id ? { ...e, subcategory_id: null } : e)),
      );
    } catch (err) {
      showError(err);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
  };

  const openNewExpense = (date?: string) => {
    setEditingExpense(null);
    setEntryDefaultDate(date ?? toISODate(new Date()));
    setEntryOpen(true);
  };

  const openEditExpense = (expense: Expense) => {
    setEditingExpense(expense);
    setEntryDefaultDate(expense.spent_at);
    setEntryOpen(true);
  };

  // Loading & Auth gates
  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-m3-bg text-m3-primary">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  if (!session) {
    return <AuthScreen />;
  }

  if (householdsLoading && households.length === 0) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-m3-bg text-m3-ink-muted">
        <Loader2 className="h-6 w-6 animate-spin text-m3-primary" />
        <p className="text-sm font-medium">Loading your households...</p>
      </div>
    );
  }

  // User signed in but has 0 households
  if (!activeHousehold) {
    const handleCreateFirst = async (e: React.FormEvent) => {
      e.preventDefault();
      const trimmed = newHouseholdName.trim();
      if (!trimmed) return;
      setCreatingFirst(true);
      await handleCreateHousehold(trimmed);
      setCreatingFirst(false);
    };

    const handleCheckInvites = async () => {
      setCheckingInvites(true);
      await loadHouseholds(true);
      setCheckingInvites(false);
    };

    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-m3-bg px-4 py-10 text-m3-ink">
        <div className="w-full max-w-sm rounded-[28px] border border-m3-outline bg-m3-surface p-7 shadow-sm">
          <div className="text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-[18px] bg-m3-primary-container text-2xl font-bold text-m3-on-primary-container">
              ₹
            </span>
            <h1 className="mt-4 text-xl font-bold tracking-tight text-m3-ink">
              Create your first household
            </h1>
            <p className="mt-1.5 text-xs text-m3-ink-muted">
              Signed in as <span className="font-semibold text-m3-ink">{session.user.email}</span>.
              You don&apos;t belong to any household yet.
            </p>
          </div>

          {appError && (
            <div className="mt-4 rounded-2xl bg-m3-error-container px-3 py-2 text-xs text-m3-error">
              {appError}
            </div>
          )}

          <form onSubmit={handleCreateFirst} className="mt-5 space-y-3">
            <input
              type="text"
              value={newHouseholdName}
              onChange={(e) => setNewHouseholdName(e.target.value)}
              placeholder="e.g., Our Home"
              className="w-full rounded-2xl border border-m3-outline bg-m3-surface-low px-4 py-2.5 text-sm outline-none focus:border-m3-primary focus:bg-m3-surface focus:ring-2 focus:ring-m3-primary/20"
            />
            <button
              type="submit"
              disabled={!newHouseholdName.trim() || creatingFirst}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-m3-primary py-2.5 text-sm font-semibold text-white transition hover:bg-m3-primary-hover disabled:opacity-50"
            >
              {creatingFirst && <Loader2 className="h-4 w-4 animate-spin" />}
              Create Household
            </button>
          </form>

          <div className="mt-5 flex items-center justify-between border-t border-m3-outline/70 pt-4 text-xs">
            <button
              type="button"
              onClick={handleCheckInvites}
              disabled={checkingInvites}
              className="inline-flex items-center gap-1.5 font-semibold text-m3-primary hover:text-m3-primary-hover disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${checkingInvites ? 'animate-spin' : ''}`} />
              Check for invites
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 font-semibold text-m3-ink-muted hover:text-m3-error"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          </div>
        </div>
      </div>
    );
  }

  const navItems: { id: MainTab; label: string; shortLabel: string; Icon: typeof ReceiptText }[] = [
    { id: 'transactions', label: 'Transactions', shortLabel: 'Trans.', Icon: ReceiptText },
    { id: 'stats', label: 'Stats', shortLabel: 'Stats', Icon: PieChart },
    { id: 'settings', label: 'Settings', shortLabel: 'Settings', Icon: SettingsIcon },
  ];

  return (
    <div className="min-h-screen bg-m3-bg text-m3-ink md:flex">
      {appError && (
        <div className="fixed left-1/2 top-4 z-50 max-w-sm -translate-x-1/2 rounded-full bg-m3-error px-5 py-2.5 text-center text-xs font-semibold text-white shadow-lg">
          {appError}
        </div>
      )}

      {/* Desktop Navigation Rail / Drawer */}
      <aside className="hidden w-68 shrink-0 flex-col border-r border-m3-outline bg-m3-surface-low/60 md:sticky md:top-0 md:flex md:h-screen">
        <div className="px-5 pb-4 pt-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-m3-primary-container text-lg font-bold text-m3-on-primary-container">
              ₹
            </span>
            <div>
              <h1 className="text-base font-bold leading-tight tracking-tight text-m3-ink">
                Home Expenses
              </h1>
              <p className="text-[11px] font-medium text-m3-primary">Live Sync · Cloud</p>
            </div>
          </div>

          <div className="mt-5">
            <HouseholdSwitcher
              households={households}
              activeHousehold={activeHousehold}
              onSelect={handleSelectHousehold}
              onCreate={handleCreateHousehold}
            />
          </div>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-2">
          {navItems.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`flex w-full items-center gap-3 rounded-full px-4 py-2.5 text-sm font-semibold transition ${
                  active
                    ? 'bg-m3-primary-container text-m3-on-primary-container'
                    : 'text-m3-ink-muted hover:bg-m3-surface-high/70 hover:text-m3-ink'
                }`}
              >
                <Icon className={`h-5 w-5 ${active ? 'text-m3-on-primary-container' : 'text-m3-ink-subtle'}`} />
                {label}
              </button>
            );
          })}
        </nav>

        <div className="p-4">
          <button
            type="button"
            onClick={() => openNewExpense()}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-m3-primary py-3 text-sm font-semibold text-white shadow-sm shadow-m3-primary/25 transition hover:bg-m3-primary-hover active:scale-[0.98]"
          >
            <Plus className="h-5 w-5" />
            Add Expense
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Header */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-m3-outline/80 bg-m3-bg/90 px-4 py-3 backdrop-blur-md md:hidden">
          <HouseholdSwitcher
            compact
            households={households}
            activeHousehold={activeHousehold}
            onSelect={handleSelectHousehold}
            onCreate={handleCreateHousehold}
          />
          <span className="shrink-0 rounded-full bg-m3-primary-container px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-m3-on-primary-container">
            Live
          </span>
        </header>

        <main className="mx-auto w-full max-w-4xl flex-1 px-4 pb-28 pt-4 md:px-8 md:pb-10 md:pt-8">
          <div className="mb-5 hidden items-center justify-between md:flex">
            <h2 className="text-2xl font-bold tracking-tight text-m3-ink">
              {navItems.find((n) => n.id === activeTab)?.label}
            </h2>
            <span className="rounded-full bg-m3-secondary-container px-3 py-1 text-xs font-semibold text-m3-on-secondary-container">
              {activeHousehold.name} · {members.length} member{members.length === 1 ? '' : 's'}
            </span>
          </div>

          {snapshotLoading ? (
            <div className="flex items-center justify-center py-20 text-m3-primary">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          ) : (
            <>
              {activeTab === 'transactions' && (
                <TransactionsView
                  currency={activeHousehold.currency}
                  year={year}
                  monthIndex={monthIndex}
                  expenses={expenses}
                  categories={categories}
                  subcategories={subcategories}
                  members={members}
                  onChangeMonth={(y, m) => {
                    setYear(y);
                    setMonthIndex(m);
                  }}
                  onEditExpense={openEditExpense}
                  onAddForDate={(date) => openNewExpense(date)}
                />
              )}

              {activeTab === 'stats' && (
                <StatsView
                  currency={activeHousehold.currency}
                  year={year}
                  monthIndex={monthIndex}
                  expenses={expenses}
                  categories={categories}
                  subcategories={subcategories}
                  members={members}
                  onChangeMonth={(y, m) => {
                    setYear(y);
                    setMonthIndex(m);
                  }}
                />
              )}

              {activeTab === 'settings' && currentMember && (
                <SettingsView
                  household={activeHousehold}
                  currentMember={currentMember}
                  members={members}
                  invites={invites}
                  categories={categories}
                  subcategories={subcategories}
                  expenses={expenses}
                  onRenameHousehold={handleRenameHousehold}
                  onInviteEmail={handleInviteEmail}
                  onRevokeInvite={handleRevokeInvite}
                  onToggleRole={handleToggleRole}
                  onRemoveMember={handleRemoveMember}
                  onLeaveHousehold={handleLeaveHousehold}
                  onAddCategory={handleAddCategory}
                  onUpdateCategory={handleUpdateCategory}
                  onDeleteCategory={handleDeleteCategory}
                  onAddSubcategory={handleAddSubcategory}
                  onUpdateSubcategory={handleUpdateSubcategory}
                  onDeleteSubcategory={handleDeleteSubcategory}
                  userEmail={session.user.email ?? currentMember.email}
                  onSignOut={handleSignOut}
                  canLeaveHousehold={households.length > 1}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Mobile Floating Action Button (Material 3 tonal rounded square) */}
      <button
        type="button"
        onClick={() => openNewExpense()}
        aria-label="Add expense"
        className="fab-safe-bottom fixed right-4 z-30 flex h-14 w-14 items-center justify-center rounded-[18px] bg-m3-primary-container text-m3-on-primary-container shadow-lg shadow-m3-ink/10 transition hover:bg-m3-primary hover:text-white active:scale-95 md:hidden"
      >
        <Plus className="h-7 w-7 stroke-[2.25]" />
      </button>

      {/* Mobile Material 3 Navigation Bar with pill indicator */}
      <nav className="safe-bottom fixed inset-x-0 bottom-0 z-30 grid grid-cols-3 border-t border-m3-outline bg-m3-surface-low/95 backdrop-blur-md md:hidden">
        {navItems.map(({ id, shortLabel, Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className="flex flex-col items-center gap-1 py-2 text-[11px] font-semibold transition"
            >
              <span
                className={`flex h-7 w-14 items-center justify-center rounded-full transition ${
                  active
                    ? 'bg-m3-primary-container text-m3-on-primary-container'
                    : 'text-m3-ink-muted'
                }`}
              >
                <Icon className="h-4.5 w-4.5" />
              </span>
              <span className={active ? 'text-m3-on-primary-container' : 'text-m3-ink-muted'}>
                {shortLabel}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Quick Entry Sheet / Modal */}
      <QuickEntryModal
        open={entryOpen}
        currency={activeHousehold.currency}
        categories={categories}
        subcategories={subcategories}
        members={members}
        defaultMemberId={currentMember?.id ?? ''}
        defaultDate={entryDefaultDate}
        editingExpense={editingExpense}
        onClose={() => setEntryOpen(false)}
        onSave={handleSaveExpense}
        onDelete={handleDeleteExpense}
      />
    </div>
  );
}
export default App;
