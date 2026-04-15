import { test, expect } from '@playwright/experimental-ct-react';
import ClueEntryScreen from '../../../src/components/screens/ClueEntryScreen';
import { ClueEntryErrorStory, ClueEntrySuccessStory } from './ClueEntryScreenStories';

const baseProps = {
  targetId: 50,
  playerIndex: 0,
  playerCount: 2,
  playerColor: '#f97316',
  onLockIn: async () => ({ ok: true }),
};

test('shows the secret color swatch', async ({ mount }) => {
  const component = await mount(<ClueEntryScreen {...baseProps} />);
  // Swatch renders a 48×48 colored div — check its container is present
  const swatch = component.locator('div[style*="width: 48px"]').first();
  await expect(swatch).toBeVisible();
});

test('shows player progress indicator', async ({ mount }) => {
  const component = await mount(<ClueEntryScreen {...baseProps} />);
  await expect(component.getByText(/1 of 2/)).toBeVisible();
});

test('lock-in button is disabled when input is empty', async ({ mount }) => {
  const component = await mount(<ClueEntryScreen {...baseProps} />);
  await expect(component.locator('[data-testid="lock-in-btn"]')).toBeDisabled();
});

test('lock-in button is enabled when input has text', async ({ mount }) => {
  const component = await mount(<ClueEntryScreen {...baseProps} />);
  await component.locator('[data-testid="clue-input"]').fill('ocean');
  await expect(component.locator('[data-testid="lock-in-btn"]')).not.toBeDisabled();
});

test('shows error when onLockIn returns not ok', async ({ mount }) => {
  const component = await mount(<ClueEntryErrorStory />);
  await component.locator('[data-testid="clue-input"]').fill('red');
  await component.locator('[data-testid="lock-in-btn"]').click();
  await expect(component.locator('[data-testid="clue-error"]')).toContainText('Color names not allowed');
});

test('clears input after successful lock-in', async ({ mount }) => {
  const component = await mount(<ClueEntrySuccessStory />);
  await component.locator('[data-testid="clue-input"]').fill('ocean');
  await component.locator('[data-testid="lock-in-btn"]').click();
  await expect(component.locator('[data-testid="clue-input"]')).toHaveValue('');
  await expect(component.locator('[data-testid="submitted-value"]')).toHaveText('ocean');
});
