import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import pluralize from 'pluralize';
import { Deck, Variant, VariantsApi, VariantsListRequest } from '@space-cow-media/spellbook-client';
import ComboResults from 'components/search/ComboResults/ComboResults';
import StyledSelect from 'components/ui/StyledSelect/StyledSelect';
import Loader from 'components/ui/Loader/Loader';
import { apiConfiguration } from 'services/api.service';
import { DEFAULT_ORDER, DEFAULT_SORT } from 'lib/constants';
import { ORDER_OPTIONS, SORT_OPTIONS, toApiOrdering } from 'lib/sorting';
import { formatCount } from 'lib/seo';
import styles from './comboExplorer.module.scss';

interface Props {
  id: string;
  title: string;
  note: (count: number) => string;
  /* What the listed combos are called, in the singular. */
  noun: string;
  filter: Pick<VariantsListRequest, 'q' | 'variant'>;
  /* The search that lists the same combos, and how many it finds when they aren't as many as listed here. */
  searchParameters: Record<string, string>;
  searchCount?: number;
  count: number;
  /* The first ones, in the default order. Without them the list loads them by itself. */
  initialCombos?: Variant[];
  deck?: Deck;
  decklistMessage?: string;
}

// Fills the rows, which hold one or three combos. The search lists them all.
export const COMBOS_SHOWN = 24;

const ComboExplorer: React.FC<Props> = ({
  id,
  title,
  note,
  noun,
  filter,
  searchParameters,
  searchCount,
  count: initialCount,
  initialCombos,
  deck,
  decklistMessage,
}) => {
  const [sort, setSort] = useState(DEFAULT_SORT);
  const [order, setOrder] = useState(DEFAULT_ORDER);
  const [combos, setCombos] = useState(initialCombos ?? []);
  const [count, setCount] = useState(initialCount);
  const [loading, setLoading] = useState(!initialCombos);
  const [failed, setFailed] = useState(false);
  const latestRequest = useRef(0);
  const viewAllCount = searchCount ?? count;
  const viewAllLabel = `View all ${formatCount(viewAllCount)}`;

  const load = async (newSort: string, newOrder: string) => {
    const request = ++latestRequest.current;
    setLoading(true);
    setFailed(false);
    try {
      const page = await new VariantsApi(apiConfiguration()).variantsList({
        ...filter,
        groupByCombo: false,
        ordering: toApiOrdering(newSort, newOrder),
        limit: COMBOS_SHOWN,
        count: true,
      });
      if (request !== latestRequest.current) {
        return;
      }
      setCombos(page.results);
      setCount((previous) => page.count ?? previous);
    } catch (error) {
      console.error(`Error fetching the ${pluralize(noun)}`, error);
      if (request === latestRequest.current) {
        setFailed(true);
      }
    } finally {
      if (request === latestRequest.current) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    if (!initialCombos) {
      load(sort, order);
    }
  }, []);

  const selectSort = (value: string) => {
    setSort(value);
    setCombos([]);
    load(value, order);
  };

  const selectOrder = (value: string) => {
    setOrder(value);
    setCombos([]);
    load(sort, value);
  };

  return (
    <section id={id} className={styles.section}>
      <h2 className={styles.title}>{title}</h2>
      {count > 0 && <p className={styles.note}>{note(count)}</p>}
      <div className={styles.sorting}>
        <span aria-hidden="true">Sorted by</span>
        <span title={`Choose what the ${pluralize(noun)} are sorted by`}>
          <StyledSelect
            id={`${id}-sort`}
            value={sort}
            onChange={selectSort}
            selectBackgroundClassName="border-dark border-2"
            label={`Change how ${pluralize(noun)} are sorted`}
            options={SORT_OPTIONS}
          />
        </span>
        <span title="Switch between ascending and descending order">
          <StyledSelect
            id={`${id}-order`}
            value={order}
            onChange={selectOrder}
            selectBackgroundClassName="border-dark border-2"
            label="Change sort direction, ascending or descending"
            options={ORDER_OPTIONS}
          />
        </span>
      </div>
      <div aria-live="polite" aria-busy={loading}>
        <ComboResults results={combos} sort={sort} hideVariants deck={deck} decklistMessage={decklistMessage} />
        {failed && (
          <div className="text-center">
            <p className="text-danger">The {pluralize(noun)} could not be loaded.</p>
            <button type="button" className="button" onClick={() => load(sort, order)}>
              Try again
            </button>
          </div>
        )}
        {!loading && !failed && combos.length === 0 && <p className="text-center">No {pluralize(noun)} found.</p>}
      </div>
      <div className={styles.footer}>
        {loading && <Loader />}
        {viewAllCount > 1 && (
          <Link
            className="button"
            href={`/search/?${new URLSearchParams({ ...searchParameters, groupByCombo: 'false', sort, order })}`}
            aria-label={`${viewAllLabel} ${pluralize(noun)} in the search`}
            title={`Open all ${formatCount(viewAllCount)} ${pluralize(noun)} in the search page, to refine them with more filters`}
          >
            {viewAllLabel}
          </Link>
        )}
      </div>
    </section>
  );
};

export default ComboExplorer;
