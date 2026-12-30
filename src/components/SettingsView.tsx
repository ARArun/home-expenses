import { useState } from 'react';
import {
  Shield,
  ShieldOff,
  UserMinus,
  Mail,
  Copy,
  Check,
  Plus,
  Trash2,
  Download,
  LogOut,
  Pencil,
  ChevronDown,
  ChevronUp,
  Send,
  X,
} from 'lucide-react';
import type { Category, Expense, Household, HouseholdMember, Invite, MemberRole, Subcategory } from '../types';
import { CATEGORY_ICONS, COLOR_PALETTE, getCategoryIcon } from '../lib/icons';
import { formatINR, getInitials } from '../lib/format';

interface Props {
  household: Household;
  currentMember: HouseholdMember;
  members: HouseholdMember[];
  invites: Invite[];
  categories: Category[];
  subcategories: Subcategory[];
  expenses: Expense[];
  onRenameHousehold: (name: string) => void;
  onInviteEmail: (email: string) => void;
  onRevokeInvite: (inviteId: string) => void;
  onToggleRole: (memberId: string, nextRole: MemberRole) => void;
  onRemoveMember: (memberId: string) => void;
  onLeaveHousehold: () => void;
  onAddCategory: (name: string, icon: string, color: string) => void;
  onUpdateCategory: (id: string, name: string, icon: string, color: string) => void;
  onDeleteCategory: (id: string) => void;
  onAddSubcategory: (categoryId: string, name: string) => void;
  onUpdateSubcategory: (id: string, name: string) => void;
  onDeleteSubcategory: (id: string) => void;
  userEmail: string;
  onSignOut: () => void;
  canLeaveHousehold: boolean;
}

export function SettingsView({
  household,
  currentMember,
  members,
  invites,
  categories,
  subcategories,
  expenses,
  onRenameHousehold,
  onInviteEmail,
  onRevokeInvite,
  onToggleRole,
  onRemoveMember,
  onLeaveHousehold,
  onAddCategory,
  onUpdateCategory,
  onDeleteCategory,
  onAddSubcategory,
  onUpdateSubcategory,
  onDeleteSubcategory,
  userEmail,
  onSignOut,
  canLeaveHousehold,
}: Props) {
  const isAdmin = currentMember.role === 'admin';
  const adminCount = members.filter((m) => m.role === 'admin').length;

  // Household rename
  const [editingHouseName, setEditingHouseName] = useState(false);
  const [houseNameDraft, setHouseNameDraft] = useState(household.name);

  // Invite form
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteFeedback, setInviteFeedback] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Category UI state
  const [expandedCatId, setExpandedCatId] = useState<string | null>(null);
  const [catFormOpen, setCatFormOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<Category | null>(null);
  const [catName, setCatName] = useState('');
  const [catIcon, setCatIcon] = useState(CATEGORY_ICONS[0].key);
  const [catColor, setCatColor] = useState(COLOR_PALETTE[0]);
  const [newSubName, setNewSubName] = useState('');
  const [editingSubId, setEditingSubId] = useState<string | null>(null);
  const [editingSubName, setEditingSubName] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 2600);
  };

  const buildInviteLink = (email: string) => {
    const base = typeof window !== 'undefined' ? window.location.origin : 'https://expenses.inifarm.stream';
    return `${base}/?invite=${encodeURIComponent(email)}&household=${encodeURIComponent(household.name)}`;
  };

  const buildMailtoHref = (email: string) => {
    const subject = `Join "${household.name}" on Home Expenses`;
    const body = `Hi!\n\nI've invited you to join our shared family expense tracker "${household.name}".\n\nOpen this link and sign in with your Google account (${email}):\n${buildInviteLink(email)}\n`;
    return `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  const handleCopyInvite = async (invite: Invite) => {
    const link = buildInviteLink(invite.email);
    try {
      await navigator.clipboard.writeText(link);
      setCopiedId(invite.id);
      setTimeout(() => setCopiedId((c) => (c === invite.id ? null : c)), 2000);
    } catch {
      showToast('Copy failed — use the email button instead.');
    }
  };

  const handleInviteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = inviteEmail.trim().toLowerCase();
    if (!cleaned || !cleaned.includes('@')) {
      setInviteFeedback('Enter a valid email address.');
      return;
    }
    if (members.some((m) => m.email.toLowerCase() === cleaned)) {
      setInviteFeedback('That email is already a member of this household.');
      return;
    }
    if (invites.some((i) => i.email.toLowerCase() === cleaned && i.status === 'pending')) {
      setInviteFeedback('An invite is already pending for that email.');
      return;
    }
    onInviteEmail(cleaned);
    setInviteEmail('');
    setInviteFeedback(null);
    showToast(`Invite created for ${cleaned}.`);
  };

  const openNewCategory = () => {
    setEditingCat(null);
    setCatName('');
    setCatIcon('utensils');
    setCatColor(COLOR_PALETTE[Math.floor(Math.random() * COLOR_PALETTE.length)]);
    setCatFormOpen(true);
  };

  const openEditCategory = (cat: Category) => {
    setEditingCat(cat);
    setCatName(cat.name);
    setCatIcon(cat.icon);
    setCatColor(cat.color);
    setCatFormOpen(true);
  };

  const handleSaveCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = catName.trim();
    if (!trimmed) return;
    if (editingCat) {
      onUpdateCategory(editingCat.id, trimmed, catIcon, catColor);
      showToast(`Updated "${trimmed}".`);
    } else {
      onAddCategory(trimmed, catIcon, catColor);
      showToast(`Added "${trimmed}".`);
    }
    setCatFormOpen(false);
  };

  const handleDeleteCatWithWarning = (cat: Category) => {
    const count = expenses.filter((e) => e.category_id === cat.id).length;
    const msg =
      count > 0
        ? `"${cat.name}" is used by ${count} expense${count === 1 ? '' : 's'}. Delete it anyway? Those expenses will show as "Other".`
        : `Delete category "${cat.name}" and its subcategories?`;
    if (window.confirm(msg)) {
      onDeleteCategory(cat.id);
      if (expandedCatId === cat.id) setExpandedCatId(null);
      showToast(`Deleted "${cat.name}".`);
    }
  };

  const handleDeleteSubWithWarning = (sub: Subcategory) => {
    const count = expenses.filter((e) => e.subcategory_id === sub.id).length;
    const msg =
      count > 0
        ? `"${sub.name}" is used by ${count} expense${count === 1 ? '' : 's'}. Remove it anyway?`
        : `Delete subcategory "${sub.name}"?`;
    if (window.confirm(msg)) {
      onDeleteSubcategory(sub.id);
    }
  };

  const handleExportCSV = () => {
    const catMap = new Map(categories.map((c) => [c.id, c.name]));
    const subMap = new Map(subcategories.map((s) => [s.id, s.name]));
    const memMap = new Map(members.map((m) => [m.id, m.display_name]));

    const escape = (val: string) => `"${val.replace(/"/g, '""')}"`;
    const rows = [
      ['Date', 'Category', 'Subcategory', 'Paid By', 'Amount', 'Note'].join(','),
      ...expenses
        .slice()
        .sort((a, b) => b.spent_at.localeCompare(a.spent_at))
        .map((e) =>
          [
            e.spent_at,
            escape(catMap.get(e.category_id) ?? 'Other'),
            escape(e.subcategory_id ? subMap.get(e.subcategory_id) ?? '' : ''),
            escape(memMap.get(e.member_id) ?? ''),
            e.amount.toFixed(2),
            escape(e.note),
          ].join(','),
        ),
    ];

    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${household.name.toLowerCase().replace(/\s+/g, '-')}-expenses.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('CSV exported.');
  };

  const sortedCategories = [...categories].sort((a, b) => a.sort_order - b.sort_order);
  const pendingInvites = invites.filter((i) => i.status === 'pending');

  return (
    <div className="space-y-4">
      {toast && (
        <div className="fixed left-1/2 top-4 z-50 -translate-x-1/2 rounded-full bg-m3-ink px-4 py-2 text-xs font-semibold text-white shadow-lg">
          {toast}
        </div>
      )}

      {/* Household & Members Card */}
      <section className="overflow-hidden rounded-[28px] border border-m3-outline bg-m3-surface">
        <div className="flex items-center justify-between border-b border-m3-outline/60 px-5 py-4">
          <div className="min-w-0 flex-1">
            {editingHouseName ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const trimmed = houseNameDraft.trim();
                  if (trimmed) onRenameHousehold(trimmed);
                  setEditingHouseName(false);
                }}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  autoFocus
                  value={houseNameDraft}
                  onChange={(e) => setHouseNameDraft(e.target.value)}
                  className="w-full max-w-xs rounded-xl border border-slate-200 px-3 py-1.5 text-sm font-semibold outline-none focus:border-emerald-500"
                />
                <button
                  type="submit"
                  className="rounded-full bg-m3-primary px-3.5 py-1.5 text-xs font-semibold text-white"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => setEditingHouseName(false)}
                  className="rounded-xl px-2 py-1.5 text-xs text-slate-500 hover:bg-slate-100"
                >
                  Cancel
                </button>
              </form>
            ) : (
              <div className="flex items-center gap-2">
                <h3 className="truncate text-base font-bold text-slate-900">{household.name}</h3>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      setHouseNameDraft(household.name);
                      setEditingHouseName(true);
                    }}
                    aria-label="Rename household"
                    className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            )}
            <p className="mt-0.5 text-xs text-slate-500">
              {members.length} member{members.length === 1 ? '' : 's'} · Currency: {household.currency} · You are{' '}
              <span className={isAdmin ? 'font-bold text-emerald-700' : 'font-semibold text-slate-700'}>
                {isAdmin ? 'Admin' : 'Member'}
              </span>
            </p>
          </div>
        </div>

        {/* Members List */}
        <div className="divide-y divide-slate-100">
          {members.map((mem) => {
            const isSelf = mem.id === currentMember.id;
            const isLastAdmin = mem.role === 'admin' && adminCount <= 1;

            return (
              <div key={mem.id} className="flex items-center gap-3 px-5 py-3">
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                  style={{ backgroundColor: mem.color }}
                >
                  {getInitials(mem.display_name)}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-semibold text-slate-900">
                      {mem.display_name}
                      {isSelf && <span className="ml-1 text-xs font-normal text-slate-400">(you)</span>}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                        mem.role === 'admin'
                          ? 'bg-m3-primary-container text-m3-on-primary-container'
                          : 'bg-m3-surface-low text-m3-ink-muted'
                      }`}
                    >
                      {mem.role}
                    </span>
                  </div>
                  <p className="truncate text-xs text-slate-400">{mem.email}</p>
                </div>

                {isAdmin && !isSelf && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={isLastAdmin}
                      onClick={() => {
                        const next: MemberRole = mem.role === 'admin' ? 'member' : 'admin';
                        onToggleRole(mem.id, next);
                        showToast(
                          next === 'admin'
                            ? `${mem.display_name} is now an Admin.`
                            : `${mem.display_name} is now a Member.`,
                        );
                      }}
                      title={mem.role === 'admin' ? 'Remove Admin role' : 'Make Admin'}
                      className="rounded-xl p-2 text-slate-500 transition hover:bg-emerald-50 hover:text-emerald-700 disabled:opacity-30"
                    >
                      {mem.role === 'admin' ? (
                        <ShieldOff className="h-4 w-4" />
                      ) : (
                        <Shield className="h-4 w-4" />
                      )}
                    </button>
                    <button
                      type="button"
                      disabled={isLastAdmin}
                      onClick={() => {
                        if (window.confirm(`Remove ${mem.display_name} from "${household.name}"?`)) {
                          onRemoveMember(mem.id);
                          showToast(`Removed ${mem.display_name}.`);
                        }
                      }}
                      title="Remove member"
                      className="rounded-xl p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30"
                    >
                      <UserMinus className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Invite Form (Admin only) */}
        {isAdmin && (
          <div className="border-t border-m3-outline/60 bg-m3-surface-low/60 px-5 py-4">
            <p className="text-xs font-bold uppercase tracking-wider text-m3-ink-muted">
              Invite family member by email
            </p>
            <form onSubmit={handleInviteSubmit} className="mt-2 flex gap-2">
              <input
                type="email"
                value={inviteEmail}
                onChange={(e) => {
                  setInviteEmail(e.target.value);
                  setInviteFeedback(null);
                }}
                placeholder="name@gmail.com"
                className="min-w-0 flex-1 rounded-full border border-m3-outline bg-m3-surface px-4 py-2 text-sm outline-none focus:border-m3-primary focus:ring-2 focus:ring-m3-primary/20"
              />
              <button
                type="submit"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-m3-primary px-4 py-2 text-xs font-semibold text-white transition hover:bg-m3-primary-hover"
              >
                <Mail className="h-3.5 w-3.5" />
                Invite
              </button>
            </form>
            {inviteFeedback && (
              <p className="mt-1.5 text-xs font-medium text-rose-500">{inviteFeedback}</p>
            )}

            {pendingInvites.length > 0 && (
              <div className="mt-3 space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                  Pending Invites
                </p>
                {pendingInvites.map((inv) => (
                  <div
                    key={inv.id}
                    className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2"
                  >
                    <span className="min-w-0 flex-1 truncate text-xs font-medium text-slate-700">
                      {inv.email}
                    </span>
                    <a
                      href={buildMailtoHref(inv.email)}
                      title="Open email app"
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-1 text-[11px] font-bold text-emerald-700 transition hover:bg-emerald-100"
                    >
                      <Send className="h-3 w-3" />
                      Email
                    </a>
                    <button
                      type="button"
                      onClick={() => handleCopyInvite(inv)}
                      title="Copy invite link"
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 text-[11px] font-bold text-slate-600 transition hover:bg-slate-200"
                    >
                      {copiedId === inv.id ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-600" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          Copy
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onRevokeInvite(inv.id)}
                      title="Revoke invite"
                      className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Leave household */}
        {canLeaveHousehold && (
          <div className="border-t border-slate-100 px-5 py-3">
            <button
              type="button"
              disabled={isAdmin && adminCount <= 1 && members.length > 1}
              onClick={() => {
                if (window.confirm(`Leave "${household.name}"?`)) {
                  onLeaveHousehold();
                }
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 transition hover:text-rose-700 disabled:opacity-40"
            >
              <LogOut className="h-3.5 w-3.5" />
              Leave household
              {isAdmin && adminCount <= 1 && members.length > 1 && (
                <span className="font-normal text-slate-400">
                  (promote another admin first)
                </span>
              )}
            </button>
          </div>
        )}
      </section>

      {/* Categories & Subcategories (Any household member can edit) */}
      <section className="overflow-hidden rounded-[28px] border border-m3-outline bg-m3-surface">
        <div className="flex items-center justify-between border-b border-m3-outline/60 px-5 py-4">
          <div>
            <h3 className="text-base font-bold text-m3-ink">Categories & Subcategories</h3>
            <p className="mt-0.5 text-xs text-m3-ink-muted">
              Any household member can create, edit, or delete categories.
            </p>
          </div>
          <button
            type="button"
            onClick={openNewCategory}
            className="inline-flex items-center gap-1 rounded-full bg-m3-primary px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-m3-primary-hover"
          >
            <Plus className="h-3.5 w-3.5" />
            New
          </button>
        </div>

        <div className="divide-y divide-slate-100">
          {sortedCategories.map((cat) => {
            const Icon = getCategoryIcon(cat.icon);
            const subs = subcategories
              .filter((s) => s.category_id === cat.id)
              .sort((a, b) => a.sort_order - b.sort_order);
            const isExpanded = expandedCatId === cat.id;

            return (
              <div key={cat.id}>
                <div className="flex items-center gap-3 px-5 py-3">
                  <button
                    type="button"
                    onClick={() => setExpandedCatId(isExpanded ? null : cat.id)}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    <span
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                      style={{ backgroundColor: `${cat.color}1a`, color: cat.color }}
                    >
                      <Icon className="h-4.5 w-4.5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-900">{cat.name}</p>
                      <p className="truncate text-xs text-slate-400">
                        {subs.length} subcategor{subs.length === 1 ? 'y' : 'ies'}
                      </p>
                    </div>
                    {isExpanded ? (
                      <ChevronUp className="h-4 w-4 text-slate-400" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-slate-400" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditCategory(cat)}
                    aria-label="Edit category"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteCatWithWarning(cat)}
                    aria-label="Delete category"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                {isExpanded && (
                  <div className="border-t border-slate-100 bg-slate-50/70 px-5 py-3">
                    <div className="flex flex-wrap gap-1.5">
                      {subs.map((sub) =>
                        editingSubId === sub.id ? (
                          <form
                            key={sub.id}
                            onSubmit={(e) => {
                              e.preventDefault();
                              const trimmed = editingSubName.trim();
                              if (!trimmed) return;
                              onUpdateSubcategory(sub.id, trimmed);
                              setEditingSubId(null);
                              setEditingSubName('');
                              showToast(`Renamed to "${trimmed}".`);
                            }}
                            className="inline-flex items-center gap-1 rounded-full border border-m3-primary bg-white py-0.5 pl-2.5 pr-1"
                          >
                            <input
                              type="text"
                              autoFocus
                              value={editingSubName}
                              onChange={(e) => setEditingSubName(e.target.value)}
                              aria-label="Edit subcategory name"
                              className="w-28 bg-transparent text-xs font-medium text-m3-ink outline-none"
                            />
                            <button
                              type="submit"
                              aria-label="Save subcategory"
                              className="rounded-full p-0.5 text-m3-primary hover:bg-m3-primary-container"
                            >
                              <Check className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingSubId(null);
                                setEditingSubName('');
                              }}
                              aria-label="Cancel editing subcategory"
                              className="rounded-full p-0.5 text-m3-ink-subtle hover:bg-m3-surface-low"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </form>
                        ) : (
                          <span
                            key={sub.id}
                            className="inline-flex items-center gap-1 rounded-full border border-m3-outline bg-white py-1 pl-3 pr-1.5 text-xs font-medium text-m3-ink"
                          >
                            {sub.name}
                            <button
                              type="button"
                              onClick={() => {
                                setEditingSubId(sub.id);
                                setEditingSubName(sub.name);
                              }}
                              aria-label={`Edit ${sub.name}`}
                              className="rounded-full p-0.5 text-m3-ink-subtle hover:bg-m3-primary-container/60 hover:text-m3-primary"
                            >
                              <Pencil className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteSubWithWarning(sub)}
                              aria-label={`Remove ${sub.name}`}
                              className="rounded-full p-0.5 text-m3-ink-subtle hover:bg-m3-error-container hover:text-m3-error"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </span>
                        ),
                      )}
                      {subs.length === 0 && (
                        <span className="text-xs text-slate-400">No subcategories yet.</span>
                      )}
                    </div>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const trimmed = newSubName.trim();
                        if (!trimmed) return;
                        onAddSubcategory(cat.id, trimmed);
                        setNewSubName('');
                      }}
                      className="mt-3 flex gap-2"
                    >
                      <input
                        type="text"
                        value={newSubName}
                        onChange={(e) => setNewSubName(e.target.value)}
                        placeholder={`Add subcategory to ${cat.name}...`}
                        className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-emerald-500"
                      />
                      <button
                        type="submit"
                        className="rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-800"
                      >
                        Add
                      </button>
                    </form>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Account & Export Card */}
      <section className="rounded-[28px] border border-m3-outline bg-m3-surface p-5">
        <h3 className="text-sm font-bold text-m3-ink">Account & Export</h3>
        <p className="mt-0.5 text-xs text-m3-ink-muted">
          Signed in as <span className="font-semibold text-m3-ink">{userEmail}</span> · Synced live with Supabase ({expenses.length} expenses in {household.name}, totaling{' '}
          {formatINR(expenses.reduce((s, e) => s + e.amount, 0), household.currency)}).
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-2 rounded-full border border-m3-outline bg-m3-surface-low px-4 py-2 text-xs font-semibold text-m3-ink transition hover:bg-m3-surface-high"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-2 rounded-full border border-m3-outline bg-m3-surface px-4 py-2 text-xs font-semibold text-m3-ink-muted transition hover:bg-m3-error-container hover:text-m3-error"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </div>
      </section>

      {/* Category Add/Edit Modal */}
      {catFormOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/45 p-0 backdrop-blur-xs sm:items-center sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCatFormOpen(false);
          }}
        >
          <form
            onSubmit={handleSaveCategory}
            className="w-full max-w-md rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl"
          >
            <h3 className="text-base font-bold text-slate-900">
              {editingCat ? 'Edit Category' : 'New Category'}
            </h3>

            <div className="mt-4 space-y-4">
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Name
                </label>
                <input
                  type="text"
                  autoFocus
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  placeholder="e.g., Pets, Travel, Education"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Color
                </label>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {COLOR_PALETTE.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setCatColor(c)}
                      className={`h-7 w-7 rounded-full transition ${
                        catColor === c ? 'ring-2 ring-slate-900 ring-offset-2' : ''
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Icon
                </label>
                <div className="mt-1.5 grid grid-cols-5 gap-2">
                  {CATEGORY_ICONS.map(({ key, Icon }) => {
                    const active = catIcon === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setCatIcon(key)}
                        className={`flex h-10 items-center justify-center rounded-xl border transition ${
                          active
                            ? 'border-slate-900 bg-slate-900 text-white'
                            : 'border-slate-100 bg-slate-50 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        <Icon className="h-4.5 w-4.5" />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCatFormOpen(false)}
                className="rounded-xl px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!catName.trim()}
                className="rounded-full bg-m3-primary px-5 py-2 text-sm font-semibold text-white transition hover:bg-m3-primary-hover disabled:opacity-40"
              >
                {editingCat ? 'Save' : 'Create'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
