import React, { CSSProperties, useState } from 'react';
import Link from 'next/link';
import { BracketReason, BracketVerdict, Card, VerdictEnum } from '@space-cow-media/spellbook-client';
import Icon from 'components/ui/Icon/Icon';
import ExternalLink from 'components/layout/ExternalLink/ExternalLink';
import Reveal from 'components/layout/Reveal/Reveal';
import Swap from 'components/layout/Swap/Swap';
import PlaceholderText from 'components/ui/PlaceholderText/PlaceholderText';
import CardTooltip from 'components/card/CardTooltip/CardTooltip';
import CardName from 'components/card/CardName/CardName';
import BracketScale from 'components/bracket/BracketScale/BracketScale';
import { ruleIcon } from 'components/bracket/ruleIcons';
import {
  BRACKET_ARTICLE_URL,
  BRACKET_RULES,
  COMMANDER_BRACKETS,
  bracketDetails,
  bracketGuidePath,
  bracketHeadline,
  bracketVerdictText,
  commanderBracket,
  judgementCallText,
  reasonBracketsText,
  reasonVerdict,
  reasonVerdictText,
  sortReasons,
  summarizeVerdicts,
} from 'lib/bracket/brackets';
import cardByName from 'lib/card/cardByName';
import { formatList } from 'lib/seo';
import classNames from 'lib/react/classNames';
import styles from './bracketInfo.module.scss';

const GUIDANCE =
  'Brackets describe expectations rather than strict rules: a deck belongs to the bracket whose philosophy it matches, as agreed with the table.';

const SUBJECTS = {
  combo: {
    label: 'Bracket',
    explanation: `The verdicts come from the cards and results of this combo and of the combos its cards make, as a guide. ${GUIDANCE}`,
    noReasons: 'Nothing in this combo rules out a bracket.',
  },
  deck: {
    label: 'Bracket estimate',
    explanation: `The verdicts come from the cards of the list and the combos they make, as a guide. ${GUIDANCE}`,
    noReasons: 'Nothing in this card list rules out a bracket.',
  },
};

const VERDICT_CLASSES: Partial<Record<VerdictEnum, string>> = {
  [VerdictEnum.NotAllowed]: styles.notAllowed,
  [VerdictEnum.JudgementCall]: styles.judgementCall,
};

const ruleTitle = (reason: BracketReason): string => BRACKET_RULES[reason.rule]?.title ?? reason.rule;

const BracketDetails: React.FC<{
  bracket: number;
  verdicts: BracketVerdict[];
  reasons: BracketReason[];
  pinned: boolean;
}> = ({ bracket, verdicts, reasons, pinned }) => {
  const commander = commanderBracket(bracket);
  if (!commander) {
    return null;
  }
  const { verdict, deciding, judgementCalls } = bracketDetails(commander, verdicts, reasons);
  return (
    <>
      <div className={styles.detailsHeading}>
        <span>
          {commander.bracket} · {commander.name}
        </span>
        <Reveal inline>
          {pinned && (
            <span className={styles.pinned}>
              <Icon name="thumbtack" /> Pinned
            </span>
          )}
        </Reveal>
      </div>
      <p className={styles.detailsPhilosophy}>{commander.philosophy}</p>
      <p className={classNames(styles.detailsVerdict, verdict && VERDICT_CLASSES[verdict])}>
        {bracketVerdictText(verdict)}
      </p>
      {deciding.length > 0 && (
        <ul className={styles.detailsReasons}>
          {deciding.map((reason) => (
            <li key={reason.rule}>
              <span className={styles.detailsIcon}>
                <Icon name={ruleIcon(reason.rule)} />
              </span>
              {ruleTitle(reason)}
            </li>
          ))}
        </ul>
      )}
      {judgementCalls.length > 0 && (
        <p className={styles.detailsAlso}>Also a judgement call: {formatList(judgementCalls.map(ruleTitle))}</p>
      )}
      <div className={styles.detailsHint}>
        <Swap id={String(pinned)}>{pinned ? 'Click again to unpin' : 'Click to pin'}</Swap>
      </div>
    </>
  );
};

interface Props {
  subject: keyof typeof SUBJECTS;
  verdicts?: BracketVerdict[];
  reasons?: BracketReason[];
  cards?: Map<string, Card>;
  reasonSource?: (reason: BracketReason) => React.ReactNode;
  /* Why the verdicts could not be loaded. */
  error?: string;
  notice?: React.ReactNode;
  children?: React.ReactNode;
}

const CardChips: React.FC<{ names: string[]; cards?: Map<string, Card> }> = ({ names, cards }) => (
  <ul className={styles.cards}>
    {names.map((name) => {
      const card = cards?.get(name);
      return (
        <li key={name}>
          <CardTooltip card={card} loadCard={card ? undefined : () => cardByName(name)}>
            <span className={styles.card}>
              <CardName name={name} />
            </span>
          </CardTooltip>
        </li>
      );
    })}
  </ul>
);

const Placeholders: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className={styles.placeholders} aria-hidden>
    {children}
  </div>
);

export const BracketSection: React.FC<{ id?: string; title: React.ReactNode; children: React.ReactNode }> = ({
  id,
  title,
  children,
}) => (
  <div id={id} className={styles.section}>
    <h3 className={styles.label}>{title}</h3>
    {children}
  </div>
);

const BracketInfo: React.FC<Props> = ({ subject, verdicts, reasons, cards, reasonSource, error, notice, children }) => {
  const [previewed, setPreviewed] = useState<number>();
  const [pinned, setPinned] = useState<number>();
  const shown = verdicts ? (previewed ?? pinned) : undefined;
  const { label, explanation, noReasons } = SUBJECTS[subject];
  const id = `${subject}-bracket`;
  const headline = verdicts && bracketHeadline(verdicts);

  const headlineValue = headline ? (
    <div>
      <div className={styles.tagValue}>
        <span id={`${id}-name`} className={classNames(styles.tagName, !headline.bracket && styles.notLegal)}>
          {headline.bracket ? headline.bracket.name : 'No bracket'}
        </span>
        {headline.bracket && <span className={styles.tagRange}>Bracket {headline.bracket.bracket}</span>}
      </div>
      <p className={styles.tagDescription}>
        {headline.bracket ? headline.bracket.philosophy : 'Not allowed in any bracket'}
      </p>
      {headline.judgementCalls.length > 0 && (
        <p id={`${id}-judgement-calls`} className={styles.judgementCalls}>
          {judgementCallText(headline.judgementCalls)}
        </p>
      )}
    </div>
  ) : (
    !error && (
      <Placeholders>
        <div className={styles.namePlaceholder}>
          <PlaceholderText maxLength={40} />
        </div>
        <PlaceholderText />
      </Placeholders>
    )
  );

  return (
    <section id={id} className={styles.panel} aria-labelledby={`${id}-heading`}>
      <div className={styles.overview}>
        <div
          className={styles.tag}
          style={headline?.bracket ? ({ '--level': headline.bracket.bracket } as CSSProperties) : undefined}
        >
          <div id={`${id}-heading`} className={styles.label}>
            <Icon name="bracket" /> {label}
          </div>
          <Swap id={String(!!headline)}>{headlineValue}</Swap>
          <BracketScale
            id={`${id}-scale`}
            verdicts={verdicts}
            className="mt-5"
            shown={shown}
            pinned={pinned}
            onPreview={setPreviewed}
            onPin={setPinned}
            details={
              verdicts &&
              ((bracket) => (
                <BracketDetails
                  bracket={bracket}
                  verdicts={verdicts}
                  reasons={reasons ?? []}
                  pinned={bracket === pinned}
                />
              ))
            }
          />
          {verdicts && <p className="sr-only">{summarizeVerdicts(verdicts)}</p>}
          <p className={styles.explanation}>{explanation}</p>
          <div className={styles.links}>
            <Link href="/brackets/">How we classify brackets →</Link>
            <ExternalLink href={BRACKET_ARTICLE_URL}>Commander brackets ↗</ExternalLink>
          </div>
        </div>

        <div className={styles.factors}>
          <h3 className={styles.label}>What raises the bracket</h3>
          <Swap id={String(!!reasons || !!error)}>
            {reasons || error ? (
              <div className={styles.known}>
                {notice}
                {reasons && (
                  <ul id={`${id}-reasons`} className={styles.factorList}>
                    {sortReasons(reasons).map((reason) => {
                      const rule = BRACKET_RULES[reason.rule];
                      const verdictForShown = shown === undefined ? undefined : reasonVerdict(reason, shown);
                      return (
                        <li
                          key={reason.rule}
                          className={classNames(
                            styles.factor,
                            verdictForShown === VerdictEnum.Allowed && styles.unaffected,
                          )}
                          data-rule={reason.rule}
                          data-shown-verdict={verdictForShown}
                        >
                          <span className={styles.factorIcon}>
                            <Icon name={ruleIcon(reason.rule)} />
                          </span>
                          <div>
                            <div className={styles.reasonTitle}>
                              {rule ? <Link href={bracketGuidePath(reason.rule)}>{rule.title}</Link> : reason.rule}
                            </div>
                            {rule && <div>{rule.description}</div>}
                            <div className={styles.reasonBrackets}>{reasonBracketsText(reason)}</div>
                            <div className={classNames(styles.reasonVerdicts, shown !== undefined && styles.open)}>
                              <div>
                                {COMMANDER_BRACKETS.map(({ bracket }) => (
                                  <div
                                    key={bracket}
                                    className={classNames(
                                      styles.reasonVerdict,
                                      VERDICT_CLASSES[reasonVerdict(reason, bracket)],
                                      bracket === shown && styles.shown,
                                    )}
                                  >
                                    {reasonVerdictText(reason, bracket)}
                                  </div>
                                ))}
                              </div>
                            </div>
                            {reason.cards.length > 0 && <CardChips names={reason.cards} cards={cards} />}
                            {reasonSource?.(reason)}
                          </div>
                        </li>
                      );
                    })}
                    {reasons.length === 0 && (
                      <li className={styles.factor}>
                        <span className={styles.factorIcon}>
                          <Icon name="seedling" />
                        </span>
                        <div>{noReasons}</div>
                      </li>
                    )}
                  </ul>
                )}
                {error && (
                  <p role="alert" className={styles.note}>
                    The estimate could not be loaded. {error}
                  </p>
                )}
              </div>
            ) : (
              <Placeholders>
                <PlaceholderText />
                <PlaceholderText />
                <PlaceholderText maxLength={60} />
              </Placeholders>
            )}
          </Swap>
        </div>
      </div>

      {children}
    </section>
  );
};

export default BracketInfo;
