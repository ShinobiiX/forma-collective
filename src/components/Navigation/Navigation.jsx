import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { NAV_SECTIONS, STUDIO_INFO } from '../../data/studioData';
import { useLenis } from '../../context/LenisContext';
import { useContactModal } from '../../context/ContactModalContext';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import styles from './Navigation.module.css';

export default function Navigation() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { scrollTo, pause, resume, scrollProgress, activeSection } = useLenis();
  const { openContactModal, isOpen: contactOpen } = useContactModal();
  const prefersReduced = useReducedMotion();

  const overlayRef = useRef(null);
  const desktopBtnRef = useRef(null);
  const mobileBtnRef = useRef(null);
  const closeBtnRef = useRef(null);
  const lastTriggerRef = useRef(null);

  const activeEntry = NAV_SECTIONS.find((s) => s.id === activeSection);
  const mobileStatusLabel = activeEntry
    ? `${activeEntry.num} / ${activeEntry.label}`
    : `Studio ${STUDIO_INFO.issueNumber}`;

  const openMenu = (triggerEl) => {
    lastTriggerRef.current = triggerEl || document.activeElement;
    setMenuOpen(true);
  };

  const closeMenu = () => {
    setMenuOpen(false);
    setTimeout(() => {
      if (lastTriggerRef.current && typeof lastTriggerRef.current.focus === 'function') {
        lastTriggerRef.current.focus();
      }
    }, 60);
  };

  // Manage scroll lock, Escape key, and focus when overlay opens
  useEffect(() => {
    if (!menuOpen) {
      if (!contactOpen) {
        document.body.classList.remove('modal-open');
        resume();
      }
      return undefined;
    }

    document.body.classList.add('modal-open');
    pause();

    const focusTimer = setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 40);

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeMenu();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen, contactOpen, pause, resume]);

  // GSAP entrance for full-screen editorial overlay
  useEffect(() => {
    if (!menuOpen || !overlayRef.current) return undefined;
    if (prefersReduced) return undefined;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        overlayRef.current,
        { clipPath: 'inset(0 0 100% 0)', opacity: 0.9 },
        { clipPath: 'inset(0 0 0% 0)', opacity: 1, duration: 0.55, ease: 'power4.inOut' }
      );
      gsap.fromTo(
        '[data-overlay-item]',
        { y: 28, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.55,
          stagger: 0.055,
          delay: 0.16,
          ease: 'power3.out',
        }
      );
    }, overlayRef);

    return () => ctx.revert();
  }, [menuOpen, prefersReduced]);

  const handleNavClick = (e, targetId) => {
    e.preventDefault();
    if (menuOpen) {
      setMenuOpen(false);
      document.body.classList.remove('modal-open');
      resume();
    }
    scrollTo(`#${targetId}`);
  };

  const handleOverlayContact = () => {
    setMenuOpen(false);
    document.body.classList.remove('modal-open');
    resume();
    setTimeout(() => openContactModal(), 50);
  };

  const railScale = Math.max(0.08, Math.min(1, scrollProgress || 0.08));

  return (
    <>
      {/* Desktop Fixed Left Vertical Navigation Rail */}
      <aside aria-label="Primary studio navigation rail" className={styles.rail}>
        <div className={styles.progressTrack} aria-hidden="true">
          <div
            className={styles.progressFill}
            style={{ transform: `scaleY(${railScale})` }}
          />
        </div>

        <div className={styles.brandWrap}>
          <a
            href="#top"
            onClick={(e) => handleNavClick(e, 'top')}
            className={`vertical-text ${styles.brandLink}`}
            aria-label="FORMA Collective — Back to top"
          >
            {STUDIO_INFO.shortName}
          </a>
          <span className={styles.issueDot} aria-hidden="true" />
        </div>

        <nav aria-label="Section index" className={styles.railNav}>
          {NAV_SECTIONS.map((sec) => {
            const isActive = activeSection === sec.id;
            return (
              <a
                key={sec.id}
                href={`#${sec.id}`}
                onClick={(e) => handleNavClick(e, sec.id)}
                className={`${styles.railItem} ${isActive ? styles.railItemActive : ''}`}
                aria-current={isActive ? 'location' : undefined}
                aria-label={`${sec.num} ${sec.label}`}
              >
                <span className="tabular-nums">{sec.num}</span>
                <span className={styles.railTooltip} aria-hidden="true">
                  {sec.num} / {sec.label}
                </span>
              </a>
            );
          })}
        </nav>

        <div className={styles.railBottom}>
          <span className={`vertical-text ${styles.railStudioTag}`}>
            Independent Creative Studio
          </span>
          <button
            ref={desktopBtnRef}
            type="button"
            onClick={() => openMenu(desktopBtnRef.current)}
            aria-label="Open full-screen editorial menu"
            aria-expanded={menuOpen}
            aria-controls="editorial-menu-overlay"
            className={styles.menuTrigger}
          >
            <Menu size={18} strokeWidth={1.6} aria-hidden="true" />
          </button>
        </div>
      </aside>

      {/* Mobile & Tablet Compact Top Bar */}
      <header className={styles.mobileHeader}>
        <div
          className={styles.mobileProgress}
          style={{ transform: `scaleX(${Math.max(0.04, Math.min(1, scrollProgress || 0.04))})` }}
          aria-hidden="true"
        />
        <div className={styles.mobileBrandGroup}>
          <a
            href="#top"
            onClick={(e) => handleNavClick(e, 'top')}
            className={styles.mobileBrand}
          >
            {STUDIO_INFO.shortName}
          </a>
          <span className={styles.mobileDivider} aria-hidden="true" />
          <span className={styles.mobileSectionTag}>{mobileStatusLabel}</span>
        </div>

        <div className={styles.mobileActions}>
          <button
            type="button"
            onClick={() => openContactModal()}
            className={styles.mobileEnquireBtn}
          >
            Enquire
          </button>
          <button
            ref={mobileBtnRef}
            type="button"
            onClick={() => openMenu(mobileBtnRef.current)}
            aria-label="Open full-screen editorial menu"
            aria-expanded={menuOpen}
            aria-controls="editorial-menu-overlay"
            className={styles.menuTrigger}
          >
            <Menu size={18} strokeWidth={1.6} aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Full-Screen Editorial Overlay Menu */}
      {menuOpen && (
        <div
          id="editorial-menu-overlay"
          ref={overlayRef}
          role="dialog"
          aria-modal="true"
          aria-label="Editorial Navigation"
          className={styles.overlay}
        >
          <div className={styles.overlayTop}>
            <div className={styles.overlayBrandWrap}>
              <span className={styles.overlayBrand}>{STUDIO_INFO.name}</span>
              <span className={styles.overlayIssue}>Issue 001 — Index</span>
            </div>
            <button
              ref={closeBtnRef}
              type="button"
              onClick={closeMenu}
              aria-label="Close navigation menu"
              className={styles.closeBtn}
            >
              <span>Close</span>
              <X size={16} strokeWidth={1.6} aria-hidden="true" />
            </button>
          </div>

          <div className={styles.overlayBody}>
            <nav aria-label="Full-screen index">
              <ul className={styles.overlayList}>
                {NAV_SECTIONS.map((sec) => (
                  <li key={sec.id} className={styles.overlayListItem} data-overlay-item>
                    <a
                      href={`#${sec.id}`}
                      onClick={(e) => handleNavClick(e, sec.id)}
                      className={styles.overlayLink}
                    >
                      <span className={styles.overlayLinkTitle}>{sec.fullTitle}</span>
                      <span className={styles.overlayLinkMeta}>
                        {sec.num} / {sec.label}
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </nav>

            <aside className={styles.overlayAside} data-overlay-item>
              <span className="text-mono-label" style={{ color: 'var(--color-oxide)' }}>
                WE GIVE BRANDS A FORM
              </span>
              <p className={styles.overlayIntro}>{STUDIO_INFO.intro}</p>
              <button
                type="button"
                onClick={handleOverlayContact}
                className={styles.overlayCta}
              >
                <span>Start a project inquiry</span>
                <ArrowUpRight size={17} strokeWidth={1.6} aria-hidden="true" />
              </button>
            </aside>
          </div>

          <div className={styles.overlayFooter}>
            <a href={`mailto:${STUDIO_INFO.email}`} className={styles.overlayEmail}>
              {STUDIO_INFO.email}
            </a>
            <span className={styles.overlayAvail}>{STUDIO_INFO.availability}</span>
          </div>
        </div>
      )}
    </>
  );
}
