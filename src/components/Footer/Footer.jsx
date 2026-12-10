import { ArrowUp } from 'lucide-react';
import { STUDIO_INFO } from '../../data/studioData';
import { useLenis } from '../../context/LenisContext';
import { useContactModal } from '../../context/ContactModalContext';
import styles from './Footer.module.css';

export default function Footer() {
  const { scrollTo } = useLenis();
  const { openContactModal } = useContactModal();

  const handleAnchor = (e, id) => {
    e.preventDefault();
    scrollTo(`#${id}`);
  };

  return (
    <footer className={styles.footer}>
      <div className={`container-editorial ${styles.inner}`}>
        <div className={styles.topGrid}>
          <div className={styles.brandCol}>
            <span className={styles.brandName}>{STUDIO_INFO.name}</span>
            <p className={styles.brandDesc}>
              {STUDIO_INFO.tagline} Independent brand identity and creative
              direction studio.
            </p>
          </div>

          <div className={styles.linksCol}>
            <span className={styles.colLabel}>SECTIONS</span>
            <ul className={styles.linkList}>
              <li>
                <a
                  href="#work"
                  onClick={(e) => handleAnchor(e, 'work')}
                  className={styles.footerLink}
                >
                  Work
                </a>
              </li>
              <li>
                <a
                  href="#services"
                  onClick={(e) => handleAnchor(e, 'services')}
                  className={styles.footerLink}
                >
                  Services
                </a>
              </li>
              <li>
                <a
                  href="#studio"
                  onClick={(e) => handleAnchor(e, 'studio')}
                  className={styles.footerLink}
                >
                  Studio
                </a>
              </li>
              <li>
                <a
                  href="#contact"
                  onClick={(e) => handleAnchor(e, 'contact')}
                  className={styles.footerLink}
                >
                  Contact
                </a>
              </li>
            </ul>
          </div>

          <div className={styles.linksCol}>
            <span className={styles.colLabel}>ENQUIRIES</span>
            <ul className={styles.linkList}>
              <li>
                <button
                  type="button"
                  onClick={() => openContactModal()}
                  className={styles.footerLink}
                >
                  Start a project
                </button>
              </li>
              <li>
                <a
                  href={`mailto:${STUDIO_INFO.email}`}
                  className={styles.footerLink}
                >
                  Email studio
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className={styles.bottomRow}>
          <span className={styles.copyright}>
            © 2026 FORMA® COLLECTIVE — PRINTED DIGITALLY
          </span>

          <button
            type="button"
            onClick={() => scrollTo('#top')}
            className="btn-editorial-outline"
          >
            <ArrowUp
              size={15}
              strokeWidth={1.7}
              className={styles.topBtnIcon}
              aria-hidden="true"
            />
            <span>Back to top</span>
          </button>
        </div>
      </div>
    </footer>
  );
}
