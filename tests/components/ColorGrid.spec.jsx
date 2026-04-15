import { test, expect } from '@playwright/experimental-ct-react';
import { GridStory, ClickableGridStory, NonClickableGridStory, OverlayGridStory } from '../../src/components/ColorGridStories';

test('renders 100 cells', async ({ mount }) => {
  const component = await mount(<GridStory />);
  await expect(component.locator('[data-testid="grid-cell"]')).toHaveCount(100);
});

test('renders column labels A through J', async ({ mount }) => {
  const component = await mount(<GridStory />);
  for (const label of ['A','B','C','D','E','F','G','H','I','J']) {
    await expect(component.locator(`[data-testid="col-label-${label}"]`)).toBeVisible();
  }
});

test('renders row labels 1 through 10', async ({ mount }) => {
  const component = await mount(<GridStory />);
  for (const label of ['1','2','3','4','5','6','7','8','9','10']) {
    await expect(component.locator(`[data-testid="row-label-${label}"]`)).toBeVisible();
  }
});

test('calls onCell with cell id when isClickable=true', async ({ mount }) => {
  const component = await mount(<ClickableGridStory />);
  await component.locator('[data-testid="grid-cell"]').first().click();
  await expect(component.locator('[data-testid="clicked-value"]')).toHaveText('0');
});

test('does not call onCell when isClickable=false', async ({ mount }) => {
  const component = await mount(<NonClickableGridStory />);
  await component.locator('[data-testid="grid-cell"]').first().click();
  await expect(component.locator('[data-testid="clicked-value"]')).toHaveText('null');
});

test('renders player dot overlay at the specified cell id', async ({ mount }) => {
  const component = await mount(<OverlayGridStory />);
  await expect(component.locator('[data-testid="player-dot-overlay"]')).toHaveCount(1);
});
