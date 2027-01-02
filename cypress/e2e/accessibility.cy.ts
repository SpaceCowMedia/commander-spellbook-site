import type { AxeResults } from 'axe-core';

const PAGES: [path: string, loggedIn?: boolean][] = [
  ['/'],
  ['/about/'],
  ['/advanced-search/'],
  ['/brackets/'],
  ['/card/1/'],
  ['/combo/1-2/'],
  ['/combo/1-2/', true],
  ['/find-my-combos/'],
  ['/login/'],
  ['/salt/'],
  ['/search/?q=monolith'],
  ['/search/?q=foo:bar'],
  ['/submit-a-combo/', true],
  ['/submit-an-update/', true],
  ['/syntax-guide/'],
];

const RULES = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];

const finishAnimations = () =>
  cy.document().then((doc) =>
    doc
      .getAnimations()
      .filter(
        ({ effect, playState }) => playState === 'running' && Number.isFinite(effect?.getComputedTiming().endTime),
      )
      .forEach((animation) => animation.finish()),
  );

// What is still loading or fading in has a contrast of its own, so it gets a few more looks.
const expectNoViolations = (looks = 5) => {
  finishAnimations();
  cy.readFile('node_modules/axe-core/axe.min.js', { log: false }).then((source: string) => {
    cy.window({ log: false })
      .then((win) => {
        win.eval(source);
        return win.eval(`axe.run({ runOnly: ${JSON.stringify(RULES)} })`) as Promise<AxeResults>;
      })
      .then(({ violations }) => {
        if (violations.length > 0 && looks > 1) {
          cy.wait(300);
          expectNoViolations(looks - 1);
          return;
        }
        const found = violations.flatMap(({ help, nodes }) =>
          nodes.map(({ target }) => `${help}: ${target.join(' ')}`),
        );
        expect(found).to.deep.equal([]);
      });
  });
};

describe('Accessibility', () => {
  PAGES.forEach(([path, loggedIn]) => {
    it(`has nothing to fix on ${path}${loggedIn ? ' when logged in' : ''}`, () => {
      if (loggedIn) {
        cy.login();
      }
      ['light', 'dark'].forEach((theme) => {
        cy.setCookie('theme', theme, { path: '/' });
        cy.visit(path);
        cy.get('h1').should('exist');
        if (loggedIn) {
          cy.get('#user-dropdown').should('be.visible');
        }
        expectNoViolations();
      });
    });
  });

  it('has nothing to fix on the rows of the submission form', () => {
    cy.login();
    cy.visit('/submit-a-combo/');
    ['Add Card', 'Add Template', 'Add Step', 'Add Feature'].forEach((button) => cy.contains('button', button).click());
    cy.get('.submission-panel').should('have.length', 3);
    expectNoViolations();
  });

  it('has nothing to fix on a dialog, which gives the focus back once closed', () => {
    cy.visit('/combo/1-2/');
    cy.contains('button', 'Embed').as('opener').focus();
    cy.get('@opener').click();
    cy.get('dialog[open]').should('have.attr', 'aria-label', 'Embed this combo');
    expectNoViolations();

    cy.get('dialog[open]').trigger('cancel');
    cy.get('dialog').should('not.exist');
    cy.get('@opener').should('have.focus');
  });

  it('skips the header', () => {
    cy.visit('/about/');
    cy.contains('a', 'Skip to the content').focus();
    cy.contains('a', 'Skip to the content').should('be.visible').click();
    cy.get('main').should('have.focus');
  });
});

export {};
