describe('Combo Detail Page', () => {
  beforeEach(() => {
    cy.visit('/combo/1-2/');
  });

  it('shows the combo details', () => {
    cy.get('#combo-cards ol li').should((items) => {
      expect(items).to.have.length(2);
      expect(items[0]).to.contain('Basalt Monolith');
      expect(items[1]).to.contain('Mesmeric Orb');
    });

    cy.get('#combo-prerequisites ol li').should('not.be.empty');
    cy.get('#combo-steps ol li').should('not.be.empty');
    cy.get('#combo-results ol li').should('not.be.empty');
    cy.get('#combo-color-identity img').first().should('have.attr', 'src').and('include', 'C.svg');
  });

  it('links to the combo on the card vendors', () => {
    cy.get('#tcg-buy-this-combo')
      .should('have.attr', 'href')
      .and('include', encodeURIComponent('store.tcgplayer.com/massentry'));

    cy.get('#ck-buy-this-combo').should('have.attr', 'href').and('include', 'https://www.cardkingdom.com/builder');
  });

  it('provides a preview image', () => {
    cy.get('meta[property="og:image"]')
      .should('have.attr', 'content')
      .then((src) => cy.request(`${src}`).its('status').should('eq', 200));
  });

  it('links its cards to their pages', () => {
    cy.get('#combo-cards a[href="/card/1/"]').should('contain', 'Basalt Monolith');
    cy.get('a[href="/card/2/"] img').should('exist');
  });

  it('describes itself to search engines', () => {
    cy.title().should('contain', 'Basalt Monolith + Mesmeric Orb Combo');
    cy.get('meta[property="og:url"]')
      .should('have.attr', 'content')
      .and('match', /^https?:\/\/.*\/combo\/1-2\/$/);
    cy.get('script[type="application/ld+json"]')
      .invoke('text')
      .then((text) => JSON.parse(text))
      .its('about')
      .should('have.length', 2);
  });
});

describe('Combo Metadata', () => {
  it('shows how popular and how salty a combo is', () => {
    cy.visit('/combo/1-2/');

    cy.get('#combo-popularity').should('contain', 'No EDHREC data yet');
    cy.get('#combo-variant-count').should('contain', 'the only variant of this combo');
    cy.get('#combo-salt').should('contain', '2.60').and('contain', 'Very salty');
    cy.get('#combo-salt-votes').should('contain', '5 votes in the last year');
  });

  it('says so when a combo has too few salt votes', () => {
    cy.visit('/combo/1-3/');

    cy.get('#combo-salt').should('contain', 'Too few votes');
  });

  it('asks anonymous users to log in to vote', () => {
    cy.visit('/combo/1-3/');

    cy.get('#salt-vote-login').should('have.attr', 'href', '/login/?final=/combo/1-3/');
  });

  describe('when logged in', () => {
    beforeEach(() => {
      cy.login();
      // A vote left behind by a previous attempt would turn the first vote into a change.
      cy.deleteSaltVote('1-3');
    });

    it('casts, changes, refreshes and retracts a salt vote', () => {
      cy.intercept('PUT', '**/salt-votes/1-3/').as('vote');
      cy.intercept('DELETE', '**/salt-votes/1-3/').as('retract');
      cy.visit('/combo/1-3/');

      cy.get('#salt-vote-submit').should('be.disabled');
      cy.get('[data-salt-tick="3"]').should('not.be.disabled').click();
      cy.get('#salt-vote-slider').should('have.attr', 'aria-valuetext', '3, Very salty');
      cy.get('#salt-vote-submit').should('have.text', 'Vote').click();
      cy.wait('@vote').its('response.statusCode').should('eq', 201);
      cy.get('#salt-vote-status').should('contain', 'You voted 3 · Very salty');
      // A single vote updates the vote count right away, but is not enough for a score.
      cy.get('#combo-salt').should('contain', 'Too few votes');
      cy.get('#combo-salt-votes').should('contain', '1 vote in the last year');

      cy.get('[data-salt-tick="1"]').click();
      cy.get('#salt-vote-submit').should('have.text', 'Change vote').click();
      cy.wait('@vote').its('response.statusCode').should('eq', 200);
      cy.get('#salt-vote-status').should('contain', 'You voted 1 · Slightly salty');

      cy.reload();
      cy.get('#salt-vote-slider').should('have.value', '1');
      cy.get('#salt-vote-submit').should('have.text', 'Vote again').click();
      cy.wait('@vote').its('response.statusCode').should('eq', 200);

      cy.get('#salt-vote-retract').click();
      cy.wait('@retract').its('response.statusCode').should('eq', 204);
      cy.get('#salt-vote-status').should('not.exist');
      cy.get('#salt-vote-slider').should('have.attr', 'aria-valuetext', 'Not rated');
    });

    it('asks to vote again once a vote is more than a year old', () => {
      const oldVote = {
        variant: '1-3',
        score: 2,
        created: '2024-05-01T12:00:00Z',
        updated: '2024-05-01T12:00:00Z',
        average: null,
        voteCount: 0,
      };
      cy.intercept(
        { method: 'GET', pathname: '/salt-votes/', query: { variant: '1-3' } },
        { count: 1, next: null, previous: null, results: [oldVote] },
      );
      cy.intercept('PUT', '**/salt-votes/1-3/').as('vote');
      cy.visit('/combo/1-3/');

      cy.get('#salt-vote-status')
        .should('contain', 'You voted 2 · Moderately salty on May 1, 2024')
        .and('contain', 'your vote no longer counts');
      cy.get('#salt-vote-submit').should('have.text', 'Vote again').click();
      cy.wait('@vote').its('response.statusCode').should('eq', 201);

      cy.get('#salt-vote-status')
        .should('contain', 'You voted 2 · Moderately salty')
        .and('not.contain', 'no longer counts');
    });

    it('explains why a vote could not be cast', () => {
      cy.intercept('PUT', '**/salt-votes/1-3/', {
        statusCode: 403,
        body: { detail: 'You do not have permission to perform this action.' },
      }).as('vote');
      cy.visit('/combo/1-3/');

      cy.get('[data-salt-tick="2"]').should('not.be.disabled').click();
      cy.get('#salt-vote-submit').click();
      cy.wait('@vote');

      cy.get('#salt-vote-error').should('contain', 'not allowed to vote on salt');
    });
  });
});

describe('Combo Bracket', () => {
  it('shows the verdict of each bracket and why, without estimating the bracket', () => {
    cy.intercept({ pathname: '/estimate-bracket' }).as('estimate');
    cy.visit('/combo/1-2/');

    cy.get('#combo-metadata #combo-bracket-name').should('have.text', 'High-Power');
    cy.get('#combo-bracket').should('contain', 'Bracket 4');
    cy.get('#combo-bracket-judgement-calls').should('have.text', 'Brackets 1–3 are a judgement call');
    cy.get('#combo-bracket-scale [data-bracket]').should((bars) => {
      expect(bars.toArray().map((bar) => bar.dataset.verdict)).to.deep.equal([
        'judgement_call',
        'judgement_call',
        'judgement_call',
        'allowed',
        'allowed',
      ]);
    });
    cy.get('#combo-bracket-reasons > li')
      .should('have.length', 1)
      .and('contain', 'Contextual two-card combo')
      .and('contain', 'A judgement call in brackets 1–3');
    cy.get('#combo-bracket-raised').should('not.exist');
    cy.get('#combo-bracket-other-combos').should('not.exist');
    cy.get('@estimate.all').should('have.length', 0);
  });

  it('opens the bracket guide at the rule behind a reason', () => {
    cy.visit('/combo/1-2/');

    cy.contains('#combo-bracket-reasons a', 'Contextual two-card combo').click();

    cy.location('pathname').should('equal', '/brackets/');
    cy.location('hash').should('equal', '#contextual_two_card_combo');
    cy.get('#contextual_two_card_combo').should(($entry) => {
      const { top } = $entry[0].getBoundingClientRect();
      expect(top).to.be.within(0, Cypress.config('viewportHeight'));
    });
  });

  it('explains a bracket while its bar is hovered, and keeps it on a click', () => {
    cy.visit('/combo/1-2/');

    cy.get('#combo-bracket-scale [data-bracket="2"]').trigger('pointerover', { pointerType: 'mouse' });
    cy.get('#combo-bracket-scale-details-2')
      .should('be.visible')
      .and('contain', '2 · Battlecruiser')
      .and('contain', 'A judgement call, because of')
      .and('contain', 'Contextual two-card combo');
    cy.contains('#combo-bracket-reasons div', /^A judgement call in bracket 2$/).should('be.visible');
    cy.get('#combo-bracket-scale [data-bracket="2"]').trigger('pointerout', { pointerType: 'mouse' });
    cy.get('#combo-bracket-scale-details-2').should('not.be.visible');
    cy.contains('#combo-bracket-reasons div', /^A judgement call in bracket 2$/).should('not.be.visible');

    cy.get('#combo-bracket-scale [data-bracket="5"]').click();
    cy.get('#combo-bracket-scale [data-bracket="5"]').should('have.attr', 'aria-pressed', 'true').blur();
    cy.get('#combo-bracket-scale-details-5')
      .should('be.visible')
      .and('contain', '5 · Unlimited')
      .and('contain', 'Pinned');
    cy.contains('#combo-bracket-reasons div', /^No effect on bracket 5$/).should('be.visible');
  });
});

export {};
