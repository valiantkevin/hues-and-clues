import { useState } from 'react';
import SetupScreen from '../../../src/components/screens/SetupScreen';

export function SetupScreenStory() {
  return <SetupScreen onStart={() => {}} />;
}

export function SetupScreenWithCallbackStory() {
  const [result, setResult] = useState(null);
  return (
    <div>
      <div data-testid="callback-result">{result === null ? 'none' : result}</div>
      <SetupScreen onStart={(mode, count) => setResult(`${mode}:${count}`)} />
    </div>
  );
}
