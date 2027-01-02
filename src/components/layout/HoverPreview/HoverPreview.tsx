import styles from './hoverPreview.module.scss';
import React, { use, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ModalPortalContext } from 'components/layout/Modal/Modal';
import classNames from 'lib/react/classNames';
import useSettled from 'lib/react/useSettled';

const TOOLTIP_SIDE_SHIFT_PX = 30;
const TOOLTIP_TOP_SHIFT_PX = 30;
// browsers treat a touch that drifts this far as a tap, so we must too
const TAP_MOVE_TOLERANCE_PX = 16;
const EMULATED_MOUSE_WINDOW_MS = 1000;
const VIEWPORT_MARGIN_PX = 10;
export const CARD_IMAGE_WIDTH_PX = 244;
export const CARD_IMAGE_HEIGHT_PX = 340;

interface Props {
  /* Rendered while hidden too, so a preview that loads its own content can start on the first hover. */
  preview: React.ReactNode;
  /* There turned out to be nothing to preview. */
  empty?: boolean;
  /* How many card widths the preview takes up, which is what it is positioned around. */
  previewCount?: number;
  /* Off leaves a tap to do whatever the trigger does on its own. */
  tapPreviewEnabled?: boolean;
  /* Swallows the desktop click, for a trigger wrapping a link the preview stands in for. */
  suppressClick?: boolean;
  onFirstShow?: () => void;
  onVisibleChange?: (_visible: boolean, _tapped: boolean) => void;
  /* Lets a tapped preview answer a tap on itself, instead of closing like a tap anywhere else does. */
  onPreviewTap?: () => void;
  children?: React.ReactNode;
}

function movedLikeAScroll(start: { x: number; y: number }, end: React.Touch): boolean {
  return (
    Math.abs(end.clientX - start.x) > TAP_MOVE_TOLERANCE_PX || Math.abs(end.clientY - start.y) > TAP_MOVE_TOLERANCE_PX
  );
}

function tapStart(e: React.TouchEvent): { x: number; y: number } | null {
  const touch = e.touches[0];
  return e.touches.length > 1 || !touch ? null : { x: touch.clientX, y: touch.clientY };
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(value, max));
}

const HoverPreview: React.FC<Props> = ({
  preview,
  empty = false,
  previewCount = 1,
  tapPreviewEnabled,
  suppressClick,
  onFirstShow,
  onVisibleChange,
  onPreviewTap,
  children,
}) => {
  const divRef = useRef<HTMLDivElement>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const previewTouchStartRef = useRef<{ x: number; y: number } | null>(null);
  const emulatedMouseSuppressedRef = useRef(false);
  const emulatedMouseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasShownRef = useRef(false);
  const modal = use(ModalPortalContext);
  const [isMounted, setIsMounted] = useState(false);
  const [currentlyHovered, setCurrentlyHovered] = useState(false);
  const [tapPreviewOpen, setTapPreviewOpen] = useState(false);
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  // What the keyboard is on, within the trigger.
  const [focused, setFocused] = useState<Element | null>(null);

  const isOpen = currentlyHovered || tapPreviewOpen || focused !== null;
  const isVisible = isOpen && !empty;
  const [wasVisible, setWasVisible] = useState(isVisible);
  // Hidden but still fading out.
  const [closing, setClosing] = useState(false);
  const previewTappable = tapPreviewOpen && onPreviewTap !== undefined;

  if (isVisible !== wasVisible) {
    setWasVisible(isVisible);
    setClosing(!isVisible);
  }

  useSettled(divRef, closing && 'closing', () => setClosing(false));

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    onVisibleChange?.(isOpen, tapPreviewOpen);
  }, [isOpen, tapPreviewOpen]);

  const noteShown = () => {
    if (hasShownRef.current) {
      return;
    }
    hasShownRef.current = true;
    onFirstShow?.();
  };

  /* Every face is previewed side by side, and a screen too narrow to hold them at full size shrinks
     the whole row rather than cutting it off. The size is derived the same way the stylesheet
     constrains it instead of measured: a fixed box only gets the room left between its left edge
     and the window's, so a measured width would keep a preview squeezed against that edge. */
  const previewScale = (): number =>
    Math.min(1, (window.innerWidth - VIEWPORT_MARGIN_PX * 2) / (CARD_IMAGE_WIDTH_PX * Math.max(previewCount, 1)));

  const handleSingleClick = (event: React.MouseEvent<HTMLSpanElement>) => {
    if (suppressClick && !deviceIsMobile()) {
      event.preventDefault();
    }
  };

  // a tap makes the browser fire a mouse sequence afterwards; those events must not be able to
  // show a preview, because that preview would have no tap catcher behind it to dismiss it
  const suppressEmulatedMouse = () => {
    emulatedMouseSuppressedRef.current = true;
    if (emulatedMouseTimerRef.current) {
      clearTimeout(emulatedMouseTimerRef.current);
    }
    emulatedMouseTimerRef.current = setTimeout(() => {
      emulatedMouseSuppressedRef.current = false;
    }, EMULATED_MOUSE_WINDOW_MS);
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLSpanElement>) => {
    suppressEmulatedMouse();
    // a hover left over from a mouse must never survive into a touch interaction
    setCurrentlyHovered(false);

    touchStartRef.current = tapStart(e);
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLSpanElement>) => {
    suppressEmulatedMouse();

    const start = touchStartRef.current;
    touchStartRef.current = null;

    if (!tapPreviewEnabled || !start) {
      return;
    }

    const touch = e.changedTouches[0];
    if (!touch || movedLikeAScroll(start, touch)) {
      return;
    }

    // cancels the emulated mouse sequence, so the tap never reaches links underneath
    e.preventDefault();
    noteShown();
    setMousePosition({ x: touch.clientX, y: touch.clientY });
    setTapPreviewOpen(true);
  };

  const closeTapPreview = () => {
    setTapPreviewOpen(false);
    setCurrentlyHovered(false);
  };

  const handleTapCatcherTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    closeTapPreview();
  };

  const handleTapCatcherClick = (e: React.MouseEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    closeTapPreview();
  };

  // the preview sits inside the trigger, which must not take a tap on the preview for its own
  const handlePreviewTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    e.stopPropagation();
    previewTouchStartRef.current = tapStart(e);
  };

  const handlePreviewTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const start = previewTouchStartRef.current;
    previewTouchStartRef.current = null;
    const touch = e.changedTouches[0];
    if (!start || !touch || movedLikeAScroll(start, touch)) {
      return;
    }
    // cancels the emulated click, so the tap never reaches a link around the trigger
    e.preventDefault();
    onPreviewTap?.();
  };

  const handlePreviewClick = (e: React.MouseEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    onPreviewTap?.();
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLSpanElement>) => {
    if (!divRef.current || tapPreviewOpen || emulatedMouseSuppressedRef.current) {
      return;
    }

    noteShown();

    setCurrentlyHovered(true);
    setMousePosition({ x: e.clientX, y: e.clientY });
  };

  const handleFocus = (e: React.FocusEvent<HTMLSpanElement>) => {
    if (e.target.matches(':focus-visible')) {
      noteShown();
      setFocused(e.target);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLSpanElement>) => {
    if (e.key === 'Escape') {
      setFocused(null);
    }
  };

  const handleMouseOut = (e: React.MouseEvent<HTMLSpanElement>) => {
    // crossing from one child of the trigger to another is not leaving it, and must not restart a countdown
    if (e.relatedTarget instanceof Node && e.currentTarget.contains(e.relatedTarget)) {
      return;
    }
    if (divRef.current) {
      setCurrentlyHovered(false);
    }
  };

  useEffect(() => {
    if (!tapPreviewOpen) {
      return;
    }
    const handleScroll = () => setTapPreviewOpen(false);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [tapPreviewOpen]);

  // Beside what has the focus, which the page may still be scrolling to.
  useEffect(() => {
    if (!focused) {
      return;
    }
    const follow = () => {
      const { left, right, top, height } = focused.getBoundingClientRect();
      const roomier = left > document.documentElement.clientWidth - right ? left : right;
      setMousePosition({ x: roomier, y: top + height / 2 });
    };
    follow();
    window.addEventListener('scroll', follow, { passive: true, capture: true });
    return () => window.removeEventListener('scroll', follow, { capture: true });
  }, [focused]);

  useEffect(() => {
    return () => {
      if (emulatedMouseTimerRef.current) {
        clearTimeout(emulatedMouseTimerRef.current);
      }
    };
  }, []);

  const getTooltipTop = (mouseY: number): string => {
    const preferredTop = mouseY - TOOLTIP_TOP_SHIFT_PX;

    if (!isMounted) {
      return preferredTop + 'px';
    }

    const height = CARD_IMAGE_HEIGHT_PX * previewScale();
    return clamp(preferredTop, VIEWPORT_MARGIN_PX, window.innerHeight - VIEWPORT_MARGIN_PX - height) + 'px';
  };

  function deviceIsMobile(): boolean {
    return isMounted && window?.innerWidth <= 1024;
  }

  /* The preview goes beside the cursor on the side with more room, switching sides rather than
     shrinking when it doesn't fit there, and only covers the cursor when it fits on neither. How far
     beside it is a translation, so that it slides over when it switches sides but never trails the cursor. */
  const getTooltipPosition = (mouseX: number): React.CSSProperties => {
    if (!isMounted) {
      return { left: 0 };
    }

    const width = CARD_IMAGE_WIDTH_PX * previewCount * previewScale();
    // unlike innerWidth, this leaves out the scrollbar the preview can't be drawn over
    const viewportWidth = document.documentElement.clientWidth;
    const rightLimit = viewportWidth - VIEWPORT_MARGIN_PX - width;
    const rightOfCursor = mouseX + TOOLTIP_SIDE_SHIFT_PX;
    const leftOfCursor = mouseX - TOOLTIP_SIDE_SHIFT_PX - width;
    const sides = mouseX < viewportWidth / 2 ? [rightOfCursor, leftOfCursor] : [leftOfCursor, rightOfCursor];
    const side = sides.find((side) => side >= VIEWPORT_MARGIN_PX && side <= rightLimit) ?? sides[0];
    const shift = side - mouseX;

    return { left: clamp(side, VIEWPORT_MARGIN_PX, rightLimit) - shift, translate: `${shift}px` };
  };

  return (
    <span
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseMove}
      onMouseOut={handleMouseOut}
      onFocus={handleFocus}
      onBlur={() => setFocused(null)}
      onKeyDown={handleKeyDown}
      onClick={handleSingleClick}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {isMounted &&
        tapPreviewOpen &&
        createPortal(
          <div className={styles.tapCatcher} onTouchEnd={handleTapCatcherTouchEnd} onClick={handleTapCatcherClick} />,
          modal ?? document.body,
        )}
      <div
        ref={divRef}
        // A picture of what the trigger names, which would otherwise be read as a part of it.
        aria-hidden="true"
        className={classNames(styles.hoverPreview, isVisible && styles.visible, previewTappable && styles.tappable)}
        onTouchStart={previewTappable ? handlePreviewTouchStart : undefined}
        onTouchEnd={previewTappable ? handlePreviewTouchEnd : undefined}
        onClick={previewTappable ? handlePreviewClick : undefined}
        style={{
          display: isVisible || closing ? 'flex' : 'none',
          top: getTooltipTop(mousePosition.y),
          ...getTooltipPosition(mousePosition.x),
        }}
      >
        {preview}
      </div>
      {children}
    </span>
  );
};

export default HoverPreview;
