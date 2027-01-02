import { expectNoAnimation, expectTransitionType, spyOnViewTransitions } from '../support/viewTransitions';

const PAGE_SIZE = 50;

describe('Search', () => {
  it('shows the combos matching a query and opens one of them', () => {
    cy.visit('/search/?q=monolith');

    cy.get('.card-name').should('contain', 'Basalt Monolith');

    // Clicking the card names of a result shows the card instead of opening the combo.
    cy.get('a[href*="/combo/"]').first().find('.result').click();

    cy.url().should('include', '/combo/');
    cy.get('#combo-cards').should('contain', 'Basalt Monolith');
    // The query follows the result into the combo page to fill the search bar, without staying in
    // the address bar.
    cy.get('input[name=q]').should('have.value', 'monolith');
    cy.url().should('not.include', 'q=');
  });

  it('keeps search results out of search engines', () => {
    cy.visit(`/search/?q=${encodeURIComponent('card="Basalt Monolith"')}`);

    cy.get('meta[name="robots"]').should('have.attr', 'content', 'noindex, follow');
    cy.contains('h1', 'Combos with').should('not.exist');
  });

  it('tells the user when nothing matches the query', () => {
    cy.visit(`/search/?q=${encodeURIComponent('card:"Not A Real Card"')}`);

    cy.contains('No Combos Found');
  });

  it('sorts the combos by salt, showing the score of each', () => {
    cy.visit('/search/?q=monolith&sort=salt');

    cy.get('#sort-combos-select').should('have.value', 'salt');
    cy.get('.sort-footer').first().should('contain', 'Salt: 2.60 / 4 (5 votes)');
    cy.get('.sort-footer').last().should('contain', 'Too few salt votes');
  });

  it('crossfades the combos when sorting them again', () => {
    cy.visit('/search/?q=monolith');
    spyOnViewTransitions();

    cy.get('#sort-combos-select').select('salt');
    cy.url().should('include', 'sort=salt');
    expectTransitionType('resort');
    cy.get('.sort-footer').first().should('contain', 'Salt: 2.60 / 4 (5 votes)');
  });

  it('groups the variants of each combo unless switched to no grouping', () => {
    cy.visit('/search/?q=monolith');
    spyOnViewTransitions();

    cy.get('#variant-grouping input[value="combo"]').should('be.checked');
    cy.contains('#variant-grouping label', 'Ungrouped').click();
    cy.url().should('include', 'groupByCombo=false');
    expectTransitionType('resort');
    cy.get('#variant-grouping input[value="ungrouped"]').should('be.checked');
  });

  it('turns the page when moving between result pages', () => {
    // The test database is too small to fill a page, so every results page repeats a real combo.
    let sample: { id: string } | undefined;
    cy.intercept('/_next/data/**/search.json*', (req) => {
      req.continue((res) => {
        const pageProps = res.body?.pageProps;
        sample ??= pageProps?.combos?.[0];
        if (sample && pageProps) {
          const combo = sample;
          pageProps.combos = Array.from({ length: PAGE_SIZE }, (_, index) => ({
            ...combo,
            id: `${combo.id}-${index}`,
          }));
        }
      });
    });

    cy.visit('/');
    spyOnViewTransitions();
    cy.get('input[name=q]').type('monolith{enter}');
    cy.url().should('include', '/search/');

    // While a page turns it is printed twice, once more for the sheet that turns over, and only once again after.
    const expectOnePrint = () => cy.get('a[href*="/combo/"]:has(.card-name)').should('have.length', PAGE_SIZE);

    cy.get('.forward-button').first().click();
    cy.url().should('include', 'page=2');
    expectTransitionType('page-turn-forward');
    expectOnePrint();

    cy.get('.forward-button').first().click();
    cy.url().should('include', 'page=3');
    expectTransitionType('page-turn-forward');
    expectOnePrint();

    cy.get('.back-button').first().click();
    cy.url().should('include', 'page=2');
    expectTransitionType('page-turn-back');
    expectOnePrint();

    cy.go('back');
    cy.url().should('include', 'page=3');
    expectTransitionType('page-turn-forward');
    expectOnePrint();

    cy.go('back');
    cy.url().should('include', 'page=2');
    expectTransitionType('page-turn-back');
    expectOnePrint();

    cy.go('back');
    cy.url().should('not.include', 'page=');
    expectTransitionType('page-turn-back');
    expectOnePrint();

    cy.go('back');
    cy.location('pathname').should('eq', '/');
    cy.get('.home-button').should('exist');
    expectNoAnimation();
  });

  it('goes straight to the combo when a single one matches, keeping the query in the search bar', () => {
    cy.visit('/search/?q=mesmeric');

    cy.url().should('include', '/combo/1-2');
    cy.get('input[name=q]').should('have.value', 'mesmeric');
    // The query only travels to the combo page to fill the search bar: the address bar keeps the
    // plain combo link.
    cy.url().should('not.include', 'q=');
  });

  it('searches for the variants of a combo when following an old link to them', () => {
    cy.visit('/search/?variant=1-2&groupByCombo=false');

    cy.url().should('include', '/combo/1-2');
    cy.get('input[name=q]').should('have.value', 'variant:"1-2"');
  });
});

export {};
