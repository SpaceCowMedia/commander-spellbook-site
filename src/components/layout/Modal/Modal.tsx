import styles from './modal.module.scss';
import classNames from 'lib/react/classNames';
import React, {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  ViewTransition,
} from 'react';
import ReactDOM from 'react-dom';
import Icon from 'components/ui/Icon/Icon';
import { MODAL_RESIZE } from 'lib/viewTransitions';

// A modal dialog sits in the top layer, above anything portalled to the body, so popups inside it portal into it.
export const ModalPortalContext = createContext<HTMLElement | null>(null);

// How many modals the content is nested in, so that it can open no further ones.
export const ModalDepthContext = createContext(0);

interface Props {
  open?: boolean;
  /* Names the dialog for screen readers, which read it out as it opens. */
  label: string;
  children: React.ReactNode;
  onClose: () => void;
  footer?: React.ReactNode;
  size?: 'small' | 'medium' | 'large';
  closeIcon?: boolean;
}

const isOutside = (dialog: HTMLElement, event: React.MouseEvent) => {
  const box = dialog.getBoundingClientRect();
  return event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom;
};

const Modal: React.FC<Props> = ({ open = false, label, children, onClose, footer, size, closeIcon }) => {
  // The ref opens the dialog in the commit that mounts it, so that a view transition captures it open.
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [dialog, setDialog] = useState<HTMLDialogElement | null>(null);
  // Closed but still fading out, so its content stays until it is gone.
  const [closing, setClosing] = useState(false);
  const [wasOpen, setWasOpen] = useState(open);
  const pressedOutside = useRef(false);
  const depth = useContext(ModalDepthContext);

  if (open !== wasOpen) {
    setWasOpen(open);
    setClosing(!open);
  }

  const attachDialog = useCallback((node: HTMLDialogElement | null) => {
    dialogRef.current = node;
    setDialog(node);
  }, []);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }
    if (open) {
      if (!dialog.open) {
        dialog.showModal();
      }
      return;
    }
    // Closed only once faded out: a closed dialog isn't displayed, and Firefox can't animate that.
    let reopened = false;
    Promise.allSettled(dialog.getAnimations().map((animation) => animation.finished)).then(() => {
      if (!reopened) {
        dialog.close();
        setClosing(false);
      }
    });
    return () => {
      reopened = true;
    };
  }, [open]);

  if ((!open && !closing) || typeof document === 'undefined') {
    return null;
  }

  // Content regrouped in place resizes the whole dialog as one snapshot, its own name told apart from any other modal's.
  return ReactDOM.createPortal(
    <ViewTransition update={MODAL_RESIZE} default="none">
      <dialog
        ref={attachDialog}
        aria-label={label}
        className={classNames(styles.modal, size && styles[size], !open && styles.closing)}
        inert={!open}
        onCancel={(event) => {
          event.preventDefault();
          onClose();
        }}
        onPointerDown={(event) => {
          pressedOutside.current = event.target === dialog && isOutside(dialog, event);
        }}
        onClick={(event) => {
          if (pressedOutside.current && event.target === dialog && isOutside(dialog, event)) {
            onClose();
          }
        }}
      >
        <ModalPortalContext value={dialog}>
          <ModalDepthContext value={depth + 1}>
            {closeIcon && (
              <div className={styles.closeIcon}>
                <button type="button" aria-label="Close" onClick={onClose}>
                  <Icon name="close" />
                </button>
              </div>
            )}
            <div className={styles.content}>{children}</div>
            {footer && <div className={styles.footer}>{footer}</div>}
          </ModalDepthContext>
        </ModalPortalContext>
      </dialog>
    </ViewTransition>,
    document.body,
  );
};

export default Modal;
