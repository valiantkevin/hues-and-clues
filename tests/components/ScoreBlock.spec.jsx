import { test, expect } from '@playwright/experimental-ct-react';
import ScoreBlock from '../../src/components/ScoreBlock';

test('pts=3 shows Spot on!', async ({ mount }) => {
  const component = await mount(<ScoreBlock label="Player 1" color="#f97316" pts={3} />);
  await expect(component.getByText('Spot on!')).toBeVisible();
});

test('pts=2 shows Close!', async ({ mount }) => {
  const component = await mount(<ScoreBlock label="Player 1" color="#f97316" pts={2} />);
  await expect(component.getByText('Close!')).toBeVisible();
});

test('pts=1 shows Near', async ({ mount }) => {
  const component = await mount(<ScoreBlock label="Player 1" color="#f97316" pts={1} />);
  await expect(component.getByText('Near')).toBeVisible();
});

test('pts=0 shows Miss', async ({ mount }) => {
  const component = await mount(<ScoreBlock label="Player 1" color="#f97316" pts={0} />);
  await expect(component.getByText('Miss')).toBeVisible();
});

test('custom note overrides default label', async ({ mount }) => {
  const component = await mount(<ScoreBlock label="Player 1" color="#f97316" pts={3} note="Perfect!" />);
  await expect(component.getByText('Perfect!')).toBeVisible();
  await expect(component.getByText('Spot on!')).not.toBeVisible();
});
