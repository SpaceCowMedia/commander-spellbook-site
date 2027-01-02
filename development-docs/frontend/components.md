# Components

Every component has its own folder, named like the component, holding `Component.tsx`, its `component.module.scss` and its tests (`Component.test.tsx`). A part only that component uses nests inside its folder; a part that siblings share gets a folder of its own.

## Where a component goes

1. **What it shows decides its area.** A component that shows Magic or Spellbook content lives in the area of that content, whether or not it takes children:

   | Area           | Holds                                                                      |
   | -------------- | -------------------------------------------------------------------------- |
   | `card`         | cards and templates: images, names, links, tooltips, previews, spoiler fog |
   | `symbols`      | mana and other card symbols, color identities, text with symbols in it     |
   | `combo`        | the combo page and what describes a single combo                           |
   | `bracket`      | Commander brackets of combos and decks                                     |
   | `salt`         | salt scores and votes                                                      |
   | `search`       | search inputs, results, pagination and the syntax guide                    |
   | `findMyCombos` | the decklist lookup                                                        |
   | `submission`   | combo and update submissions                                               |
   | `home`         | the home page                                                              |

2. **Anything else goes to `layout` or `ui`,** depending on one question: does it take `children`?
   - `layout` holds components that contain and handle `children`, or other content nodes like the panels of `Tab`: they wrap, arrange, show, hide or animate what they're given. Examples: `PageWrapper`, `Modal`, `Tab`, `Alert`, `PageTurn`.
   - `ui` holds self-contained pieces of the interface that render everything from their props. Examples: `Icon`, `Loader`, `Stepper`, `DotChart`, `Footer`.

A component never imports another component's stylesheet. When two components need the same look, one of them exposes it through a prop, like `<Loader centered />`. Good, bad, risky and neutral results share their colors through `components/ui/tones`: a tone's class only sets `--tone…` variables, which each component paints its own parts with, and every tone comes with an icon and a word so that color is never the only cue.

## Buttons, fields and corners

Buttons and fields take their look from `src/styles/globals.css`, and a module only adds what is its own, like a width:

| Class | For |
| --- | --- |
| `button` | every button, and every link that looks like one |
| `button main` | the one action a page or a dialog is for, solid purple: search, submit, vote, yes. At most one on the screen |
| `button danger` | the button that deletes, in the dialog that asks first |
| `button title` | a button in Josefin Sans. That font sits high in its line, so the class also centers it; `title-py-*` does it anywhere else |
| `button tight` | a button whose parent sets the space around it |
| `button home-button` | the home page, where buttons stay dark and sharp |
| `button-group` | the parent of more than three buttons that stand together: their text is regular instead of bold |
| `field-input` | a text field. `field-frame` is its frame alone, for a field made of several parts |

Corners follow the size of what they round: 12px (`rounded-xl`) for buttons, fields, tiles, notices and lists that open, 16px (`rounded-2xl`) for dialogs, widgets and other big panels, and a full circle for buttons with just an icon and for tags. The home page buttons, its search box and the combos in the results keep 4px (`rounded-sm`), all three alike.

## Changes

Nothing displayed changes suddenly: whatever appears, disappears, moves, resizes or changes look does it with a short CSS animation, and with a plain fade under reduced motion. `Reveal` opens and closes what is behind a condition, `Swap` crossfades between one thing and the next, or slides from one to the other, `LoadingLabel` turns the label of a button into a spinner and back, `FadingImage` fades in an image that arrives late, and `Checkbox` and `StyledSelect` stand in for the native controls, whose tick, text and list of options can't be animated. The whole policy, with which one to use when and how to review a page for it, is in `.claude/skills/smooth-changes/SKILL.md`.

## Logic

Code without JSX lives in `src/lib`, which mirrors the component areas (`lib/card`, `lib/combo`, `lib/salt`…). Helpers that every area uses are grouped by what they do: `lib/charts`, `lib/http`, `lib/react` and `lib/text`. Site-wide modules like `viewTransitions` stay at the root of `lib`. Calls to external services live in `src/services`.

## Imports

Import through the alias paths: `components/…`, `lib/…`, `services/…`, `styles/…`, `assets/…`. Only files in the same folder, or in a folder nested inside it, are imported with `./`. ESLint rejects `../`.

## Links

- Pages of this site, jumps within the page included: `Link` from `next/link`, or `CardLink` for a card. They open in the same tab.
- Other sites, the backend admin included: `ExternalLink`. They open in a new tab.
- Never a plain `<a>`: ESLint allows it only inside `ExternalLink`.
- Pages with work in progress, such as the submission forms, salt voting and the combos Find My Combos found for a deck, wrap it in `NewTabContext`, so the cards and combos it shows open in a new tab instead of throwing the work away. Their own links take `target="_blank"`.
- Logging in is a redirect through the backend and back, not a link to read elsewhere, so it stays in the tab.
