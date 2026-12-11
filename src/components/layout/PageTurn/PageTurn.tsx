import React, { ViewTransition, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  PAGE_TURNS,
  PAGE_TURN_SHEET,
  RESORT,
  getTurningSheet,
  hideTurningSheet,
  subscribeTurningSheet,
} from 'lib/viewTransitions';
import classNames from 'lib/react/classNames';
import styles from './pageTurn.module.scss';

// Sorting the results again crossfades them, whether the page stays the same or goes back to the first one.
const EXIT = {
  ...Object.fromEntries(PAGE_TURNS.map((type) => [type, 'pageTurnExit'])),
  [RESORT]: 'crossfade',
  default: 'none',
};
const ENTER = {
  ...Object.fromEntries(PAGE_TURNS.map((type) => [type, 'pageTurnEnter'])),
  [RESORT]: 'crossfade',
  default: 'none',
};
const UPDATE = { [RESORT]: 'crossfade', default: 'none' };

// Runs as the turn starts, and returns what React runs once its view transition has finished.
const hideSheetAfterTurn = () => {
  const { turn } = getTurningSheet();
  return () => hideTurningSheet(turn);
};

const copyPage = (copy: HTMLElement, original: HTMLElement) =>
  copy.replaceChildren(...Array.from(original.childNodes, (node) => node.cloneNode(true)));

interface Props {
  page: number;
  // Tells this page apart from others on the same page that turn on their own.
  owner?: string;
  children: React.ReactNode;
}

// The page is opaque so the half turning over doesn't show through its gaps.
const PageTurn: React.FC<Props> = ({ page, owner, children }) => {
  // Not useSyncExternalStore: its updates are synchronous, and React skips a view transition that one lands in while
  // it is still being prepared.
  const [turningSheet, setTurningSheet] = useState(getTurningSheet);
  useEffect(() => subscribeTurningSheet(setTurningSheet), []);
  const sheet = turningSheet.owner === owner ? turningSheet.turn : 0;
  // The turn whose page being left holds the results at its height, until they have settled to the new page's.
  const [heldTurn, setHeldTurn] = useState(0);
  const [grown, setGrown] = useState(false);
  if (sheet !== 0 && sheet !== heldTurn) {
    setHeldTurn(sheet);
    setGrown(false);
  }
  const holding = heldTurn !== 0;
  const settling = holding && sheet === 0;
  if (settling && grown) {
    setHeldTurn(0);
  }

  const pagesRef = useRef<HTMLDivElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const heldPageRef = useRef<HTMLDivElement>(null);

  // The sheet that turns needs the page a second time. Rendering it again would cost as much as the navigation itself
  // right before the turn starts, so the sheet copies the page's DOM instead: the page being left until the navigation
  // commits, then the new one, kept in step while its effects fill it in.
  useLayoutEffect(() => {
    const copy = sheetRef.current;
    const original = pageRef.current;
    if (!copy || !original) {
      return;
    }
    const print = () => copyPage(copy, original);
    print();
    let frame = 0;
    const observer = new MutationObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(print);
    });
    // Not attributes: React names the page for the view transition, which would copy it all again for nothing.
    observer.observe(original, { subtree: true, childList: true, characterData: true });
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [sheet, page]);

  // An invisible copy of the page being left holds the results at its height while the page turns, and the results
  // settle to the new page's height once it has: the new page tells whether they grow or shrink.
  useLayoutEffect(() => {
    const pages = pagesRef.current;
    const heldPage = heldPageRef.current;
    const original = pageRef.current;
    if (sheet !== 0 && pages && heldPage && original) {
      delete pages.dataset.pageSettle;
      copyPage(heldPage, original);
    }
  }, [sheet]);

  useLayoutEffect(() => {
    if (!holding && pagesRef.current) {
      delete pagesRef.current.dataset.pageSettle;
    }
  }, [holding]);

  useLayoutEffect(() => {
    const pages = pagesRef.current;
    const heldPage = heldPageRef.current;
    const content = contentRef.current;
    if (pages && heldPage && content) {
      pages.dataset.pageSettle = content.offsetHeight > heldPage.offsetHeight ? 'grow' : 'shrink';
    }
  }, [page]);

  return (
    <div
      ref={pagesRef}
      className={classNames(styles.pages, holding && styles.holding, settling && styles.settling)}
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget) {
          if (settling) {
            setHeldTurn(0);
          } else {
            setGrown(true);
          }
        }
      }}
    >
      <ViewTransition
        key={page}
        exit={EXIT}
        enter={ENTER}
        update={UPDATE}
        default="none"
        onExit={hideSheetAfterTurn}
        onEnter={hideSheetAfterTurn}
      >
        <div ref={pageRef} className={styles.page}>
          <div ref={contentRef}>{children}</div>
        </div>
      </ViewTransition>
      {holding && <div ref={heldPageRef} aria-hidden inert className={styles.heldPage} />}
      {sheet !== 0 && (
        // A snapshot records what an element paints, so rather than hidden the copy is kept under the page.
        <div
          ref={sheetRef}
          aria-hidden
          inert
          className="absolute inset-0 -z-10 overflow-clip bg-(--page-background)"
          style={{ viewTransitionName: PAGE_TURN_SHEET }}
        />
      )}
    </div>
  );
};

export default PageTurn;
