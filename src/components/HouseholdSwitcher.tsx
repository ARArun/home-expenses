import { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check, Plus, Home } from 'lucide-react';
import type { Household } from '../types';

interface Props {
  households: Household[];
  activeHousehold: Household;
  onSelect: (householdId: string) => void;
  onCreate: (name: string) => void;
  compact?: boolean;
}

export function HouseholdSwitcher({ households, activeHousehold, onSelect, onCreate, compact = false }: Props) {
  const [open, setOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    if (open) document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    onCreate(trimmed);
    setNewName('');
    setCreating(false);
    setOpen(false);
  };

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`flex items-center gap-2 rounded-full border border-m3-outline bg-m3-surface text-left transition hover:bg-m3-surface-low active:scale-[0.98] ${
          compact ? 'px-2.5 py-1.5 text-sm' : 'w-full px-3 py-2'
        }`}
      >
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-m3-primary-container text-m3-on-primary-container">
          <Home className="h-3.5 w-3.5" />
        </span>
        <span className="min-w-0 flex-1 truncate font-semibold text-m3-ink">
          {activeHousehold.name}
        </span>
        <ChevronDown className={`h-4 w-4 shrink-0 text-m3-ink-subtle transition ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute left-0 z-40 mt-2 w-64 rounded-3xl border border-m3-outline bg-m3-surface p-2 shadow-xl shadow-m3-ink/10">
          <p className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-m3-ink-subtle">
            Households
          </p>
          <div className="space-y-0.5">
            {households.map((h) => {
              const isActive = h.id === activeHousehold.id;
              return (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => {
                    onSelect(h.id);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center gap-2.5 rounded-full px-3 py-2 text-left text-sm transition ${
                    isActive
                      ? 'bg-m3-primary-container font-semibold text-m3-on-primary-container'
                      : 'text-m3-ink hover:bg-m3-surface-low'
                  }`}
                >
                  <span className="flex-1 truncate">{h.name}</span>
                  <span className="text-xs opacity-60">{h.currency}</span>
                  {isActive && <Check className="h-4 w-4 text-m3-primary" />}
                </button>
              );
            })}
          </div>
          <div className="my-1.5 border-t border-m3-outline/70" />
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              setCreating(true);
            }}
            className="flex w-full items-center gap-2 rounded-full px-3 py-2 text-sm font-medium text-m3-primary transition hover:bg-m3-primary-container/50"
          >
            <Plus className="h-4 w-4" />
            Create new household
          </button>
        </div>
      )}

      {creating && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-m3-ink/35 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-sm rounded-[28px] bg-m3-surface p-6 shadow-2xl"
          >
            <h3 className="text-lg font-bold text-m3-ink">Create household</h3>
            <p className="mt-1 text-sm text-m3-ink-muted">
              You'll be added as the Admin and default categories will be set up automatically.
            </p>
            <input
              type="text"
              autoFocus
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g., Family Home, Parents House"
              className="mt-4 w-full rounded-2xl border border-m3-outline bg-m3-surface-low px-4 py-2.5 text-sm text-m3-ink outline-none focus:border-m3-primary focus:bg-m3-surface focus:ring-2 focus:ring-m3-primary/20"
            />
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setCreating(false);
                  setNewName('');
                }}
                className="rounded-full px-4 py-2 text-sm font-medium text-m3-ink-muted hover:bg-m3-surface-low"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!newName.trim()}
                className="rounded-full bg-m3-primary px-5 py-2 text-sm font-semibold text-white transition hover:bg-m3-primary-hover disabled:opacity-40"
              >
                Create
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
