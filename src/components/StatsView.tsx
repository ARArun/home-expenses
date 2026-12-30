import { useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight, ArrowLeft, ChevronRight as ArrowRight } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import type { Category, Expense, HouseholdMember, Subcategory } from '../types';
import { formatINR, formatMonthYear, getInitials, getMonthKey } from '../lib/format';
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
}

export function StatsView({
  currency,
  year,
  monthIndex,
  expenses,
  categories,
  subcategories,
  members,
  onChangeMonth,
}: Props) {
  const [drillCatId, setDrillCatId] = useState<string | null>(null);

  const monthKey = getMonthKey(year, monthIndex);
  const monthExpenses = useMemo(
    () => expenses.filter((e) => e.spent_at.startsWith(monthKey)),
    [expenses, monthKey],
  );
  const monthTotal = useMemo(
    () => monthExpenses.reduce((sum, e) => sum + e.amount, 0),
    [monthExpenses],
  );

  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  const subMap = useMemo(() => new Map(subcategories.map((s) => [s.id, s])), [subcategories]);

  const categoryBreakdown = useMemo(() => {
    const totals = new Map<string, number>();
    monthExpenses.forEach((e) => {
      totals.set(e.category_id, (totals.get(e.category_id) ?? 0) + e.amount);
    });
    return Array.from(totals.entries())
      .map(([catId, amount]) => {
        const cat = catMap.get(catId);
        return {
          id: catId,
          name: cat?.name ?? 'Other',
          icon: cat?.icon ?? 'receipt',
          color: cat?.color ?? '#64748b',
          amount,
          pct: monthTotal > 0 ? (amount / monthTotal) * 100 : 0,
        };
      })
      .sort((a, b) => b.amount - a.amount);
  }, [monthExpenses, catMap, monthTotal]);

  const drillCategory = drillCatId ? catMap.get(drillCatId) ?? null : null;

  const subcategoryBreakdown = useMemo(() => {
    if (!drillCatId) return [];
    const totals = new Map<string, number>();
    let catTotal = 0;
    monthExpenses
      .filter((e) => e.category_id === drillCatId)
      .forEach((e) => {
        const key = e.subcategory_id ?? '__general__';
        totals.set(key, (totals.get(key) ?? 0) + e.amount);
        catTotal += e.amount;
      });
    return Array.from(totals.entries())
      .map(([key, amount]) => ({
        id: key,
        name: key === '__general__' ? 'General' : subMap.get(key)?.name ?? 'General',
        amount,
        pct: catTotal > 0 ? (amount / catTotal) * 100 : 0,
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [drillCatId, monthExpenses, subMap]);

  const memberBreakdown = useMemo(() => {
    const totals = new Map<string, number>();
    monthExpenses.forEach((e) => {
      totals.set(e.member_id, (totals.get(e.member_id) ?? 0) + e.amount);
    });
    return members
      .map((m) => {
        const amount = totals.get(m.id) ?? 0;
        return {
          member: m,
          amount,
          pct: monthTotal > 0 ? (amount / monthTotal) * 100 : 0,
        };
      })
      .sort((a, b) => b.amount - a.amount);
  }, [members, monthExpenses, monthTotal]);

  const handlePrev = () => {
    setDrillCatId(null);
    if (monthIndex === 0) onChangeMonth(year - 1, 11);
    else onChangeMonth(year, monthIndex - 1);
  };

  const handleNext = () => {
    setDrillCatId(null);
    if (monthIndex === 11) onChangeMonth(year + 1, 0);
    else onChangeMonth(year, monthIndex + 1);
  };

  return (
    <div className="space-y-4">
      {/* Month selector */}
      <div className="flex items-center justify-between rounded-full border border-m3-outline bg-m3-surface px-3 py-2">
        <button
          type="button"
          onClick={handlePrev}
          aria-label="Previous month"
          className="rounded-full p-2 text-m3-ink-muted transition hover:bg-m3-surface-low"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <div className="text-center">
          <p className="text-sm font-bold text-m3-ink">{formatMonthYear(year, monthIndex)}</p>
          <p className="tabular-nums text-xs font-semibold text-m3-primary">
            {formatINR(monthTotal, currency)} spent
          </p>
        </div>
        <button
          type="button"
          onClick={handleNext}
          aria-label="Next month"
          className="rounded-full p-2 text-m3-ink-muted transition hover:bg-m3-surface-low"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      {monthExpenses.length === 0 ? (
        <div className="rounded-[28px] border border-dashed border-m3-outline bg-m3-surface p-10 text-center">
          <p className="text-sm font-semibold text-m3-ink">No spending data yet</p>
          <p className="mt-1 text-xs text-m3-ink-muted">
            Add expenses in {formatMonthYear(year, monthIndex)} to see charts and breakdowns.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Donut Chart + Category / Subcategory Drilldown */}
          <div className="rounded-[28px] border border-m3-outline bg-m3-surface p-5">
            <div className="mb-3 flex items-center justify-between">
              {drillCategory ? (
                <button
                  type="button"
                  onClick={() => setDrillCatId(null)}
                  className="inline-flex items-center gap-1.5 text-sm font-bold text-m3-ink hover:text-m3-primary"
                >
                  <ArrowLeft className="h-4 w-4" />
                  {drillCategory.name} Subcategories
                </button>
              ) : (
                <h3 className="text-sm font-bold text-m3-ink">By Category</h3>
              )}
              {!drillCategory && (
                <span className="text-[11px] font-medium text-m3-ink-subtle">Tap to drill down</span>
              )}
            </div>

            {!drillCategory ? (
              <>
                <div className="relative h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={categoryBreakdown}
                        dataKey="amount"
                        nameKey="name"
                        innerRadius="58%"
                        outerRadius="86%"
                        paddingAngle={2}
                        stroke="none"
                        onClick={(entry) => {
                          if (entry && entry.id) setDrillCatId(entry.id);
                        }}
                      >
                        {categoryBreakdown.map((entry) => (
                          <Cell
                            key={entry.id}
                            fill={entry.color}
                            className="cursor-pointer outline-none"
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value: number) => formatINR(value, currency)}
                        contentStyle={{
                          borderRadius: '12px',
                          border: '1px solid #e2e8f0',
                          fontSize: '12px',
                          fontWeight: 600,
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                      Total
                    </span>
                    <span className="tabular-nums text-lg font-extrabold text-slate-900">
                      {formatINR(monthTotal, currency)}
                    </span>
                  </div>
                </div>

                <div className="mt-4 divide-y divide-slate-100">
                  {categoryBreakdown.map((item) => {
                    const Icon = getCategoryIcon(item.icon);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setDrillCatId(item.id)}
                        className="flex w-full items-center gap-3 py-2.5 text-left transition hover:bg-slate-50"
                      >
                        <span
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
                          style={{ backgroundColor: `${item.color}1a`, color: item.color }}
                        >
                          <Icon className="h-4 w-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between text-sm">
                            <span className="truncate font-semibold text-slate-800">
                              {item.name}
                            </span>
                            <span className="tabular-nums font-bold text-slate-900">
                              {formatINR(item.amount, currency)}
                            </span>
                          </div>
                          <div className="mt-1 flex items-center gap-2">
                            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                              <div
                                className="h-full rounded-full"
                                style={{
                                  width: `${Math.max(2, item.pct)}%`,
                                  backgroundColor: item.color,
                                }}
                              />
                            </div>
                            <span className="tabular-nums w-10 text-right text-[11px] font-semibold text-slate-400">
                              {item.pct.toFixed(0)}%
                            </span>
                          </div>
                        </div>
                        <ArrowRight className="h-4 w-4 shrink-0 text-slate-300" />
                      </button>
                    );
                  })}
                </div>
              </>
            ) : (
              <div className="space-y-3 pt-2">
                {subcategoryBreakdown.map((sub) => (
                  <div key={sub.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-semibold text-slate-800">{sub.name}</span>
                      <div className="flex items-center gap-2">
                        <span className="tabular-nums text-xs font-medium text-slate-400">
                          {sub.pct.toFixed(0)}%
                        </span>
                        <span className="tabular-nums font-bold text-slate-900">
                          {formatINR(sub.amount, currency)}
                        </span>
                      </div>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.max(3, sub.pct)}%`,
                          backgroundColor: drillCategory.color,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* By Family Member */}
          <div className="rounded-[28px] border border-m3-outline bg-m3-surface p-5">
            <h3 className="mb-4 text-sm font-bold text-m3-ink">By Family Member</h3>
            <div className="space-y-4">
              {memberBreakdown.map(({ member, amount, pct }) => (
                <div key={member.id} className="space-y-1.5">
                  <div className="flex items-center gap-3">
                    <span
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                      style={{ backgroundColor: member.color }}
                    >
                      {getInitials(member.display_name)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between">
                        <span className="truncate text-sm font-semibold text-m3-ink">
                          {member.display_name}
                          {member.role === 'admin' && (
                            <span className="ml-1.5 rounded-full bg-m3-primary-container px-2 py-0.5 text-[10px] font-bold uppercase text-m3-on-primary-container">
                              Admin
                            </span>
                          )}
                        </span>
                        <span className="tabular-nums text-sm font-bold text-m3-ink">
                          {formatINR(amount, currency)}
                        </span>
                      </div>
                      <div className="mt-1.5 flex items-center gap-2">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-m3-surface-low">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{
                              width: `${amount > 0 ? Math.max(2, pct) : 0}%`,
                              backgroundColor: member.color,
                            }}
                          />
                        </div>
                        <span className="tabular-nums w-10 text-right text-[11px] font-semibold text-m3-ink-subtle">
                          {pct.toFixed(0)}%
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
