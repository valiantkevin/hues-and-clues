import { useState } from 'react';
import ClueEntryScreen from '../../../src/components/screens/ClueEntryScreen';

const baseProps = {
  targetId: 50,
  playerIndex: 0,
  playerCount: 2,
  playerColor: '#f97316',
};

export function ClueEntryErrorStory() {
  return (
    <ClueEntryScreen
      {...baseProps}
      onLockIn={async () => ({ ok: false, reason: 'Color names not allowed' })}
    />
  );
}

export function ClueEntrySuccessStory() {
  const [submitted, setSubmitted] = useState('');
  return (
    <div>
      <div data-testid="submitted-value">{submitted}</div>
      <ClueEntryScreen
        {...baseProps}
        onLockIn={async (word) => { setSubmitted(word); return { ok: true }; }}
      />
    </div>
  );
}
