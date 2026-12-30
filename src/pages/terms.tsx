import ArtCircle from 'components/card/ArtCircle/ArtCircle';
import ExternalLink from 'components/layout/ExternalLink/ExternalLink';
import SpellbookHead from 'components/layout/SpellbookHead/SpellbookHead';
import Link from 'next/link';
import React from 'react';
import styles from './terms.module.scss';

const Terms: React.FC = () => {
  return (
    <>
      <SpellbookHead
        title="Commander Spellbook: Terms of Use"
        description="Terms of use of the Commander Spellbook website, API, combo data and bots."
      />
      <div className={`static-page ${styles.termsContainer}`}>
        <ArtCircle cardName="Stet, Draconic Proofreader" className="m-auto md:block hidden" />
        <h1 className="heading-title text-center">Terms of Use</h1>

        <p>
          <em>Last updated: December 30, 2026</em>
        </p>

        <p>
          Commander Spellbook is owned and operated by Space Cow Media, the company behind EDHREC. In these terms, “we”,
          “us” and “our” mean Space Cow Media, and “you” means you, the person using Commander Spellbook. Commander
          Spellbook includes this website, its public API, and the Commander Spellbook bots on Discord, Reddit and
          Telegram (together, “the Service”).
        </p>

        <p>
          By using the Service, you agree to these terms and to our <Link href="/privacy-policy/">Privacy Policy</Link>.
          If you do not agree, do not use the Service. You must be at least 13 years old, or older if the law of your
          country requires it, to use the Service.
        </p>

        <h2 className="heading-subtitle">Accounts</h2>

        <p>
          You can log in with your Discord account to submit combos and updates. You are responsible for what happens
          under your account. Tell us if you think someone else is using it.
        </p>

        <h2 className="heading-subtitle">Using the Service</h2>

        <p>
          Commander Spellbook is free to use. Its source code is open source under the MIT License, and is available on
          GitHub for the{' '}
          <ExternalLink href="https://github.com/SpaceCowMedia/commander-spellbook-site">website</ExternalLink> and the{' '}
          <ExternalLink href="https://github.com/SpaceCowMedia/commander-spellbook-backend">
            backend, API and bots
          </ExternalLink>
          ; those licenses, not these terms, govern your use of the code.
        </p>

        <p>
          Commander Spellbook is unofficial Fan Content permitted under the{' '}
          <ExternalLink href="https://company.wizards.com/en/legal/fancontentpolicy">Fan Content Policy</ExternalLink>.
          It is not approved or endorsed by Wizards of the Coast. Card names, card images and other Magic: The Gathering
          materials are the property of Wizards of the Coast LLC.
        </p>

        <p>We may change, suspend or stop any part of the Service at any time, with or without notice.</p>

        <h3>The API and automated access</h3>

        <p>
          The{' '}
          <ExternalLink href="https://backend.commanderspellbook.com/schema/swagger/">
            Commander Spellbook API
          </ExternalLink>{' '}
          is public, and you are welcome to build on it. Please use it reasonably: cache what you can, avoid unnecessary
          requests, and do not crawl the whole database through the website or the API: we publish all of it as a{' '}
          <ExternalLink href="https://spacecowmedia.github.io/commander-spellbook-backend/api#bulk-data">
            bulk file
          </ExternalLink>{' '}
          you can download instead. We may limit or block traffic that puts an undue load on our servers.
        </p>

        <h3 id="combo-data">Reusing our combo data</h3>

        <p>
          “Combo data” means the combos and the information about them that we and our contributors write or compute,
          such as their cards, prerequisites, steps, results and brackets, whether you get it from the list and detail
          endpoints of the API or from the bulk file. You may use, copy, adapt and redistribute it, in whole or in part,
          in free and paid products alike and without asking us first, as long as you:
        </p>
        <ul>
          <li>
            credit Commander Spellbook wherever you show or redistribute the data, with a link to{' '}
            <Link href="/">commanderspellbook.com</Link> or to the page of the combo; and
          </li>
          <li>do not sell the data itself, or charge just for access to it.</li>
        </ul>

        <p>
          For example, a paid deckbuilding app may keep a copy of the data on its own servers to find the combos in its
          users’ decks. Selling a copy of the database, or a subscription that offers little more than browsing it, is
          not allowed.
        </p>

        <p>
          We can only give permission for what is ours. The API and the bulk file also carry card names, type lines,
          card images and prices, which belong to Wizards of the Coast and to third parties such as Scryfall, TCGplayer,
          Card Kingdom and Cardmarket. Their own terms and policies apply to those parts.
        </p>

        <h3 id="tool-results">Using the results of our tools</h3>

        <p>
          Some endpoints of the API do not serve stored data, but run one of our tools on what you send, such as Find My
          Combos and the bracket estimate of a decklist. Our servers compute their results at every request, so
          different conditions apply to them. You may request them when one of your users asks for it, keep the result
          with the deck it is about, and show it to that user and to anyone who views that deck, in free and paid
          products alike, with the same credit as above. You may not:
        </p>
        <ul>
          <li>run the tools in bulk, for example to build a dataset of their results; or</li>
          <li>redistribute their results in any other way, sell them, or offer our endpoints as an API of your own.</li>
        </ul>

        <p>
          For example, a deckbuilding site may show the bracket we estimated for a deck on the public page of that deck.
        </p>

        <p>
          The combos listed in a result are still combo data, and you may reuse them as such. For heavier use, you can
          run the tools on your own servers: their code is open source.
        </p>

        <h3>The bots</h3>

        <p>
          The Commander Spellbook bots answer combo searches on Discord, Reddit and Telegram. When you use them, the
          terms of that platform also apply. Their replies are posted where you asked, and are as public as that place
          is. We may stop a bot from running in any place, or entirely, at any time.
        </p>

        <h2 className="heading-subtitle">Submissions</h2>

        <p>
          When you submit a combo, an update or any other content, you confirm that you have the right to share it, and
          you give us a worldwide, royalty-free, perpetual license to use, edit, combine, publish and distribute it as
          part of Commander Spellbook, and to let others reuse it as part of our{' '}
          <Link href="/terms/#combo-data">combo data</Link>. This license covers everything you have submitted to
          Commander Spellbook, including before these terms were published or last updated.
        </p>

        <p>
          We review submissions, and may edit them to follow the <Link href="/style-guide/">Combo Style Guide</Link>, or
          reject them.
        </p>

        <p>If you send us feedback or suggestions, we may use them freely, without any obligation to you.</p>

        <h2 className="heading-subtitle">Acceptable Use</h2>

        <p>You agree not to use the Service to:</p>
        <ul>
          <li>
            submit or share content that is unlawful, infringing, harassing, abusive, hateful, obscene or intentionally
            misleading, or that is harmful to minors;
          </li>
          <li>send spam, advertising or other unsolicited messages;</li>
          <li>harass other users, or collect information about them without their consent;</li>
          <li>upload malicious software, or try to gain unauthorized access to the Service or its accounts;</li>
          <li>disrupt the Service, or put an undue load on its servers or networks.</li>
        </ul>

        <p>
          We may remove content, suspend or close accounts, block access to the Service, and report to the authorities
          any use that breaks these terms.
        </p>

        <h2 className="heading-subtitle">Third-Party Links, Ads and Affiliate Links</h2>

        <p>
          The Service links to other websites and services, and may show ads. We do not control them and are not
          responsible for them; their own terms and privacy policies apply.
        </p>

        <p>
          Some links to card stores, such as TCGplayer, Card Kingdom and Cardmarket, are affiliate links: we may earn a
          commission on purchases made through them, at no extra cost to you. This helps keep Commander Spellbook free.
        </p>

        <h2 className="heading-subtitle">Disclaimer</h2>

        <p>
          The Service is provided “as is” and “as available”. Combos and their descriptions are written by the community
          and may be incomplete or wrong; card legality and prices change over time. To the maximum extent permitted by
          law, we make no warranties of any kind, express or implied, including that the Service is accurate, available,
          or fit for a particular purpose.
        </p>

        <h2 className="heading-subtitle">Limitation of Liability</h2>

        <p>
          To the maximum extent permitted by law, we are not liable for any indirect, incidental, special, consequential
          or punitive damages, or for any loss of data, profits or goodwill, arising from your use of, or inability to
          use, the Service. Some jurisdictions do not allow these limitations, so they may not apply to you.
        </p>

        <h2 className="heading-subtitle">Changes to These Terms</h2>

        <p>
          We may update these terms. When we do, we change the date at the top of this page, and the new terms apply
          from then on. If you keep using the Service after a change, you accept the updated terms.
        </p>

        <h2 className="heading-subtitle">Contact</h2>

        <p>
          For questions about these terms, reach us on our{' '}
          <ExternalLink href="https://discord.gg/DkAyVJG">Discord server</ExternalLink>.
        </p>
      </div>
    </>
  );
};

export default Terms;
