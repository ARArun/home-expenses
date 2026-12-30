import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SettingsView } from '../SettingsView';
import {
  mockAdmin,
  mockCategories,
  mockExpenses,
  mockHousehold,
  mockInvites,
  mockMember,
  mockMembers,
  mockSubcategories,
} from '../../test/fixtures';

function renderSettings(currentMember = mockAdmin, overrides: Record<string, unknown> = {}) {
  const props = {
    household: mockHousehold,
    currentMember,
    members: mockMembers,
    invites: mockInvites,
    categories: mockCategories,
    subcategories: mockSubcategories,
    expenses: mockExpenses,
    onRenameHousehold: vi.fn(),
    onInviteEmail: vi.fn(),
    onRevokeInvite: vi.fn(),
    onToggleRole: vi.fn(),
    onRemoveMember: vi.fn(),
    onLeaveHousehold: vi.fn(),
    onAddCategory: vi.fn(),
    onUpdateCategory: vi.fn(),
    onDeleteCategory: vi.fn(),
    onAddSubcategory: vi.fn(),
    onUpdateSubcategory: vi.fn(),
    onDeleteSubcategory: vi.fn(),
    userEmail: currentMember.email,
    onSignOut: vi.fn(),
    canLeaveHousehold: false,
    ...overrides,
  };
  return { ...render(<SettingsView {...props} />), props };
}

describe('SettingsView', () => {
  it('shows invite controls for admins and validates duplicate/existing emails', async () => {
    const user = userEvent.setup();
    const { props } = renderSettings(mockAdmin);

    expect(screen.getByText(/Invite family member by email/i)).toBeInTheDocument();
    const input = screen.getByPlaceholderText('name@gmail.com');

    // Duplicate member email
    await user.type(input, 'priya@example.com');
    await user.click(screen.getByRole('button', { name: 'Invite' }));
    expect(screen.getByText(/already a member/i)).toBeInTheDocument();
    expect(props.onInviteEmail).not.toHaveBeenCalled();

    // Valid new invite
    await user.clear(input);
    await user.type(input, 'NewFamily@Gmail.com');
    await user.click(screen.getByRole('button', { name: 'Invite' }));
    expect(props.onInviteEmail).toHaveBeenCalledWith('newfamily@gmail.com');
  });

  it('hides admin invite and member management controls from regular members', () => {
    renderSettings(mockMember);

    expect(screen.queryByText(/Invite family member by email/i)).not.toBeInTheDocument();
    expect(screen.queryByTitle('Remove member')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Rename household')).not.toBeInTheDocument();
    // Members can still manage categories
    expect(screen.getByRole('button', { name: 'New' })).toBeInTheDocument();
  });

  it('allows creating a category and signing out', async () => {
    const user = userEvent.setup();
    const { props } = renderSettings(mockAdmin);

    await user.click(screen.getByRole('button', { name: 'New' }));
    await user.type(screen.getByPlaceholderText(/Pets, Travel/i), 'Education');
    await user.click(screen.getByRole('button', { name: 'Create' }));
    expect(props.onAddCategory).toHaveBeenCalledWith('Education', expect.any(String), expect.any(String));

    await user.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(props.onSignOut).toHaveBeenCalled();
  });

  it('allows renaming a subcategory inline', async () => {
    const user = userEvent.setup();
    const { props } = renderSettings(mockAdmin);

    // Expand Food category
    await user.click(screen.getByRole('button', { name: /Food/i }));
    await user.click(screen.getByRole('button', { name: 'Edit Groceries' }));

    const input = screen.getByLabelText('Edit subcategory name');
    await user.clear(input);
    await user.type(input, 'Fresh Produce');
    await user.click(screen.getByRole('button', { name: 'Save subcategory' }));

    expect(props.onUpdateSubcategory).toHaveBeenCalledWith('s-groc', 'Fresh Produce');
  });
});
