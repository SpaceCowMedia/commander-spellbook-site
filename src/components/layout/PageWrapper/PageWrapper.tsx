import React, { useRef } from 'react';
import Link from 'next/link';
import Footer from 'components/ui/Footer/Footer';
import SearchBar from 'components/search/SearchBar/SearchBar';
import styles from './pageWrapper.module.scss';
import AnalyticsCookieBanner from 'components/ui/AnalyticsCookieBanner/AnalyticsCookieBanner';
import PageTransition from 'components/layout/PageTransition/PageTransition';
import { useRouter } from 'next/router';

interface Props {
  children: React.ReactNode;
  transitionKey: string;
  noMarginFooter?: boolean;
}

const PageWrapper: React.FC<Props> = ({ children, transitionKey, noMarginFooter }: Props) => {
  const router = useRouter();
  const isHome = router.pathname === '/';
  const isEmbed = router.pathname.endsWith('/embed');
  const mainRef = useRef<HTMLElement>(null);

  if (isEmbed) {
    return <>{children}</>;
  }

  return (
    <div className={`flex flex-col h-full ${!isHome ? styles.padtop : ''}`}>
      {!isHome && (
        <Link
          href="#main"
          className={`button main ${styles.skipLink}`}
          onClick={(event) => {
            event.preventDefault();
            mainRef.current?.focus();
          }}
        >
          Skip to the content
        </Link>
      )}
      <AnalyticsCookieBanner />
      {!isHome && (
        <header className={`siteHeader bg-dark ${styles.locked}`}>
          <nav className="container" aria-label="Main">
            <SearchBar />
          </nav>
          <div className={`gradient ${styles.searchBarBorder}`} />
        </header>
      )}
      <PageTransition key={transitionKey}>
        <div className="flex-1 flex flex-col bg-(--page-background)">
          {isHome ? (
            <div className="flex-1">{children}</div>
          ) : (
            <>
              <main id="main" ref={mainRef} tabIndex={-1} className="flex-1">
                {children}
              </main>
              <Footer noMargin={noMarginFooter} className={`mt-24 lg:mt-48 z-0`} />
            </>
          )}
        </div>
      </PageTransition>
    </div>
  );
};

export default PageWrapper;
