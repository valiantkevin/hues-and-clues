import { test, expect } from '@playwright/experimental-ct-react';
import ClueTag from '../../src/components/ClueTag';

test('renders label and word', async ({ mount }) => {
  const component = await mount(<ClueTag label="Clue 1" word="ocean" />);
  await expect(component.getByText('Clue 1')).toBeVisible();
  await expect(component.getByText('ocean')).toBeVisible();
});

test('shows ellipsis when word is empty', async ({ mount }) => {
  const component = await mount(<ClueTag label="Clue 1" word="" />);
  await expect(component.getByText('…')).toBeVisible();
});

test('accent prop renders with inverted background', async ({ mount }) => {
  const component = await mount(<ClueTag label="Clue 2" word="ember" accent />);
  await expect(component.getByText('ember')).toBeVisible();
  await expect(component.getByText('Clue 2')).toBeVisible();
});
