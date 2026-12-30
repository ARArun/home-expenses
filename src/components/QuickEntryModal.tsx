import { useState, useEffect } from 'react';
import { X, Trash2, Calendar, Check } from 'lucide-react';
import type { Category, Expense, HouseholdMember, Subcategory } from '../types';
import { getCategoryIcon } from '../lib/icons';
import { getInitials, toISODate } from '../lib/format';

interface Props {
  open: boolean;
  currency: string;
  categories: Category[];
  subcategories: Subcategory[];
  members: HouseholdMember[];
  defaultMemberId: string;
  defaultDate?: string;
  editingExpense: Expense | null;
  onClose: () => void;
  onSave: (payload: {
    id?: string;
    amount: number;
    category_id: string;
    subcategory_id: string | null;
    member_id: string;
    note: string;
    spent_at: string;
  }) => void;
  onDelete: (id: string) => void;
}

export function QuickEntryModal({
  open,
  currency,
  categories,
  subcategories,
  members,
  defaultMemberId,
  defaultDate,
  editingExpense,
  onClose,
  onSave,
  onDelete,
}: Props) {
  const sortedCategories = [...categories].sort((a, b) => a.sort_order - b.sort_order);

  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(defaultDate || toISODate(new Date()));
  const [categoryId, setCategoryId] = useState('');
  const [subcategoryId, setSubcategoryId] = useState<string | null>(null);
  const [memberId, setMemberId] = useState(defaultMemberId);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingExpense) {
      setAmount(String(editingExpense.amount));
      setDate(editingExpense.spent_at);
      setCategoryId(editingExpense.category_id);
      setSubcategoryId(editingExpense.subcategory_id);
      setMemberId(editingExpense.member_id);
      setNote(editingExpense.note);
    } else {
      setAmount('');
      setDate(defaultDate || toISODate(new Date()));
      setCategoryId(sortedCategories[0]?.id ?? '');
      setSubcategoryId(null);
      setMemberId(defaultMemberId || members[0]?.id || '');
      setNote('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editingExpense, defaultDate, defaultMemberId]);

  if (!open) return null;

  const subsForSelected = subcategories
    .filter((s) => s.category_id === categoryId)
    .sort((a, b) => a.sort_order - b.sort_order);

  const handleSelectCategory = (id: string) => {
    setCategoryId(id);
    setSubcategoryId(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = parseFloat(amount);
    if (!numericAmount || numericAmount <= 0 || Number.isNaN(numericAmount)) {
      setError('Enter a valid amount greater than 0.');
      return;
    }
    if (!categoryId) {
      setError('Please pick a category.');
      return;
    }
    if (!memberId) {
      setError('Please select who paid.');
      return;
    }
    onSave({
      id: editingExpense?.id,
      amount: Math.round(numericAmount * 100) / 100,
      category_id: categoryId,
      subcategory_id: subcategoryId,
      member_id: memberId,
      note: note.trim(),
      spent_at: date,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-m3-ink/35 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-[28px] bg-m3-surface shadow-2xl sm:rounded-[28px]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-m3-outline/60 px-5 py-3.5">
          <h2 className="text-base font-bold text-m3-ink">
            {editingExpense ? 'Edit Expense' : 'Add Expense'}
          </h2>
          <div className="flex items-center gap-1">
            {editingExpense && (
              <button
                type="button"
                onClick={() => {
                  onDelete(editingExpense.id);
                  onClose();
                }}
                aria-label="Delete expense"
                className="rounded-full p-2 text-m3-error transition hover:bg-m3-error-container"
              >
                <Trash2 className="h-4.5 w-4.5" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="rounded-full p-2 text-m3-ink-muted transition hover:bg-m3-surface-low"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Scrollable body */}
        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-y-auto">
          <div className="space-y-4 px-5 py-4">
            {/* Amount + Date */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto]">
              <div className="relative">
                <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-2xl font-bold text-slate-400">
                  {currency}
                </span>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  min="0"
                  autoFocus={!editingExpense}
                  value={amount}
                  onChange={(e) => {
                    setAmount(e.target.value);
                    setError('');
                  }}
                  placeholder="0"
                  className="tabular-nums w-full rounded-2xl border border-m3-outline bg-m3-surface-low py-3.5 pl-10 pr-4 text-3xl font-bold text-m3-ink outline-none transition focus:border-m3-primary focus:bg-m3-surface focus:ring-2 focus:ring-m3-primary/20"
                />
              </div>

              <label className="relative flex items-center gap-2 rounded-2xl border border-m3-outline bg-m3-surface-low px-3.5 py-2.5 text-sm font-medium text-m3-ink sm:flex-col sm:items-start sm:justify-center sm:gap-0.5">
                <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-m3-ink-subtle">
                  <Calendar className="h-3.5 w-3.5" />
                  Date
                </span>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="bg-transparent text-sm font-semibold text-m3-ink outline-none"
                />
              </label>
            </div>

            {error && (
              <p className="rounded-2xl bg-m3-error-container px-3 py-2 text-xs font-medium text-m3-error">
                {error}
              </p>
            )}

            {/* Category tap grid */}
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-m3-ink-subtle">
                Category
              </p>
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
                {sortedCategories.map((cat) => {
                  const Icon = getCategoryIcon(cat.icon);
                  const active = cat.id === categoryId;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => handleSelectCategory(cat.id)}
                      className={`flex flex-col items-center gap-1 rounded-2xl border p-2.5 text-center transition active:scale-95 ${
                        active
                          ? 'border-m3-primary bg-m3-primary-container text-m3-on-primary-container'
                          : 'border-m3-outline/60 bg-m3-surface-low text-m3-ink hover:bg-m3-surface-high'
                      }`}
                    >
                      <span
                        className="flex h-8 w-8 items-center justify-center rounded-xl"
                        style={{
                          backgroundColor: active ? `${cat.color}` : `${cat.color}24`,
                          color: active ? '#ffffff' : cat.color,
                        }}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="w-full truncate text-[11px] font-semibold">
                        {cat.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Subcategory chips */}
            {subsForSelected.length > 0 && (
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-m3-ink-subtle">
                  Subcategory <span className="font-normal normal-case opacity-70">(optional)</span>
                </p>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSubcategoryId(null)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      subcategoryId === null
                        ? 'bg-m3-primary text-white'
                        : 'bg-m3-surface-low text-m3-ink-muted hover:bg-m3-surface-high'
                    }`}
                  >
                    General
                  </button>
                  {subsForSelected.map((sub) => {
                    const active = subcategoryId === sub.id;
                    return (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => setSubcategoryId(active ? null : sub.id)}
                        className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                          active
                            ? 'bg-m3-primary text-white'
                            : 'bg-m3-surface-low text-m3-ink-muted hover:bg-m3-surface-high'
                        }`}
                      >
                        {sub.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Paid by chips */}
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-m3-ink-subtle">
                Paid by
              </p>
              <div className="flex flex-wrap gap-2">
                {members.map((mem) => {
                  const active = mem.id === memberId;
                  return (
                    <button
                      key={mem.id}
                      type="button"
                      onClick={() => setMemberId(mem.id)}
                      className={`flex items-center gap-2 rounded-full border py-1 pl-1 pr-3 text-xs font-semibold transition ${
                        active
                          ? 'border-m3-primary bg-m3-primary-container text-m3-on-primary-container'
                          : 'border-m3-outline bg-m3-surface text-m3-ink hover:bg-m3-surface-low'
                      }`}
                    >
                      <span
                        className="flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold text-white"
                        style={{ backgroundColor: mem.color }}
                      >
                        {getInitials(mem.display_name)}
                      </span>
                      {mem.display_name}
                      {active && <Check className="h-3.5 w-3.5 text-m3-primary" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Note */}
            <div>
              <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-m3-ink-subtle">
                Note <span className="font-normal normal-case opacity-70">(optional)</span>
              </p>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g., Vegetables, EB bill, petrol..."
                className="w-full rounded-2xl border border-m3-outline bg-m3-surface-low px-4 py-2.5 text-sm text-m3-ink outline-none transition focus:border-m3-primary focus:bg-m3-surface focus:ring-2 focus:ring-m3-primary/20"
              />
            </div>
          </div>

          {/* Footer */}
          <div className="safe-bottom border-t border-m3-outline/60 bg-m3-surface px-5 py-3">
            <button
              type="submit"
              className="w-full rounded-full bg-m3-primary py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-m3-primary-hover active:scale-[0.99]"
            >
              {editingExpense ? 'Save Changes' : 'Save Expense'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
