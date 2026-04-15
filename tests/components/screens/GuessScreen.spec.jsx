import { test, expect } from '@playwright/experimental-ct-react';
import { GuessScreenBaseStory, GuessScreenConfirmStory } from './GuessScreenStories';

test('renders both clue words', async ({ mount }) => {
  const component = await mount(<GuessScreenBaseStory />);
  await expect(component.getByText('ocean')).toBeVisible();
  await expect(component.getByText('ember')).toBeVisible();
});

test('confirm button starts disabled', async ({ mount }) => {
  const component = await mount(<GuessScreenBaseStory />);
  await expect(component.locator('[data-testid="confirm-guess"]')).toBeDisabled();
});

test('clicking a cell enables the confirm button', async ({ mount }) => {
  const component = await mount(<GuessScreenBaseStory />);
  await component.locator('[data-testid="grid-cell"]').first().click();
  await expect(component.locator('[data-testid="confirm-guess"]')).not.toBeDisabled();
});

test('confirm fires onConfirm with the selected cell id', async ({ mount }) => {
  const component = await mount(<GuessScreenConfirmStory />);
  await component.locator('[data-testid="grid-cell"]').first().click();
  await component.locator('[data-testid="confirm-guess"]').click();
  await expect(component.locator('[data-testid="confirmed-id"]')).toHaveText('0');
});
