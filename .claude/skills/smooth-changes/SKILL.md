---
name: smooth-changes
description: The UX policy that nothing displayed on Commander Spellbook changes suddenly - whatever appears, disappears, moves, resizes or changes look does it with an animation. Use whenever adding, changing or reviewing anything the site renders (components, pages, styles, loading and error states, forms, lists, buttons, hover and focus states), and to audit the site for sudden changes.
---

# Smooth changes

**Nothing displayed changes suddenly.** Whatever a user can see appear, disappear, move, resize, reorder, or change its text or color does it with a short animation. That includes the small things: an option picked in a radio group, a button that becomes a spinner, an error under a field, a count that goes from 3 to 4, a hover.

A change to the UI isn't done until every state it can go through has been checked against this list, in both directions:

- Something appears or disappears: hints, errors, badges, buttons, rows, whole sections. Its neighbours must glide too, not jump into the gap.
- Something replaces something else: button and spinner, spinner and content, one message and another, one icon and another.
- Text changes: labels, counts, results, captions, headings.
- A list gains, loses or reorders items, or is emptied while the next one loads.
- Data arrives: first load, load more, refresh, failure, nothing found.
- State shows in the look: hover, focus, pressed, selected, disabled, invalid, loading.
- Something is only known after hydration: cookies, dates, the time, the login.
- Images load.

Only three things are exempt: what the user is typing or dragging, scrolling, and content that replaces a skeleton of the same shape nobody could tell apart.

## What to use

Look for the row that fits before writing any new animation.

| What changes | Use |
| --- | --- |
| Something behind a condition, or the rows of a list | `Reveal`: opens what appears, closes what disappears. `inline` for badges and words in a line, `fade` for what lies over something else and takes up no room, `as="li"` for the items of a list. |
| One thing takes the place of another | `Swap`: crossfades and glides from one size to the other whenever its `id` changes. `inline` for labels and other short text. `slide="forward"` or `"back"` for the next in a sequence, inside a frame that stays, as on the salt voting page. |
| A button that loads | `LoadingLabel` around its label, which keeps the button's size, or `LoadMoreButton` at the end of a list. The button never leaves: it takes `aria-busy` and `aria-disabled` and ignores clicks, so it keeps the focus. |
| An image that arrives late | `FadingImage`, always with the `width` and `height` (or an `aspect-ratio`) of the image itself, so that nothing moves when it loads. |
| A checkbox or a select | `Checkbox` and `StyledSelect`. The tick, the text and the list of options of the native ones change at once, whatever their style says. |
| A list that drops down | `option-list` and `list-option` (`globals.css`) in an absolutely positioned `Reveal`, as in `StyledSelect` and `AutocompleteInput`. The frame unfolds while what scrolls in it keeps its height, or a scrollbar flashes. It hangs from its field as one shape: `data-popup` on the field squares the corners they share, and the list's first border lies over the field's last one. Menus that stay mounted unfold with `clip-path`, as in `UserDropdown`. |
| Text put in a field by code: a suggestion picked, a reset | `filledText(times)`, the class that fades it in. A placeholder fades in by itself. |
| Color, border, shadow, opacity | Nothing: links, buttons and fields transition by default (`globals.css`). Other elements take `transition-colors`. A module that sets its own `transition` must list the colors too, and `opacity` for what gets disabled. |
| Bold | `-webkit-text-stroke-width` with a transition. `font-weight` can't be animated with our fonts and pushes what comes after. |
| A bar, meter or dot | A CSS transition on its size or position (`Meter`, `SaltMeter`, `DotChart`). |
| Pages, tabs, sorting or regrouping results, a page turn | A React `<ViewTransition>` with a type from `lib/viewTransitions`, started from the input that asks for it. |
| A dialog | `Modal`, which fades in and out by itself. |
| Fields that open and close but must stay mounted | `grid-template-rows` between `0fr` and `1fr` around a `min-h-0 overflow-hidden` child, as in `BracketInfo`. |

`Reveal` needs a `key` on every child of a list; one that is the row's index animates the wrong row, so use `useRowKeys` for editable lists. `Swap` updates its content in place while the `id` stays the same: put in the `id` exactly what should crossfade.

```tsx
<Reveal>{error && <ErrorMessage>{error}</ErrorMessage>}</Reveal>

<p>
  <Swap id={count} inline>
    {count}
  </Swap>{' '}
  combos found
</p>

<button className="button" aria-busy={saving} aria-disabled={saving} onClick={() => !saving && save()}>
  <LoadingLabel loading={saving}>Save</LoadingLabel>
</button>
```

A parent of `Reveal` that spaces its children with `gap` sets `--reveal-gap` to the same length (and `--reveal-row-gap` when they also wrap), or the gap of what closes goes at once in the end. Margins of the children don't collapse through a `Reveal` or a `Swap`, so they add up with those around it. What sticks out of them by more than 1rem, like a wide shadow, needs a larger `--reveal-bleed`.

An `inline` one has no minimum width, so it disappears in a `w-min` or `min-content` box and in a flex row that is short of room, unless its parent has `shrink-0`, and it drops the spaces at its edges: keep them outside, as in the example. An absolutely positioned child needs its position on the wrapper.

## Loading

- Keep what is on screen until its replacement is there. Never empty a list to load the next one: dim it, then crossfade.
- A loader that takes the place of something keeps that thing's box, so nothing below it moves twice.
- Failures and empty results are states too, and arrive as smoothly as the content would have.

## Traps

All of these were found on the site, and none of them shows in the code at a glance:

- **`key={value}` on the element that shows the value** animates the new one in, while the old one vanishes. Use `Swap`.
- **A component defined inside another**, or passed inline to a library, is another component on every render: all it shows is replaced. Define it outside.
- **What closes loses its content first**: a dialog open while `selected` isn't `null` empties itself the moment it starts to fade out. Keep whether it is open apart from what it shows.
- **`display` transitions, even with `allow-discrete`, do nothing in Firefox.** Close or unmount once the exit has ended, as `Modal` does.
- **`:focus` lasts after a click**, so what looks active on `:focus` stays lit until the user clicks elsewhere, even back from the tab it opened. Style `:focus-visible`, and leave `:focus` to text fields. `:hover` does the same after a tap, unless it is within `@media (hover: hover)`.
- **A row that isn't full** has wider cards, which narrow when more arrive. Load as many as fill the rows, or move them in a view transition.
- **A scrollbar that comes or goes** moves the page or the list by its width. What scrolls and changes length takes `scrollbar-gutter: stable`.
- **In a view transition the old page is gone from the first frame.** Whatever isn't in a `<ViewTransition>` of its own snaps to its new place: check what is around and after the thing that moves, the button that started it too.
- **Scrolling from code** glides, or is explicitly `instant` when the page changes under it.

## Rules for the motion itself

- **CSS only.** JavaScript may pick which animation applies, or keep something mounted until its exit ends (as `Lingering` and `Modal` do). It never moves anything: no `requestAnimationFrame`, no `element.animate`, no animation library.
- **View transitions start from an input, never from data that arrives on its own.** Firefox can lose a click that lands while one starts. Use `Reveal`, `Swap` or CSS for data.
- Take durations and easings from the variables in `src/styles/view-transitions.css`. State changes take 150ms, crossfades and reveals 250ms, movement up to 450ms. Nothing overshoots or bounces.
- A slide covers the full width and doesn't fade. A short offset with a fade reads as a fade, so make it one.
- **Reduced motion** keeps the fades and drops the movement (`prefers-reduced-motion: reduce`, `motion-reduce:`). What leaves keeps its room until it has faded, or it is squashed before anybody sees the fade.
- Never delay the user: whatever is coming in can be used at once, and what is leaving is `inert`.
- `display`, `height: auto`, `visibility: hidden` and unmounting don't animate on their own. Pair `visibility` with `opacity`, and use the components above for the rest.

## Reviewing

1. List every state of what changed. These find the sudden ones in the code:

   ```bash
   grep -rnE "&& \(?$|&& <|\? \(?$|\? <|: null" src --include=*.tsx       # conditional rendering
   grep -rnE "return null|return <Loader|return <Dimmer" src --include=*.tsx  # whole components that come and go
   grep -rnE "hidden|invisible|display: none" src                          # toggled classes
   grep -rnE ":hover|:focus|:active|:disabled|hover:|focus:" src --include=*.scss  # state without a transition next to it
   ```

2. Drive each state in the browser, both ways, in Chromium and Firefox: slow down the network, make a request fail, find nothing, click twice, change your mind halfway. Slow the motion down to see it, with `--crossfade-duration: 2s` on the root element.
3. Measure when in doubt, on a production build, since frames are dropped in development: sample the box, the opacity and the text of the element and of what follows it on every frame of the change. A jump is a change of more than a few pixels between two frames, or an opacity that goes from 0 to 1 without anything in between. Boxes say nothing about a view transition: slow it down through `document.getAnimations()` and look at screenshots of it.
4. Repeat with reduced motion on.
5. Compare the page at rest with what it was before: an added wrapper must not change a margin, a height or a color.

A finding is fixed with the change that is being reviewed, not left for later.
