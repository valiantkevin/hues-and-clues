import { useState } from 'react';
import GuessScreen from '../../../src/components/screens/GuessScreen';

const baseProps = {
  clues: { clue1: 'ocean', clue2: 'ember' },
  playerName: 'Player 1',
  playerColor: '#f97316',
  playerColors: ['#f97316'],
};

export function GuessScreenBaseStory() {
  return (
    <GuessScreen
      {...baseProps}
      getOverlay={() => []}
      onConfirm={() => {}}
    />
  );
}

export function GuessScreenConfirmStory() {
  const [confirmed, setConfirmed] = useState(null);
  return (
    <div>
      <div data-testid="confirmed-id">{confirmed === null ? 'null' : String(confirmed)}</div>
      <GuessScreen
        {...baseProps}
        getOverlay={() => []}
        onConfirm={id => setConfirmed(id)}
      />
    </div>
  );
}
