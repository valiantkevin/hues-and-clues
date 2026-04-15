import { test, expect } from '@playwright/experimental-ct-react';
import ScoreRevealScreen from '../../../src/components/screens/ScoreRevealScreen';

const baseProps = {
  targetId: 55,
  guesses: [55, 57],
  names: ['Player 1', 'Player 2'],
  colors: ['#f97316', '#38bdf8'],
  onNext: () => {},
  isLast: false,
};

test('renders one score entry per player', async ({ mount }) => {
  const component = await mount(<ScoreRevealScreen {...baseProps} />);
  await expect(component.getByText('Player 1')).toBeVisible();
  await expect(component.getByText('Player 2')).toBeVisible();
});

test('shows Next Round button on non-final round', async ({ mount }) => {
  const component = await mount(<ScoreRevealScreen {...baseProps} isLast={false} />);
  await expect(component.getByRole('button', { name: /next round/i })).toBeVisible();
});

test('shows See Final Score button on final round', async ({ mount }) => {
  const component = await mount(<ScoreRevealScreen {...baseProps} isLast={true} />);
  await expect(component.getByRole('button', { name: /see final score/i })).toBeVisible();
});

test('calls onNext when button is clicked', async ({ mount }) => {
  let clicked = false;
  const component = await mount(
    <ScoreRevealScreen {...baseProps} onNext={() => { clicked = true; }} />
  );
  await component.getByRole('button', { name: /next round/i }).click();
  expect(clicked).toBe(true);
});

test('exact guess shows Spot on!', async ({ mount }) => {
  const component = await mount(
    <ScoreRevealScreen {...baseProps} guesses={[55, 57]} />
  );
  // Player 1 guessed 55 = targetId 55 → exact → "Spot on!"
  await expect(component.getByText('Spot on!')).toBeVisible();
});
