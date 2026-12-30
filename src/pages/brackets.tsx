import React from 'react';
import Link from 'next/link';
import ArtCircle from 'components/card/ArtCircle/ArtCircle';
import ExternalLink from 'components/layout/ExternalLink/ExternalLink';
import SpellbookHead from 'components/layout/SpellbookHead/SpellbookHead';
import { BRACKET_ARTICLE_URL } from 'lib/bracket/brackets';
import styles from './brackets.module.scss';

const BracketGuide: React.FC = () => {
  return (
    <>
      <SpellbookHead
        title="Commander Spellbook: Brackets"
        description="Explanation for the Commander Spellbook bracket classification algorithm"
      />
      <div className={`static-page ${styles.bracketGuideContainer}`}>
        <ArtCircle cardName="Rules Lawyer" className="m-auto md:block hidden" />
        <h1 className="heading-title">How We Classify Brackets</h1>

        <p>
          Commander Spellbook evaluates each combo for all five brackets of Commander play. The explanations on this
          page will help you decide whether a combo is appropriate for your intended bracket.
        </p>
        <p>
          If a combo is marked "not allowed", you likely shouldn't include it unless you have a good argument for making
          an exception and your playgroup approves.
        </p>
        <p>
          A combo can earn the "judgement call" label for many reasons. You can make some of these judgements on your
          own, knowing the context of your deck and intended playstyle. In other cases your playgroup may need to
          discuss how they want to interpret certain bracket rules.
        </p>
        <p>
          The Commander Format Panel says the bracket system is not intended to be a "list of rules or constraints". We
          are not the authority for how you play Commander, and our algorithmic classification of combos doesn't know
          your overall gameplan when everything is combined. Our intent is to give you and your playgroup the tools to
          simplify deckbuilding and pregame conversations in bracket play. Your specific context can always overrule our
          general guidelines, and this page can help you decide when that's appropriate.
        </p>
        <p>
          For more information on the bracket system, see the official overview from{' '}
          <ExternalLink href="https://magic.wizards.com/en/formats/commander#brackets">
            the Commander Format Panel
          </ExternalLink>
          .
        </p>

        <ul>
          <li id="banned_cards">
            <b>Banned Cards</b>: This combo includes one or more cards banned in Commander, which are not legal at any
            bracket. You can view all banned cards{' '}
            <ExternalLink href="https://scryfall.com/search?q=banned%3Aedh">with this Scryfall search</ExternalLink>.
          </li>
          <li id="mass_land_denial">
            <b>Mass Land Denial</b>: The official bracket announcements ban "any cards and common game plans that mess
            with several of people's lands or the mana they produce" from brackets 1 through 4, due to how frustrating
            these effects can be. This combo either produces a mass land denial result, or includes a card that can
            cause mass land denial on its own. These cards are identified from{' '}
            <ExternalLink href="https://scryfall.com/search?q=otag%3Amass-land-denial">this Scryfall tag</ExternalLink>,
            adjusted by editorial judgement. Please <Link href="/submit-an-update/">let us know</Link> if we have tagged
            a mass land denial card that sees uncontroversial play in lower brackets, especially if the card is recently
            released or recently tagged on Scryfall. Cards displayed inside a template (a selection of card options
            inside one box) are not evaluated.
          </li>
          <li id="unlikely_mass_land_denial">
            <b>Unlikely Mass Land Denial</b>: This combo can technically cause "
            <Link href="#mass_land_denial">mass land denial</Link>", which is not allowed in brackets 1 through 4, but
            we consider it unlikely to happen in most decks. For example, combos that include Ajani Vengeant earn this
            tag, but unless your deck can regularly activate his ultimate, you can ignore this reason for bracket
            purposes.
          </li>
          <li id="game_changers">
            <b>Game Changers</b>: The official bracket announcements invented the concept of "game changers", specific
            cards that "dramatically warp" games. This combo includes at least one of these cards, so it is not allowed
            in brackets 1 or 2. You can view all game changers{' '}
            <ExternalLink href="https://scryfall.com/search?q=is%3Agame-changer">
              with this Scryfall search
            </ExternalLink>
            .
          </li>
          <li id="many_game_changers">
            <b>Many Game Changers</b>: This combo includes four, five, or six{' '}
            <Link href="#game_changers">game changers</Link>, so it is not allowed in brackets 1, 2, or 3.
          </li>
          <li id="too_many_game_changers">
            <b>Too Many Game Changers</b>: This combo (somehow) includes seven or more{' '}
            <Link href="#game_changers">game changers</Link>, so it is not allowed in brackets 1 through 4.
          </li>
          <li id="fast_mana_game_changers">
            <b>Fast Mana Game Changers</b>: The December 2026 official bracket update separated some{' '}
            <Link href="#game_changers">game changers</Link> into the "permanent fast mana" subcategory, powerful early
            ramp effects that, when played in combination with each other, can lead to such a strong early advantage
            that the game is no longer fun. This combo includes at least one fast mana game changer, so it is not
            allowed in brackets 1, 2, or 3. You can view a list of Permanent Fast Mana Game Changers in{' '}
            <ExternalLink href={BRACKET_ARTICLE_URL}>the December 2026 bracket announcement</ExternalLink>. Note that
            Sol Ring is exempt from this classification due to its special history in the format. We identify these
            cards using Scryfall's API.
          </li>
          <li id="too_many_fast_mana_game_changers">
            <b>Too Many Fast Mana Game Changers</b>: This combo includes four or more{' '}
            <Link href="#fast_mana_game_changers">permanent fast mana game changers</Link>, so it is not allowed in
            brackets 1 through 4.
          </li>
          <li id="extra_turn_cards">
            <b>Extra Turn Cards</b>: The official bracket announcements allow any deck to take a single extra turn per
            game, but put constraints on multiple extra turns to avoid frustrating opponents. This combo includes two or
            more cards that can take an extra turn, so it is not allowed in brackets 1, 2, or 3. We identify these cards
            using <ExternalLink href="https://scryfall.com/search?q=otag%3Aextra-turn">this Scryfall tag</ExternalLink>,
            adjusted by editorial judgement. Please <Link href="/submit-an-update/">let us know</Link> if we have tagged
            an extra turn card that does not regularly produce an extra turn, especially if the card is recently
            released or recently tagged on Scryfall. Cards displayed inside a template (a selection of card options
            inside one box) are not evaluated.
          </li>
          <li id="unlikely_extra_turns">
            <b>Unlikely Extra Turns</b>: This combo can technically cause{' '}
            <Link href="#extra_turn_cards">too many extra turns</Link>, which is not allowed in brackets 1, 2, or 3, but
            we consider it unlikely to happen in most decks. For example, the Commander Format Panel has acknowledged
            that Ral Zarek is fine in low bracket play unless your deck can regularly activate its ultimate.
          </li>
          <li id="infinite_extra_turns">
            <b>Extra Turns Result</b>: This combo produces a result that represents more than one extra turn, so it is
            not allowed in brackets 1, 2, or 3.
          </li>
          <li id="control_all_opponents">
            <b>Control All Opponents</b>: This combo gains control of each of your opponents during at least one turn.
            There is no official guidance on this interaction, but we consider it so close to{' '}
            <Link href="#extra_turn_cards">taking multiple extra turns</Link> that we classify it the same way, marking
            it not allowed in brackets 1, 2, or 3.
          </li>
          <li id="control_some_opponents">
            <b>Control Some Opponents</b>: This combo gains control of one or two opponents during their next turn.
            There is no official guidance on this interaction, but this type of effect is hard to reconcile with the
            "mutual enjoyment" guideline for bracket 2, and it is also similar to{' '}
            <Link href="#extra_turn_cards">taking extra turns</Link>. Because of this, we mark this combo not allowed in
            brackets 1 or 2, and ask you to use your judgement before playing it in bracket 3.
          </li>
          <li id="two_card_combo">
            <b>Two-Card Combo</b>: This combo only needs two cards and produces a powerful result, so it is not allowed
            in brackets 1, 2, or 3 according to official bracket announcements.
          </li>
          <li id="contextual_two_card_combo">
            <b>Contextual Two-Card Combo</b>: This combo may or may not be a{' '}
            <Link href="#two_card_combo">two-card combo</Link>, so human judgement is needed before playing it in
            brackets 1, 2, or 3. Some combos earn this tag because of a contextual result, in which case you can ignore
            this tag if your deck and its typical board state cannot use the results for a win or a major advantage.
            Other combos earn this tag because of a notable prerequisite; if your deck can only fulfill the
            prerequisites using a specific third card (rather than through typical gameplay), then it is not a true
            two-card combo in your deck and you can ignore this tag.
          </li>
          <li id="three_card_combo_with_commander">
            <b>Three-Card Combo with Commander</b>: This combo requires three cards, but one of them might be your
            commander. If none of the cards are your commander, ignore this tag. If it is your commander, consider
            discussing the combo with your playgroup before playing it in brackets 1, 2, and 3. A Commander Format Panel
            member (in a livestream) has said a commander always counts as a third card, but this is not a consensus
            opinion in all Commander communities. Since you always have access to your commander, this combo may happen
            just as often as a true two-card combo, especially if your commander is cheap or difficult to remove.
          </li>
          <li id="three_card_combo_with_library_card">
            <b>Three-Card Combo with Card in Library</b>: This combo requires three cards, but one of them can start in
            your library. Officially, this is acceptable at all brackets, but we encourage you to check with your
            playgroups first in brackets 1, 2, and 3. Since you do not have to draw the card in your library, this is
            essentially a two-card combo with a minor additional deck-building requirement.
          </li>
          <li id="win_from_hand">
            <b>Abrupt Win</b>: This combo produces a powerful result without requiring any setup (meaning every card can
            begin in the hand, library, and/or command zone). This makes it an "abrupt win condition", which the
            official bracket announcements do not allow in brackets 1, 2, or 3.
          </li>
          <li id="contextual_win_from_hand">
            <b>Contextual Abrupt Win</b>: This combo might or might not meet the definition of an{' '}
            <Link href="#win_from_hand">abrupt win</Link>, so human judgement is required before playing it in brackets
            1, 2, or 3. A combo might earn this tag because of the results, and may be okay for low-bracket play if your
            deck and its typical board state cannot use the result to great effect. Other combos earn this tag because
            of the "notable prerequisites" section. If the prerequisites are trivial for your deck to achieve, then
            treat this as an abrupt win. If the prerequisites require you to build up a strong board before the turn you
            win, then this might be okay for lower bracket play.
          </li>
          <li id="win_from_one_permanent">
            <b>Win from One Permanent</b>: This combo might or might not meet the definition of an{' '}
            <Link href="#win_from_hand">abrupt win</Link>, so human judgement is required before playing it in brackets
            1, 2, or 3. This combo can produce a powerful result beginning with only one permanent on the battlefield,
            using other cards in hand, library, and/or the command zone. This is likely only acceptable for lower
            bracket play if the permanent cannot reasonably be cast the same turn you combo off, and if the permanent
            represents enough of an obvious threat that opponents will understand it as a build-up to winning. Some of
            these combos also produce results that are only powerful in certain decks; if your deck cannot typically use
            the results to great effect, the combo might be okay for lower brackets regardless of how abrupt it is.
          </li>
          <li id="lock">
            <b>Lock</b>: This combo has a result we label a "lock", restricting at least one opponent's actions until
            the board state changes. We consider this against the spirit of brackets 1 and 2, and recommend discussing
            the specific combo with your playgroup before playing it in bracket 3. Locks include many unique effects,
            vary widely in power level, and are often the cause of disagreement. We do not process update submissions
            that try to reclassify a lock combo's bracket. If the lock seems especially weak and/or fun, make the case
            directly to your playgroup.
          </li>
          <li id="skip_turns">
            <b>Skips All Turns</b>: This combo skips all your future turns, combining it with a way to survive until
            your opponents have lost by drawing from an empty library. There is no official guidance on this game plan,
            but it goes against the "incremental win condition" guidance for bracket 2. We mark it not allowed in
            brackets 1 and 2, and recommend you use your judgement before playing it in bracket 3.
          </li>
        </ul>
      </div>
    </>
  );
};

export default BracketGuide;
