import { test, expect } from '@playwright/experimental-ct-react';
import { SetupScreenStory, SetupScreenWithCallbackStory } from './SetupScreenStories';

test('renders player count buttons 1 through 8', async ({ mount }) => {
  const component = await mount(<SetupScreenStory />);
  for (const n of [1, 2, 3, 4, 5, 6, 7, 8]) {
    await expect(component.getByText(String(n))).toBeVisible();
  }
});

test('start button is disabled before mode is selected', async ({ mount }) => {
  const component = await mount(<SetupScreenStory />);
  const btn = component.getByRole('button', { name: 'Select a mode to begin' });
  await expect(btn).toBeDisabled();
});

test('start button is enabled after selecting AI mode', async ({ mount }) => {
  const component = await mount(<SetupScreenStory />);
  await component.getByText('AI gives clues').click();
  const btn = component.getByRole('button', { name: 'Start Game →' });
  await expect(btn).toBeEnabled();
});

test('start button is enabled after selecting Players mode', async ({ mount }) => {
  const component = await mount(<SetupScreenStory />);
  await component.getByText('Players give clues').click();
  const btn = component.getByRole('button', { name: 'Start Game →' });
  await expect(btn).toBeEnabled();
});

test('calls onStart with selected mode and player count', async ({ mount }) => {
  const component = await mount(<SetupScreenWithCallbackStory />);
  await component.getByText('AI gives clues').click();
  await component.getByText('3').click();
  await component.getByRole('button', { name: 'Start Game →' }).click();
  await expect(component.getByTestId('callback-result')).toHaveText('ai:3');
});
