import { test, expect } from '@playwright/experimental-ct-react';
import PassGate from '../../../src/components/screens/PassGate';

test('shows player name in handoff screen', async ({ mount }) => {
  const component = await mount(
    <PassGate playerName="Player 2" color="#38bdf8">
      <div>Secret content</div>
    </PassGate>
  );
  await expect(component.getByText('Pass to Player 2')).toBeVisible();
});

test('children are hidden before ready button is clicked', async ({ mount }) => {
  const component = await mount(
    <PassGate playerName="Player 2" color="#38bdf8">
      <div>Secret content</div>
    </PassGate>
  );
  await expect(component.getByText('Secret content')).not.toBeAttached();
});

test('clicking ready reveals children', async ({ mount }) => {
  const component = await mount(
    <PassGate playerName="Player 2" color="#38bdf8">
      <div>Secret content</div>
    </PassGate>
  );
  await component.getByRole('button', { name: /I'm Player 2/i }).click();
  await expect(component.getByText('Secret content')).toBeVisible();
});
