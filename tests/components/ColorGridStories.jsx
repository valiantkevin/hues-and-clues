import { useState } from 'react';
import ColorGrid from '../../src/components/ColorGrid';

export function GridStory() {
  const [hovered, setHovered] = useState(null);
  return (
    <ColorGrid
      getOverlay={() => []}
      isClickable={false}
      onCell={() => {}}
      hovered={hovered}
      setHovered={setHovered}
      playerColors={[]}
    />
  );
}

export function ClickableGridStory() {
  const [hovered, setHovered] = useState(null);
  const [clicked, setClicked] = useState(null);
  return (
    <div>
      <div data-testid="clicked-value">{clicked === null ? 'null' : String(clicked)}</div>
      <ColorGrid
        getOverlay={() => []}
        isClickable={true}
        onCell={id => setClicked(id)}
        hovered={hovered}
        setHovered={setHovered}
        playerColors={[]}
      />
    </div>
  );
}

export function NonClickableGridStory() {
  const [hovered, setHovered] = useState(null);
  const [clicked, setClicked] = useState(null);
  return (
    <div>
      <div data-testid="clicked-value">{clicked === null ? 'null' : String(clicked)}</div>
      <ColorGrid
        getOverlay={() => []}
        isClickable={false}
        onCell={id => setClicked(id)}
        hovered={hovered}
        setHovered={setHovered}
        playerColors={[]}
      />
    </div>
  );
}

export function OverlayGridStory() {
  const [hovered, setHovered] = useState(null);
  return (
    <ColorGrid
      getOverlay={id => id === 0 ? ['p0'] : []}
      isClickable={false}
      onCell={() => {}}
      hovered={hovered}
      setHovered={setHovered}
      playerColors={['#f97316']}
    />
  );
}
