import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HouseholdSwitcher } from '../HouseholdSwitcher';
import { mockHousehold } from '../../test/fixtures';

const secondHousehold = {
  ...mockHousehold,
  id: 'hh-2',
  name: 'Parents House',
};

describe('HouseholdSwitcher', () => {
  it('switches between households and creates a new one', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    const onCreate = vi.fn();

    render(
      <HouseholdSwitcher
        households={[mockHousehold, secondHousehold]}
        activeHousehold={mockHousehold}
        onSelect={onSelect}
        onCreate={onCreate}
      />,
    );

    await user.click(screen.getByRole('button', { name: /Our Home/i }));
    await user.click(screen.getByRole('button', { name: /Parents House/i }));
    expect(onSelect).toHaveBeenCalledWith('hh-2');

    await user.click(screen.getByRole('button', { name: /Our Home/i }));
    await user.click(screen.getByRole('button', { name: /Create new household/i }));
    await user.type(screen.getByPlaceholderText(/Family Home/i), 'Weekend Villa');
    await user.click(screen.getByRole('button', { name: 'Create' }));
    expect(onCreate).toHaveBeenCalledWith('Weekend Villa');
  });
});
