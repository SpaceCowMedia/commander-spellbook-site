import React from 'react';
import FadingImage from 'components/ui/FadingImage/FadingImage';
import classNames from 'lib/react/classNames';
import { CardSymbol, getCardSymbolUrl } from 'lib/symbols/symbology';

interface Props {
  symbol: CardSymbol;
  className?: string;
  ariaHidden?: boolean;
}

const MagicSymbol: React.FC<Props> = ({ symbol, className, ariaHidden }) => (
  <FadingImage
    src={getCardSymbolUrl(symbol)}
    alt={symbol.english}
    className={classNames('aspect-[auto_1]', className)}
    aria-hidden={ariaHidden}
  />
);

export default MagicSymbol;
