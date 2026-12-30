import { useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight, Plus, Calendar as CalendarIcon, List, BarChart3 } from 'lucide-react';
import type { Category, Expense, HouseholdMember, Subcategory, TxViewTab } from '../types';
import {
  formatCompactAmount,
  formatINR,
  formatMonthYear,
  getMonthKey,
  getMonthName,
  getShortMonth,
  parseISODate,
  toISODate,
} from '../lib/format';
import { getCategoryIcon } from '../lib/icons';

interface Props {
  currency: string;
  year: number;
  monthIndex: number;
  expenses: Expense[];
  categories: Category[];
  subcategories: Subcategory[];
  members: HouseholdMember[];
  onChangeMonth: (year: number, monthIndex: number) => void;
  onEditExpense: (expense: Expense) => void;
  onAddForDate: (date: string) => void;
}

export function TransactionsView({
  currency,
  year,
  monthIndex,
  expenses,
  categories,
  subcategories,
  members,
  onChangeMonth,
  onEditExpense,
  onAddForDate,
}: Props) {
  const [viewTab, setViewTab] = useState<TxViewTab>('daily');
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  const subMap = useMemo(() => new Map(subcategories.map((s) => [s.id, s])), [subcategories]);
  const memMap = useMemo(() => new Map(members.map((m) => [m.id, m])), [members]);

  const monthKey = getMonthKey(year, monthIndex);
  const monthExpenses = useMemo(
    () =>
      expenses
        .filter((e) => e.spent_at.startsWith(monthKey))
        .sort((a, b) => b.spent_at.localeCompare(a.spent_at) || b.created_at.localeCompare(a.created_at)),
    [expenses, monthKey],
  );

  const monthTotal = useMemo(
    () => monthExpenses.reduce((sum, e) => sum + e.amount, 0),
    [monthExpenses],
  );

  const yearTotal = useMemo(() => {
    const prefix = `${year}-`;
    return expenses.filter((e) => e.spent_at.startsWith(prefix)).reduce((sum, e) => sum + e.amount, 0);
  }, [expenses, year]);

  // Daily groups
  const dailyGroups = useMemo(() => {
    const map = new Map<string, { date: string; total: number; items: Expense[] }>();
    monthExpenses.forEach((exp) => {
      const existing = map.get(exp.spent_at);
      if (existing) {
        existing.total += exp.amount;
        existing.items.push(exp);
      } else {
        map.set(exp.spent_at, { date: exp.spent_at, total: exp.amount, items: [exp] });
      }
    });
    return Array.from(map.values()).sort((a, b) => b.date.localeCompare(a.date));
  }, [monthExpenses]);

  // Calendar day totals
  const dayTotals = useMemo(() => {
    const map = new Map<string, number>();
    monthExpenses.forEach((e) => {
      map.set(e.spent_at, (map.get(e.spent_at) ?? 0) + e.amount);
    });
    return map;
  }, [monthExpenses]);

  // Monthly totals for selected year
  const monthlyTotals = useMemo(() => {
    const arr = Array(12).fill(0) as number[];
    const prefix = `${year}-`;
    expenses.forEach((e) => {
      if (e.spent_at.startsWith(prefix)) {
        const m = Number(e.spent_at.slice(5, 7)) - 1;
        if (m >= 0 && m < 12) arr[m] += e.amount;
      }
    });
    return arr;
  }, [expenses, year]);

  const maxMonthly = Math.max(...monthlyTotals, 1);

  const handlePrev = () => {
    if (viewTab === 'monthly') {
      onChangeMonth(year - 1, monthIndex);
      return;
    }
    if (monthIndex === 0) onChangeMonth(year - 1, 11);
    else onChangeMonth(year, monthIndex - 1);
    setSelectedDay(null);
  };

  const handleNext = () => {
    if (viewTab === 'monthly') {
      onChangeMonth(year + 1, monthIndex);
      return;
    }
    if (monthIndex === 11) onChangeMonth(year + 1, 0);
    else onChangeMonth(year, monthIndex + 1);
    setSelectedDay(null);
  };

  // Calendar grid cells
  const firstDayOfMonth = new Date(year, monthIndex, 1).getDay();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const todayISO = toISODate(new Date());

  const calendarCells: (number | null)[] = [];
  for (let i = 0; i < firstDayOfMonth; i++) calendarCells.push(null);
  for (let d = 1; d <= daysInMonth; d++) calendarCells.push(d);

  const selectedDayExpenses = selectedDay
    ? monthExpenses.filter((e) => e.spent_at === selectedDay)
    : [];

  return (
    <div className="space-y-4">
      {/* Month switcher & summary strip */}
      <div className="rounded-3xl bg-slate-900 p-4 text-white shadow-lg shadow-slate-900/10 sm:p-5">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white transition hover:bg-white/20"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          <div className="text-center">
            <p className="text-base font-bold tracking-tight sm:text-lg">
              {viewTab === 'monthly' ? year : formatMonthYear(year, monthIndex)}
            </p>
            <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
              {viewTab === 'monthly' ? 'Year Overview' : 'Total Spent'}
            </p>
          </div>

          <button
            type="button"
            onClick={handleNext}
            aria-label="Next"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white transition hover:bg-white/20"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-3 text-center">
          <p className="tabular-nums text-3xl font-extrabold tracking-tight text-emerald-400 sm:text-4xl">
            {formatINR(viewTab === 'monthly' ? yearTotal : monthTotal, currency)}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {viewTab === 'monthly'
              ? `${expenses.filter((e) => e.spent_at.startsWith(`${year}-`)).length} expenses in ${year}`
              : `${monthExpenses.length} expense${monthExpenses.length === 1 ? '' : 's'} in ${getMonthName(monthIndex)}`}
          </p>
        </div>
      </div>

      {/* View Tabs (Daily / Calendar / Monthly) */}
      <div className="grid grid-cols-3 gap-1 rounded-2xl bg-slate-200/70 p-1">
        {(
          [
            { id: 'daily', label: 'Daily', Icon: List },
            { id: 'calendar', label: 'Calendar', Icon: CalendarIcon },
            { id: 'monthly', label: 'Monthly', Icon: BarChart3 },
          ] as const
        ).map(({ id, label, Icon }) => {
          const active = viewTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setViewTab(id)}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition sm:text-sm ${
                active
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          );
        })}
      </div>

      {/* DAILY VIEW */}
      {viewTab === 'daily' && (
        <div className="space-y-3">
          {dailyGroups.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <p className="text-sm font-semibold text-slate-700">
                No expenses in {formatMonthYear(year, monthIndex)}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Tap the <span className="font-bold text-emerald-600">+</span> button to log your first expense in under 5 seconds.
              </p>
            </div>
          ) : (
            dailyGroups.map((group) => {
              const info = parseISODate(group.date);
              return (
                <section
                  key={group.date}
                  className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs"
                >
                  <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-4 py-2.5">
                    <div className="flex items-center gap-2">
                      <span className="tabular-nums text-lg font-extrabold text-slate-900">
                        {String(info.day).padStart(2, '0')}
                      </span>
                      <span className="rounded-md bg-slate-200/80 px-1.5 py-0.5 text-[10px] font-bold uppercase text-slate-600">
                        {info.dayOfWeek}
                      </span>
                      <span className="text-xs font-medium text-slate-400">
                        {getShortMonth(info.month)} {info.year}
                      </span>
                    </div>
                    <span className="tabular-nums text-sm font-bold text-slate-700">
                      {formatINR(group.total, currency)}
                    </span>
                  </div>

                  <div className="divide-y divide-slate-100">
                    {group.items.map((exp) => {
                      const cat = catMap.get(exp.category_id);
                      const sub = exp.subcategory_id ? subMap.get(exp.subcategory_id) : null;
                      const mem = memMap.get(exp.member_id);
                      const Icon = getCategoryIcon(cat?.icon ?? 'receipt');

                      return (
                        <button
                          key={exp.id}
                          type="button"
                          onClick={() => onEditExpense(exp)}
                          className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-slate-50 active:bg-slate-100"
                        >
                          <span
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                            style={{
                              backgroundColor: `${cat?.color ?? '#64748b'}18`,
                              color: cat?.color ?? '#64748b',
                            }}
                          >
                            <Icon className="h-5 w-5" />
                          </span>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="truncate text-sm font-semibold text-slate-900">
                                {cat?.name ?? 'Other'}
                              </span>
                              {sub && (
                                <span className="truncate text-xs text-slate-400">
                                  · {sub.name}
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
                              {exp.note && (
                                <span className="truncate">{exp.note}</span>
                              )}
                              {exp.note && mem && <span className="text-slate-300">•</span>}
                              {mem && (
                                <span className="inline-flex shrink-0 items-center gap-1 font-medium text-slate-500">
                                  <span
                                    className="h-2 w-2 rounded-full"
                                    style={{ backgroundColor: mem.color }}
                                  />
                                  {mem.display_name}
                                </span>
                              )}
                            </div>
                          </div>

                          <span className="tabular-nums shrink-0 text-sm font-bold text-slate-900">
                            {formatINR(exp.amount, currency)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>
              );
            })
          )}
        </div>
      )}

      {/* CALENDAR VIEW */}
      {viewTab === 'calendar' && (
        <div className="space-y-4">
          <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
            <div className="grid grid-cols-7 border-b border-slate-100 bg-slate-50 text-center text-[11px] font-bold uppercase tracking-wider text-slate-400">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <div key={d} className="py-2">
                  {d}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-px bg-slate-100">
              {calendarCells.map((day, idx) => {
                if (day === null) {
                  return <div key={`empty-${idx}`} className="h-16 bg-slate-50/60 sm:h-20" />;
                }
                const iso = `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                const total = dayTotals.get(iso) ?? 0;
                const isToday = iso === todayISO;
                const isSelected = iso === selectedDay;

                return (
                  <button
                    key={iso}
                    type="button"
                    onClick={() => setSelectedDay(iso)}
                    className={`flex h-16 flex-col items-center justify-between p-1.5 text-center transition sm:h-20 sm:p-2 ${
                      isSelected
                        ? 'bg-emerald-50 ring-2 ring-inset ring-emerald-500'
                        : 'bg-white hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                        isToday
                          ? 'bg-slate-900 text-white'
                          : isSelected
                          ? 'text-emerald-700'
                          : 'text-slate-700'
                      }`}
                    >
                      {day}
                    </span>
                    <span className="tabular-nums w-full truncate text-[10px] font-bold text-rose-500 sm:text-xs">
                      {total > 0 ? formatCompactAmount(total) : ''}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected date details */}
          {selectedDay && (
            <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
              <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-3">
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    {parseISODate(selectedDay).day} {getMonthName(parseISODate(selectedDay).month)} {parseISODate(selectedDay).year}
                  </p>
                  <p className="tabular-nums text-xs font-medium text-slate-500">
                    Total: {formatINR(dayTotals.get(selectedDay) ?? 0, currency)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onAddForDate(selectedDay)}
                  className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-700"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </button>
              </div>

              {selectedDayExpenses.length === 0 ? (
                <p className="px-4 py-6 text-center text-xs text-slate-400">
                  No expenses logged on this day.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {selectedDayExpenses.map((exp) => {
                    const cat = catMap.get(exp.category_id);
                    const sub = exp.subcategory_id ? subMap.get(exp.subcategory_id) : null;
                    const mem = memMap.get(exp.member_id);
                    const Icon = getCategoryIcon(cat?.icon ?? 'receipt');
                    return (
                      <button
                        key={exp.id}
                        type="button"
                        onClick={() => onEditExpense(exp)}
                        className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-slate-50"
                      >
                        <span
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                          style={{
                            backgroundColor: `${cat?.color ?? '#64748b'}18`,
                            color: cat?.color ?? '#64748b',
                          }}
                        >
                          <Icon className="h-4.5 w-4.5" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-slate-900">
                            {cat?.name ?? 'Other'}
                            {sub ? <span className="font-normal text-slate-400"> · {sub.name}</span> : null}
                          </p>
                          <p className="truncate text-xs text-slate-500">
                            {[exp.note, mem?.display_name].filter(Boolean).join(' • ')}
                          </p>
                        </div>
                        <span className="tabular-nums text-sm font-bold text-slate-900">
                          {formatINR(exp.amount, currency)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* MONTHLY VIEW */}
      {viewTab === 'monthly' && (
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
          <div className="divide-y divide-slate-100">
            {monthlyTotals.map((total, idx) => {
              const pct = total > 0 ? Math.max(3, (total / maxMonthly) * 100) : 0;
              const isCurrentSelected = idx === monthIndex;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    onChangeMonth(year, idx);
                    setViewTab('daily');
                  }}
                  className={`flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-slate-50 ${
                    isCurrentSelected ? 'bg-emerald-50/50' : ''
                  }`}
                >
                  <span className="w-10 shrink-0 text-xs font-bold uppercase text-slate-500">
                    {getShortMonth(idx)}
                  </span>
                  <div className="flex-1">
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: isCurrentSelected ? '#10b981' : '#334155',
                        }}
                      />
                    </div>
                  </div>
                  <span
                    className={`tabular-nums w-24 shrink-0 text-right text-sm font-bold ${
                      total > 0 ? 'text-slate-900' : 'text-slate-300'
                    }`}
                  >
                    {total > 0 ? formatINR(total, currency) : '—'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
