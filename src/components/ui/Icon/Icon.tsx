import styles from './icon.module.scss';
import {
  faArrowUpRightDots,
  faArrowUpWideShort,
  faCartShopping,
  faCertificate,
  faCheckDouble,
  faCircleExclamation,
  faCircleInfo,
  faCircleXmark,
  faCode,
  faCoins,
  faDollarSign,
  faFileLines,
  faFingerprint,
  faHashtag,
  faInfinity,
  faKey,
  faEye,
  faLightbulb,
  faListCheck,
  faListOl,
  faPalette,
  faScaleBalanced,
  faSeedling,
  faSignature,
  faStar,
  faTags,
  faTriangleExclamation,
  faClose,
  faChevronLeft,
  faChevronRight,
  faClone,
  faCheck,
  faXmark,
  faSun,
  faMoon,
  faCircleHalfStroke,
  faPencil,
  faQuestion,
  faComments,
  faTrashCan,
  faDiamond,
  faArrowDown19,
  faCheckCircle,
  faLock,
  faPentagon,
  faCircleQuestion,
  faAngleRight,
  faPlus,
  faSquare,
  faHandFist,
  faDroplet,
  faTag,
  faBan,
  faWandMagicSparkles,
  faRotateLeft,
  faRotateRight,
  faExplosion,
  faBrain,
  faForward,
  faTrophy,
  faFlagCheckered,
  faBolt,
  faMasksTheater,
  faWindowMaximize,
  faWindowRestore,
  faAddressBook,
  faDice,
  faVolcano,
  faLayerGroup,
  faGaugeHigh,
  faGem,
  faHourglassEnd,
  faArrowsSpin,
  faUserSecret,
  faHand,
  faCrown,
  faBook,
  faChessRook,
  faThumbtack,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import faSaltShaker from './saltShaker';
import classNames from 'lib/react/classNames';
import React from 'react';

const SPELLBOOK_ICONS = {
  graveyard: styles.graveyard,
  battlefield: styles.battlefield,
  commander: styles.commandZone,
  commandZone: styles.commandZone,
  hand: styles.hand,
  library: styles.library,
  exile: styles.exile,
  archidekt: styles.archidekt,
};

const SPELLBOOK_FA_ICONS = {
  circleInfo: faCircleInfo,
  triangleExclamation: faTriangleExclamation,
  circleExclamation: faCircleExclamation,
  lightbulb: faLightbulb,
  circleXmark: faCircleXmark,
  star: faStar,
  signature: faSignature,
  hashtag: faHashtag,
  palette: faPalette,
  checkDouble: faCheckDouble,
  listCheck: faListCheck,
  listOl: faListOl,
  infinity: faInfinity,
  arrowUpRightDots: faArrowUpRightDots,
  dollarSign: faDollarSign,
  scaleBalanced: faScaleBalanced,
  certificate: faCertificate,
  cartShopping: faCartShopping,
  fingerprint: faFingerprint,
  tags: faTags,
  arrowUpWideShort: faArrowUpWideShort,
  seedling: faSeedling,
  fileLines: faFileLines,
  key: faKey,
  coins: faCoins,
  code: faCode,
  eye: faEye,
  close: faClose,
  chevronLeft: faChevronLeft,
  chevronRight: faChevronRight,
  copy: faClone,
  check: faCheck,
  cross: faXmark,
  sun: faSun,
  moon: faMoon,
  halfStrokeCircle: faCircleHalfStroke,
  pencil: faPencil,
  question: faQuestion,
  circleQuestion: faCircleQuestion,
  comments: faComments,
  trash: faTrashCan,
  template: faDiamond,
  bracket: faArrowDown19,
  complete: faCheckCircle,
  lock: faLock,
  pentagon: faPentagon,
  greaterThan: faAngleRight,
  plus: faPlus,
  card: faSquare,
  fist: faHandFist,
  droplet: faDroplet,
  tag: faTag,
  salt: faSaltShaker,
  ban: faBan,
  wandSparkles: faWandMagicSparkles,
  rotateLeft: faRotateLeft,
  rotateRight: faRotateRight,
  explosion: faExplosion,
  brain: faBrain,
  forward: faForward,
  trophy: faTrophy,
  flagCheckered: faFlagCheckered,
  bolt: faBolt,
  masks: faMasksTheater,
  windowMaximize: faWindowMaximize,
  windowRestore: faWindowRestore,
  addressBook: faAddressBook,
  dice: faDice,
  volcano: faVolcano,
  layerGroup: faLayerGroup,
  gaugeHigh: faGaugeHigh,
  gem: faGem,
  hourglassEnd: faHourglassEnd,
  arrowsSpin: faArrowsSpin,
  userSecret: faUserSecret,
  openHand: faHand,
  crown: faCrown,
  book: faBook,
  chessRook: faChessRook,
  thumbtack: faThumbtack,
};

/* a square narrowed into the portrait shape of a Magic card */
const SPELLBOOK_FA_ICON_CLASSES: Partial<Record<keyof typeof SPELLBOOK_FA_ICONS, string>> = {
  card: styles.card,
};

export type SpellbookIcon = keyof typeof SPELLBOOK_ICONS | keyof typeof SPELLBOOK_FA_ICONS;

interface Props {
  name: SpellbookIcon;
  className?: string;
  onClick?: React.MouseEventHandler;
}

const Icon: React.FC<Props> = ({ name, className, onClick }) => {
  if (name in SPELLBOOK_ICONS) {
    return (
      <i
        className={classNames(styles.icon, SPELLBOOK_ICONS[name as keyof typeof SPELLBOOK_ICONS], className)}
        onClick={onClick}
      />
    );
  }
  if (name in SPELLBOOK_FA_ICONS) {
    return (
      <FontAwesomeIcon
        className={classNames(
          styles.icon,
          SPELLBOOK_FA_ICON_CLASSES[name as keyof typeof SPELLBOOK_FA_ICONS],
          className,
        )}
        icon={SPELLBOOK_FA_ICONS[name as keyof typeof SPELLBOOK_FA_ICONS]}
        onClick={onClick}
      />
    );
  }

  return null;
};

export default Icon;
