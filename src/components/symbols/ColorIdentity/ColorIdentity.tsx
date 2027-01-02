import React from 'react';
import ManaSymbol from 'components/symbols/ManaSymbol/ManaSymbol';
import { ColorEnum } from '@space-cow-media/spellbook-client';

const COLOR_NAMES: Record<string, string> = {
  W: 'white',
  U: 'blue',
  B: 'black',
  R: 'red',
  G: 'green',
  C: 'colorless',
};

interface Props {
  identity: ColorEnum;
  size?: 'medium' | 'small';
}

const ColorIdentity: React.FC<Props> = ({ identity, size = 'medium' }) => {
  const colors = identity.toString().toUpperCase().split('');
  const colorIdentityDescription = colors.map((color) => COLOR_NAMES[color] ?? color).join(', ');

  return (
    <div className="w-full text-center">
      <p className="sr-only">Color Identity: {colorIdentityDescription}</p>
      {colors.map((color) => (
        <ManaSymbol symbol={color} size={size} key={color} ariaHidden />
      ))}
    </div>
  );
};

export default ColorIdentity;
