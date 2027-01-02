import styles from './userDropdown.module.scss';
import React, { useEffect, useRef, useState } from 'react';
import CookieService from 'services/cookie.service';
import Link from 'next/link';
import Reveal from 'components/layout/Reveal/Reveal';
import ExternalLink from 'components/layout/ExternalLink/ExternalLink';
import classNames from 'lib/react/classNames';

const LINKS = [
  { href: '/submit-a-combo', label: 'Submit Combo' },
  { href: '/my-submissions', label: 'My Submissions' },
  { href: '/my-update-submissions', label: 'My Update Submissions' },
  { href: '/salt/', label: 'Salt Voting' },
];

const UserDropdown: React.FC = () => {
  const [username, setUsername] = useState('');
  const [csbIsStaff, setCsbIsStaff] = useState(false);
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const csbJwt = CookieService.get('csbJwt');
    if (!csbJwt) {
      return;
    }
    const csbUsername = CookieService.get('csbUsername');
    if (csbUsername) {
      setUsername(csbUsername);
    }
    const isStaff = CookieService.get('csbIsStaff') === 'true';
    if (isStaff) {
      setCsbIsStaff(true);
    }
  }, []);

  const close = () => setOpen(false);

  const signOut = () => {
    CookieService.logout();
    setUsername('');
    setCsbIsStaff(false);
    close();
  };

  return (
    <Reveal inline>
      {username && (
        // Takes the focus in Safari, which doesn't give it to the links and buttons clicked.
        <div
          tabIndex={-1}
          className={classNames(styles.dropdown, open && styles.open)}
          onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && close()}
          onKeyDown={(event) => {
            if (open && event.key === 'Escape') {
              close();
              buttonRef.current?.focus();
            }
          }}
        >
          <button
            id="user-dropdown"
            ref={buttonRef}
            type="button"
            className={styles.userDropdownButton}
            aria-label={`Account of ${username}`}
            aria-expanded={open}
            aria-controls="user-menu"
            onClick={() => setOpen(!open)}
          >
            <span className={styles.discordIcon} aria-hidden="true" />
            <span className="ml-2 hidden md:flex">{username}</span>
          </button>
          <div id="user-menu" className={styles.dropdownContent}>
            {LINKS.map(({ href, label }) => (
              <Link key={href} href={href} className={styles.dropdownItem} onClick={close}>
                {label}
              </Link>
            ))}
            {csbIsStaff && (
              <ExternalLink
                href={`${process.env.NEXT_PUBLIC_EDITOR_BACKEND_URL}/admin/`}
                className={styles.dropdownItem}
                onClick={close}
              >
                Admin Page
              </ExternalLink>
            )}
            <button type="button" className={styles.dropdownItem} onClick={signOut}>
              Sign out
            </button>
          </div>
        </div>
      )}
    </Reveal>
  );
};

export default UserDropdown;
