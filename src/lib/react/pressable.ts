import type React from 'react';

/* Makes a button of what can't be one: text that wraps with the line around it, or a box that holds other boxes. */
export default function pressable(onPress: () => void) {
  return {
    role: 'button',
    tabIndex: 0,
    onClick: onPress,
    onKeyDown: (event: React.KeyboardEvent<HTMLElement>) => {
      if (event.target !== event.currentTarget || (event.key !== 'Enter' && event.key !== ' ')) {
        return;
      }
      event.preventDefault();
      onPress();
    },
  };
}
