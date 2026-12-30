import { RuleEnum } from '@space-cow-media/spellbook-client';
import type { SpellbookIcon } from 'components/ui/Icon/Icon';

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

export const ruleIcon = (rule: RuleEnum): SpellbookIcon => RULE_ICONS[rule] ?? 'bracket';
