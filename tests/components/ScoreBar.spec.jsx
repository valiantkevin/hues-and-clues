import { test, expect } from '@playwright/experimental-ct-react';
import ScoreBar from '../../src/components/ScoreBar';

const props = {
  names: ['Player 1', 'Player 2'],
  colors: ['#f97316', '#38bdf8'],
  scores: [5, 3],
  round: 2,
};

test('renders all player names', async ({ mount }) => {
  const component = await mount(<ScoreBar {...props} />);
  await expect(component.getByText('Player 1')).toBeVisible();
  await expect(component.getByText('Player 2')).toBeVisible();
});

test('renders all player scores', async ({ mount }) => {
  const component = await mount(<ScoreBar {...props} />);
  await expect(component.getByText('5', { exact: true })).toBeVisible();
  await expect(component.getByText('3', { exact: true })).toBeVisible();
});

test('renders round display', async ({ mount }) => {
  const component = await mount(<ScoreBar {...props} />);
  await expect(component.getByText('Round 2/5')).toBeVisible();
});
