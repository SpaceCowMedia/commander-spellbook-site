import { useState } from 'react';

let lastKey = 0;
const newKeys = (count: number) => Array.from({ length: count }, () => ++lastKey);

// Keys for the rows of an editable list, kept in step with its values by hand, so that removing a row leaves the
// others mounted with their focus and input state.
export default function useRowKeys(initialCount: number) {
  const [keys, setKeys] = useState(() => newKeys(initialCount));
  return {
    keys,
    add: (index?: number) => {
      const [key] = newKeys(1);
      setKeys((current) => current.toSpliced(index ?? current.length, 0, key));
    },
    remove: (index: number) => setKeys((current) => current.filter((_, i) => i !== index)),
    reset: (count: number) => setKeys(newKeys(count)),
  };
}
