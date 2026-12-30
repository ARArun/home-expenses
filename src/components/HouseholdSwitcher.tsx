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
        className={`flex items-center gap-2 rounded-xl border border-slate-200 bg-white text-left transition hover:bg-slate-50 active:scale-[0.98] ${
          compact ? 'px-2.5 py-1.5 text-sm' : 'w-full px-3 py-2.5'
        }`}
      >
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-emerald-400">
          <Home className="h-4 w-4" />
        </span>
        <span className="min-w-0 flex-1 truncate font-semibold text-slate-900">
          {activeHousehold.name}
        </span>
        <ChevronDown className={`h-4 w-4 shrink-0 text-slate-400 transition ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute left-0 z-40 mt-2 w-64 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl shadow-slate-900/10">
          <p className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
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
                  className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-sm transition ${
                    isActive
                      ? 'bg-emerald-50 font-semibold text-emerald-900'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span className="flex-1 truncate">{h.name}</span>
                  <span className="text-xs text-slate-400">{h.currency}</span>
                  {isActive && <Check className="h-4 w-4 text-emerald-600" />}
                </button>
              );
            })}
          </div>
          <div className="my-1.5 border-t border-slate-100" />
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              setCreating(true);
            }}
            className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-sm font-medium text-emerald-700 transition hover:bg-emerald-50"
          >
            <Plus className="h-4 w-4" />
            Create new household
          </button>
        </div>
      )}

      {creating && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl"
          >
            <h3 className="text-lg font-bold text-slate-900">Create household</h3>
            <p className="mt-1 text-sm text-slate-500">
              You'll be added as the Admin and default categories will be set up automatically.
            </p>
            <input
              type="text"
              autoFocus
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g., Family Home, Parents House"
              className="mt-4 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setCreating(false);
                  setNewName('');
                }}
                className="rounded-xl px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!newName.trim()}
                className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-40"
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
