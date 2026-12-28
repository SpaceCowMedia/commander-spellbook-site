import React, { CSSProperties, useState } from 'react';
import Link from 'next/link';
import { BracketReason, BracketVerdict, Card, RuleEnum, VerdictEnum } from '@space-cow-media/spellbook-client';
import Icon, { SpellbookIcon } from 'components/ui/Icon/Icon';
import ExternalLink from 'components/layout/ExternalLink/ExternalLink';
import PlaceholderText from 'components/ui/PlaceholderText/PlaceholderText';
import CardTooltip from 'components/card/CardTooltip/CardTooltip';
import CardName from 'components/card/CardName/CardName';
import BracketScale from 'components/bracket/BracketScale/BracketScale';
import {
  BRACKET_ARTICLE_URL,
  BRACKET_RULES,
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

const RULE_ICONS: Record<RuleEnum, SpellbookIcon> = {
  [RuleEnum.BannedCards]: 'ban',
  [RuleEnum.MassLandDenial]: 'explosion',
  [RuleEnum.UnlikelyMassLandDenial]: 'volcano',
  [RuleEnum.TooManyGameChangers]: 'layerGroup',
  [RuleEnum.TooManyFastManaGameChangers]: 'gaugeHigh',
  [RuleEnum.FastManaGameChangers]: 'gem',
  [RuleEnum.ManyGameChangers]: 'copy',
  [RuleEnum.GameChangers]: 'wandSparkles',
  [RuleEnum.ExtraTurnCards]: 'rotateRight',
  [RuleEnum.UnlikelyExtraTurns]: 'hourglassEnd',
  [RuleEnum.InfiniteExtraTurns]: 'arrowsSpin',
  [RuleEnum.ControlAllOpponents]: 'brain',
  [RuleEnum.ControlSomeOpponents]: 'userSecret',
  [RuleEnum.Lock]: 'lock',
  [RuleEnum.SkipTurns]: 'forward',
  [RuleEnum.TwoCardCombo]: 'trophy',
  [RuleEnum.WinFromHand]: 'openHand',
  [RuleEnum.ContextualTwoCardCombo]: 'scaleBalanced',
  [RuleEnum.ThreeCardComboWithCommander]: 'crown',
  [RuleEnum.ThreeCardComboWithLibraryCard]: 'book',
  [RuleEnum.ContextualWinFromHand]: 'listCheck',
  [RuleEnum.WinFromOnePermanent]: 'chessRook',
};

const VERDICT_CLASSES: Partial<Record<VerdictEnum, string>> = {
  [VerdictEnum.NotAllowed]: styles.notAllowed,
  [VerdictEnum.JudgementCall]: styles.judgementCall,
};

const ruleIcon = (reason: BracketReason): SpellbookIcon => RULE_ICONS[reason.rule] ?? 'bracket';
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
        {pinned && (
          <span className={styles.pinned}>
            <Icon name="thumbtack" /> Pinned
          </span>
        )}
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
                <Icon name={ruleIcon(reason)} />
              </span>
              {ruleTitle(reason)}
            </li>
          ))}
        </ul>
      )}
      {judgementCalls.length > 0 && (
        <p className={styles.detailsAlso}>Also a judgement call: {formatList(judgementCalls.map(ruleTitle))}</p>
      )}
      <p className={styles.detailsHint}>{pinned ? 'Click again to unpin' : 'Click to pin'}</p>
    </>
  );
};

interface Props {
  subject: keyof typeof SUBJECTS;
  verdicts?: BracketVerdict[];
  reasons?: BracketReason[];
  cards?: Map<string, Card>;
  reasonSource?: (reason: BracketReason) => React.ReactNode;
  failed?: boolean;
  notice?: React.ReactNode;
  children?: React.ReactNode;
}

const CardChips: React.FC<{ names: string[]; cards?: Map<string, Card> }> = ({ names, cards }) => (
  <ul className={styles.cards}>
    {names.map((name) => (
      <li key={name}>
        <CardTooltip card={cards?.get(name)}>
          <span className={styles.card}>
            <CardName name={name} />
          </span>
        </CardTooltip>
      </li>
    ))}
  </ul>
);

/* The placeholders fade out over the content fading in. Not a view transition: the content arrives on its own time,
   and an input landing while a view transition starts can be lost. */
const Pending: React.FC<{ settled: boolean; placeholders: React.ReactNode; children: React.ReactNode }> = ({
  settled,
  placeholders,
  children,
}) => (
  <div className={styles.pending}>
    <div className={classNames(styles.placeholders, settled && styles.settled)} aria-hidden>
      {placeholders}
    </div>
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

const BracketInfo: React.FC<Props> = ({
  subject,
  verdicts,
  reasons,
  cards,
  reasonSource,
  failed = false,
  notice,
  children,
}) => {
  const [verdictsPending] = useState(!verdicts);
  const [previewed, setPreviewed] = useState<number>();
  const [pinned, setPinned] = useState<number>();
  const shown = verdicts ? (previewed ?? pinned) : undefined;
  const { label, explanation, noReasons } = SUBJECTS[subject];
  const id = `${subject}-bracket`;
  const headline = verdicts && bracketHeadline(verdicts);

  const headlineValue = headline && (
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
  );

  return (
    <section id={id} className={styles.panel} aria-labelledby={`${id}-heading`}>
      <div
        className={styles.tag}
        style={headline?.bracket ? ({ '--level': headline.bracket.bracket } as CSSProperties) : undefined}
      >
        <div id={`${id}-heading`} className={styles.label}>
          <Icon name="bracket" /> {label}
        </div>
        {verdictsPending ? (
          <Pending
            settled={!!verdicts || failed}
            placeholders={
              <>
                <div className={styles.namePlaceholder}>
                  <PlaceholderText maxLength={40} />
                </div>
                <PlaceholderText />
              </>
            }
          >
            {headlineValue}
          </Pending>
        ) : (
          headlineValue
        )}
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
            shown !== undefined && (
              <BracketDetails bracket={shown} verdicts={verdicts} reasons={reasons ?? []} pinned={shown === pinned} />
            )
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
        <Pending
          settled={!!reasons || failed}
          placeholders={
            <>
              <PlaceholderText />
              <PlaceholderText />
              <PlaceholderText maxLength={60} />
            </>
          }
        >
          {notice}
          {reasons && (
            <ul id={`${id}-reasons`} className={styles.factorList}>
              {sortReasons(reasons).map((reason) => {
                const rule = BRACKET_RULES[reason.rule];
                const verdictForShown = shown === undefined ? undefined : reasonVerdict(reason, shown);
                return (
                  <li
                    key={reason.rule}
                    className={classNames(styles.factor, verdictForShown === VerdictEnum.Allowed && styles.unaffected)}
                    data-rule={reason.rule}
                    data-shown-verdict={verdictForShown}
                  >
                    <span className={styles.factorIcon}>
                      <Icon name={ruleIcon(reason)} />
                    </span>
                    <div>
                      <div className={styles.reasonTitle}>
                        {rule ? <Link href={bracketGuidePath(reason.rule)}>{rule.title}</Link> : reason.rule}
                      </div>
                      {rule && <div>{rule.description}</div>}
                      <div className={styles.reasonBrackets}>{reasonBracketsText(reason)}</div>
                      {shown !== undefined && verdictForShown && (
                        <div className={classNames(styles.reasonVerdict, VERDICT_CLASSES[verdictForShown])}>
                          {reasonVerdictText(reason, shown)}
                        </div>
                      )}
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
          {failed && <p className={styles.note}>The estimate could not be loaded. Reload the page to try again.</p>}
        </Pending>
      </div>

      {children}
    </section>
  );
};

export default BracketInfo;
