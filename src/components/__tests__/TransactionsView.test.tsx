import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TransactionsView } from '../TransactionsView';
import { mockCategories, mockExpenses, mockMembers, mockSubcategories } from '../../test/fixtures';

describe('TransactionsView', () => {
  it('shows monthly total and switches between Daily, Calendar, and Monthly views', async () => {
    const user = userEvent.setup();
    const onEditExpense = vi.fn();
    const onAddForDate = vi.fn();

    render(
      <TransactionsView
        currency="₹"
        year={2026}
        monthIndex={11}
        expenses={mockExpenses}
        categories={mockCategories}
        subcategories={mockSubcategories}
        members={mockMembers}
        onChangeMonth={vi.fn()}
        onEditExpense={onEditExpense}
        onAddForDate={onAddForDate}
      />,
    );

    // Total of 1450 + 18000 = 19,450
    expect(screen.getByText('₹19,450')).toBeInTheDocument();
    expect(screen.getByText('Fresh vegetables')).toBeInTheDocument();

    // Clicking an expense triggers edit
    await user.click(screen.getByText('Fresh vegetables'));
    expect(onEditExpense).toHaveBeenCalledWith(mockExpenses[0]);

    // Calendar tab shows day total and Add button for selected day
    await user.click(screen.getByRole('button', { name: 'Calendar' }));
    expect(screen.getByText('18k')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /10/ }));
    await user.click(screen.getByRole('button', { name: 'Add' }));
    expect(onAddForDate).toHaveBeenCalledWith('2026-12-10');

    // Monthly tab shows Dec total
    await user.click(screen.getByRole('button', { name: 'Monthly' }));
    expect(screen.getByText('Year Overview')).toBeInTheDocument();
    expect(screen.getAllByText('₹19,450').length).toBeGreaterThanOrEqual(1);
  });
});
