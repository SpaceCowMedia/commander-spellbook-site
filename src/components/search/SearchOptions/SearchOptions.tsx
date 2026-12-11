import React from 'react';
import StyledSelect from 'components/ui/StyledSelect/StyledSelect';
import { ORDER_OPTIONS, SORT_OPTIONS } from 'lib/sorting';
import VariantGroupingSwitch from 'components/search/VariantGroupingSwitch/VariantGroupingSwitch';
import Icon from 'components/ui/Icon/Icon';
import classNames from 'lib/react/classNames';
import styles from './searchOptions.module.scss';

export interface SearchOptionsProps {
  sort: string;
  order: string;
  groupByCombo: boolean;
  onSortChange: (sort: string) => unknown;
  onOrderChange: (order: string) => unknown;
  onGroupByComboChange: (groupByCombo: boolean) => unknown;
  // Shows a button that lifts the filter keeping only the variants of one combo.
  onClearVariantFilter?: () => unknown;
  // Tells the selects apart from those of other results on the same page.
  idPrefix?: string;
  // Follows the selects in the bar, like the buttons turning the pages.
  children?: React.ReactNode;
}

const SearchOptions: React.FC<SearchOptionsProps> = ({
  sort,
  order,
  groupByCombo,
  onSortChange,
  onOrderChange,
  onGroupByComboChange,
  onClearVariantFilter,
  idPrefix = '',
  children,
}) => (
  <div className="border-b border-light">
    <div className={classNames('container', styles.bar)}>
      <div className={styles.sort}>
        <div aria-hidden="true">Sorted by</div>
        <StyledSelect
          value={sort}
          id={`${idPrefix}sort-combos-select`}
          onChange={onSortChange}
          selectBackgroundClassName={styles.select}
          label="Change how combos are sorted"
          options={SORT_OPTIONS}
        />
        <div className="hidden sm:block" aria-hidden="true">
          :
        </div>
        <StyledSelect
          id={`${idPrefix}order-combos-select`}
          value={order}
          onChange={onOrderChange}
          selectBackgroundClassName={styles.select}
          label="Change sort direction, ascending or descending"
          options={ORDER_OPTIONS}
        />
      </div>
      <VariantGroupingSwitch
        id={`${idPrefix}variant-grouping`}
        value={groupByCombo ? 'combo' : 'ungrouped'}
        onChange={(grouping) => onGroupByComboChange(grouping === 'combo')}
      />
      {onClearVariantFilter && (
        <button type="button" onClick={onClearVariantFilter} className={styles.clearVariantFilter}>
          <Icon name="cross" />
          Clear variant filter
        </button>
      )}
      {children}
    </div>
  </div>
);

export default SearchOptions;
