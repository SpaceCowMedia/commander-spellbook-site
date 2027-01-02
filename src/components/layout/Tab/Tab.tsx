import styles from './tab.module.scss';
import React, { addTransitionType, startTransition, useEffect, useId, useRef, useState, ViewTransition } from 'react';
import Swap from 'components/layout/Swap/Swap';
import { TAB_BACK, TAB_FORWARD } from 'lib/viewTransitions';

// The panel updates in place, so the old and the new one slide across side by side, inside its bounds.
const PANEL_UPDATE = { [TAB_FORWARD]: 'tabSlideForward', [TAB_BACK]: 'tabSlideBack', default: 'none' };
const UNDERLINE_SHARE = { [TAB_FORWARD]: 'tabUnderline', [TAB_BACK]: 'tabUnderline', default: 'none' };

interface TabType {
  title: React.ReactNode;
  content: React.ReactNode;
}

interface Props {
  label: string;
  tabs: TabType[];
  activeTabIndex?: number;
  onTabChange?: (index: number) => void;
}

const Tab = ({ label, tabs, activeTabIndex, onTabChange }: Props) => {
  const [localTabIndex, setLocalTabIndex] = useState(activeTabIndex ?? 0);
  const id = useId();
  const underline = `tab-underline${id}`;
  const headersRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (activeTabIndex !== undefined) {
      setLocalTabIndex(activeTabIndex);
    }
  }, [activeTabIndex]);

  const handleTabClick = (index: number) => {
    if (index === localTabIndex) {
      return;
    }
    startTransition(() => {
      addTransitionType(index > localTabIndex ? TAB_FORWARD : TAB_BACK);
      setLocalTabIndex(index);
    });
    if (onTabChange) {
      onTabChange(index);
    }
  };

  // The arrow keys go from one tab to the other, as Tab goes from the selected one to what it shows.
  const handleKeyDown = (event: React.KeyboardEvent) => {
    const last = tabs.length - 1;
    const index = {
      ArrowLeft: localTabIndex === 0 ? last : localTabIndex - 1,
      ArrowRight: localTabIndex === last ? 0 : localTabIndex + 1,
      Home: 0,
      End: last,
    }[event.key];
    if (index === undefined) {
      return;
    }
    event.preventDefault();
    headersRef.current?.querySelectorAll<HTMLElement>('[role="tab"]')[index].focus();
    handleTabClick(index);
  };

  return (
    <div className={styles.tabContainer}>
      <div ref={headersRef} role="tablist" aria-label={label} className={styles.tabHeaders} onKeyDown={handleKeyDown}>
        {tabs.map((tab, index) => (
          <button
            key={index}
            type="button"
            role="tab"
            id={`${id}tab-${index}`}
            aria-selected={index === localTabIndex}
            aria-controls={`${id}panel`}
            tabIndex={index === localTabIndex ? 0 : -1}
            className={`${styles.tabHeader} ${index === localTabIndex ? styles.activeTabHeader : ''}`}
            onClick={() => handleTabClick(index)}
          >
            <div className="p-3">
              <Swap inline id={index === localTabIndex ? 'active' : 'inactive'}>
                {index === localTabIndex ? <strong>{tab.title}</strong> : <span>{tab.title}</span>}
              </Swap>
            </div>
            <div className={styles.bottomBorder}>
              {index === localTabIndex && (
                <ViewTransition name={underline} share={UNDERLINE_SHARE} default="none">
                  <div className={styles.underline} />
                </ViewTransition>
              )}
            </div>
          </button>
        ))}
      </div>
      <ViewTransition update={PANEL_UPDATE} default="none">
        <div role="tabpanel" id={`${id}panel`} aria-labelledby={`${id}tab-${localTabIndex}`}>
          {tabs[localTabIndex]?.content}
        </div>
      </ViewTransition>
    </div>
  );
};

export default Tab;
