import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StatsView } from '../StatsView';
import { mockCategories, mockExpenses, mockMembers, mockSubcategories } from '../../test/fixtures';

describe('StatsView', () => {
  it('renders category & member breakdowns and supports subcategory drilldown', async () => {
    const user = userEvent.setup();

    render(
      <StatsView
        currency="₹"
        year={2026}
        monthIndex={11}
        expenses={mockExpenses}
        categories={mockCategories}
        subcategories={mockSubcategories}
        members={mockMembers}
        onChangeMonth={vi.fn()}
      />,
    );

    expect(screen.getByText('₹19,450 spent')).toBeInTheDocument();
    expect(screen.getByText('By Family Member')).toBeInTheDocument();
    expect(screen.getByText('Arun')).toBeInTheDocument();
    expect(screen.getByText('Priya')).toBeInTheDocument();

    // Drill down into Food subcategories
    await user.click(screen.getByRole('button', { name: /Food/i }));
    expect(screen.getByText('Food Subcategories')).toBeInTheDocument();
    expect(screen.getByText('Groceries')).toBeInTheDocument();
  });

  it('shows empty state when a month has no expenses', () => {
    render(
      <StatsView
        currency="₹"
        year={2026}
        monthIndex={0}
        expenses={mockExpenses}
        categories={mockCategories}
        subcategories={mockSubcategories}
        members={mockMembers}
        onChangeMonth={vi.fn()}
      />,
    );

    expect(screen.getByText('No spending data yet')).toBeInTheDocument();
  });
});
