import { useEffect, useRef } from 'react';
import { ArrowUpRight, X } from 'lucide-react';
import { useLenis } from '../../context/LenisContext';
import { useContactModal } from '../../context/ContactModalContext';
import styles from './Portfolio.module.css';

export default function ProjectModal({ project, onClose }) {
  const closeBtnRef = useRef(null);
  const { pause, resume } = useLenis();
  const { openContactModal } = useContactModal();

  useEffect(() => {
    if (!project) return undefined;

    document.body.classList.add('modal-open');
    pause();

    const focusTimer = setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 30);

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKeyDown);
      document.body.classList.remove('modal-open');
      resume();
    };
  }, [project, onClose, pause, resume]);

  if (!project) return null;

  const handleCommission = () => {
    onClose();
    setTimeout(() => {
      openContactModal({ projectType: 'Brand Identity' });
    }, 40);
  };

  return (
    <div
      className={styles.monographBackdrop}
      role="dialog"
      aria-modal="true"
      aria-labelledby="monograph-project-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={styles.monographDialog} data-lenis-prevent>
        <div className={styles.monographHead}>
          <span className="text-mono-label" style={{ color: 'var(--text-accent)' }}>
            CONCEPTUAL MONOGRAPH — PLATE {project.num}
          </span>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            className={styles.monographClose}
            aria-label="Close project monograph"
          >
            <span>Close</span>
            <X size={14} strokeWidth={1.7} aria-hidden="true" />
          </button>
        </div>

        <div className={styles.monographBody}>
          <div className={styles.monographImgWrap}>
            <img src={project.image} alt={project.alt} />
          </div>

          <div className={styles.monographInfo}>
            <div>
              <span className={styles.folioCategory}>{project.category}</span>
              <h3 id="monograph-project-title" className={styles.monographTitle}>
                {project.title}
              </h3>
            </div>

            <p className={styles.monographConcept}>{project.conceptNotes}</p>

            <div>
              <span className="text-mono-label" style={{ color: 'var(--text-secondary)', display: 'block', marginBottom: '0.5rem' }}>
                DISCIPLINE SCOPE
              </span>
              <div className={styles.folioDeliverables}>
                {project.deliverables.map((item) => (
                  <span key={item} className={styles.deliverableTag}>
                    {item}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <span className="text-mono-label" style={{ color: 'var(--text-secondary)', display: 'block', marginBottom: '0.5rem' }}>
                MATERIAL PALETTE
              </span>
              <div className={styles.swatchRow}>
                {project.palette.map((hex) => (
                  <span
                    key={hex}
                    className={styles.swatch}
                    style={{ backgroundColor: hex }}
                    title={hex}
                    aria-label={`Colour swatch ${hex}`}
                  />
                ))}
              </div>
            </div>

            <p className={styles.monographDisclaimer}>
              Fictional conceptual identity study created by FORMA® Collective.
            </p>

            <div style={{ paddingTop: '0.5rem' }}>
              <button
                type="button"
                onClick={handleCommission}
                className="btn-editorial"
              >
                <span>Inquire about a similar identity</span>
                <ArrowUpRight size={16} strokeWidth={1.7} className="btn-icon" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
