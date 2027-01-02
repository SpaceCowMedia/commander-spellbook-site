import React, { useMemo, useRef, useState } from 'react';
import Select, {
  components,
  IndicatorsContainerProps,
  MenuListProps,
  SelectInstance,
  StylesConfig,
  ValueContainerProps,
} from 'react-select';
import { ZoneLocationsEnum } from '@space-cow-media/spellbook-client';
import Reveal from 'components/layout/Reveal/Reveal';
import useSettled from 'lib/react/useSettled';

interface ZoneOption {
  value: string;
  label: string;
}

interface Props {
  id: string;
  'aria-invalid'?: boolean;
  value: ZoneLocationsEnum[];
  onChange: (zones: ZoneLocationsEnum[]) => void;
}

const ZONE_OPTIONS: ZoneOption[] = [
  { value: 'H', label: 'Hand' },
  { value: 'B', label: 'Battlefield' },
  { value: 'G', label: 'Graveyard' },
  { value: 'L', label: 'Library' },
  { value: 'E', label: 'Exile' },
  { value: 'C', label: 'Command Zone' },
];

// The zones picked, or the placeholder, which lies where they would be, and then the input.
const ValueContainer: React.FC<ValueContainerProps<ZoneOption, true>> = ({ children, ...props }) => {
  const parts = React.Children.toArray(children);
  const input = parts.pop();
  return (
    <components.ValueContainer {...props}>
      <Reveal inline fade={!props.hasValue}>
        {parts}
      </Reveal>
      {input}
    </components.ValueContainer>
  );
};

const IndicatorsContainer: React.FC<IndicatorsContainerProps<ZoneOption, true>> = ({ children, ...props }) => {
  const [clear, ...others] = children as React.ReactNode[];
  return (
    <components.IndicatorsContainer {...props}>
      <Reveal inline>{clear}</Reveal>
      {React.Children.toArray(others)}
    </components.IndicatorsContainer>
  );
};

const MenuList: React.FC<MenuListProps<ZoneOption, true>> = ({ children, ...props }) => (
  <components.MenuList {...props}>
    <Reveal>{children}</Reveal>
  </components.MenuList>
);

const COMPONENTS = { ValueContainer, IndicatorsContainer, MenuList };

/* The zones a card must be in. Its menu stays mounted until it has faded out. */
const ZoneSelect: React.FC<Props> = ({ id, 'aria-invalid': invalid, value, onChange }) => {
  const select = useRef<SelectInstance<ZoneOption, true>>(null);
  const [menu, setMenu] = useState<'open' | 'closing' | 'closed'>('closed');

  useSettled(
    useMemo(
      () => ({
        get current() {
          return select.current?.menuListRef?.parentElement ?? null;
        },
      }),
      [],
    ),
    menu === 'closing' && menu,
    () => setMenu('closed'),
  );

  const styles: StylesConfig<ZoneOption, true> = {
    control: (base, { isFocused }) => ({
      ...base,
      background: 'inherit',
      borderColor: isFocused ? 'var(--field-color)' : 'inherit',
      borderRadius: menu === 'open' ? 'var(--radius-xl) var(--radius-xl) 0 0' : 'var(--radius-xl)',
      boxShadow: isFocused ? '0 0 0 2px var(--field-ring)' : 'none',
      transition:
        'border-color 150ms ease-in-out, box-shadow 150ms ease-in-out, border-radius var(--crossfade-duration) var(--tab-slide-easing)',
      '&:hover': {},
    }),
    valueContainer: (base) => ({ ...base, display: 'flex', padding: '2px 10px' }),
    placeholder: (base) => ({
      ...base,
      color: 'color-mix(in oklab, currentcolor 60%, transparent)',
      position: 'absolute',
      top: '50%',
      translate: '0 -50%',
      maxWidth: 'calc(100% - 20px)',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
    }),
    menu: (base) => ({
      ...base,
      background: 'inherit',
      border: '1px solid var(--field-color)',
      borderRadius: '0 0 var(--radius-xl) var(--radius-xl)',
      boxShadow: '0 0 0 2px var(--field-ring), var(--shadow-lg)',
      marginTop: -1,
      overflow: 'hidden',
      opacity: menu === 'open' ? 1 : 0,
      pointerEvents: menu === 'open' ? undefined : 'none',
      transition: 'opacity var(--crossfade-duration) ease-in-out',
      '@starting-style': { opacity: 0 },
      '@media (prefers-reduced-motion: no-preference)': {
        clipPath: menu === 'open' ? 'inset(0 -1rem -1rem)' : 'inset(0 -1rem 100%)',
        transition:
          'opacity var(--crossfade-duration) ease-in-out, clip-path var(--crossfade-duration) var(--tab-slide-easing)',
        '@starting-style': { clipPath: 'inset(0 -1rem 100%)' },
      },
    }),
    menuList: (base) => ({ ...base, padding: 0 }),
    option: (base, state) => ({
      ...base,
      background: undefined,
      backgroundColor: state.isFocused ? 'var(--color-link)' : 'transparent',
      color: state.isFocused ? 'var(--color-white)' : 'inherit',
      outline: state.isFocused ? '2px solid transparent' : undefined,
      outlineOffset: -2,
      transition: 'color 100ms ease-in-out, background-color 100ms ease-in-out',
    }),
  };

  return (
    <Select
      ref={select}
      inputId={id}
      aria-invalid={invalid}
      placeholder="Select one or more zones..."
      isMulti
      options={ZONE_OPTIONS}
      onChange={(zones) =>
        onChange(zones.map((zone) => ZoneLocationsEnum[zone.value as keyof typeof ZoneLocationsEnum]))
      }
      value={value.map(
        (zone) => ZONE_OPTIONS.find((option) => option.value === zone) ?? { value: 'N/A', label: 'N/A' },
      )}
      className="inputControl"
      components={COMPONENTS}
      menuIsOpen={menu !== 'closed'}
      onMenuOpen={() => setMenu('open')}
      onMenuClose={() => setMenu((current) => (current === 'open' ? 'closing' : current))}
      styles={styles}
    />
  );
};

export default ZoneSelect;
