import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QuickEntryModal } from '../QuickEntryModal';
import { mockCategories, mockExpenses, mockMembers, mockSubcategories } from '../../test/fixtures';

describe('QuickEntryModal', () => {
  it('validates amount and saves a new expense with subcategory and member', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    const onClose = vi.fn();

    render(
      <QuickEntryModal
        open
        currency="₹"
        categories={mockCategories}
        subcategories={mockSubcategories}
        members={mockMembers}
        defaultMemberId="m-1"
        defaultDate="2026-12-20"
        editingExpense={null}
        onClose={onClose}
        onSave={onSave}
        onDelete={vi.fn()}
      />,
    );

    // Submitting with empty amount shows validation error
    await user.click(screen.getByRole('button', { name: 'Save Expense' }));
    expect(screen.getByText(/valid amount greater than 0/i)).toBeInTheDocument();
    expect(onSave).not.toHaveBeenCalled();

    // Fill amount, pick subcategory & member, add note
    await user.type(screen.getByPlaceholderText('0'), '550');
    await user.click(screen.getByRole('button', { name: 'Groceries' }));
    await user.click(screen.getByRole('button', { name: /Priya/i }));
    await user.type(screen.getByPlaceholderText(/Vegetables/i), 'Milk & fruit');
    await user.click(screen.getByRole('button', { name: 'Save Expense' }));

    expect(onSave).toHaveBeenCalledWith({
      id: undefined,
      amount: 550,
      category_id: 'c-food',
      subcategory_id: 's-groc',
      member_id: 'm-2',
      note: 'Milk & fruit',
      spent_at: '2026-12-20',
    });
    expect(onClose).toHaveBeenCalled();
  });

  it('supports deleting an existing expense in edit mode', async () => {
    const user = userEvent.setup();
    const onDelete = vi.fn();
    const onClose = vi.fn();

    render(
      <QuickEntryModal
        open
        currency="₹"
        categories={mockCategories}
        subcategories={mockSubcategories}
        members={mockMembers}
        defaultMemberId="m-1"
        editingExpense={mockExpenses[0]}
        onClose={onClose}
        onSave={vi.fn()}
        onDelete={onDelete}
      />,
    );

    expect(screen.getByText('Edit Expense')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Delete expense' }));

    expect(onDelete).toHaveBeenCalledWith('e-1');
    expect(onClose).toHaveBeenCalled();
  });
});
