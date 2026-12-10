import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight } from 'lucide-react';
import { STUDIO_INFO } from '../../data/studioData';
import { useContactModal } from '../../context/ContactModalContext';
import { useMagnetic } from '../../hooks/useMagnetic';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import styles from './Contact.module.css';

gsap.registerPlugin(ScrollTrigger);

export default function ContactSection() {
  const sectionRef = useRef(null);
  const ctaRef = useMagnetic(0.22);
  const { openContactModal } = useContactModal();
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || prefersReduced) return undefined;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        '[data-contact-reveal]',
        { y: 24, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.75,
          stagger: 0.09,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: section,
            start: 'top 76%',
            once: true,
          },
        }
      );
    }, sectionRef);

    return () => ctx.revert();
  }, [prefersReduced]);

  return (
    <section
      id="contact"
      ref={sectionRef}
      aria-labelledby="contact-heading"
      className={styles.contactSection}
    >
      <div className={`container-editorial ${styles.contactGrid}`}>
        <div className={styles.leftCol}>
          <div className={styles.availability} data-contact-reveal>
            <span className={styles.pulseDot} aria-hidden="true" />
            <span className={styles.availLabel}>
              Available for select commissions — 2026
            </span>
          </div>

          <h2 id="contact-heading" className={styles.heading} data-contact-reveal>
            Let’s make something matter.
          </h2>

          <p className={styles.lead} data-contact-reveal>
            Have an idea that deserves a distinctive identity? We’d love to hear
            about it.
          </p>

          <div className={styles.actionsRow} data-contact-reveal>
            <button
              ref={ctaRef}
              type="button"
              onClick={() => openContactModal()}
              className="btn-editorial"
            >
              <span>Start a project inquiry</span>
              <ArrowUpRight
                size={16}
                strokeWidth={1.75}
                className="btn-icon"
                aria-hidden="true"
              />
            </button>

            <a href={`mailto:${STUDIO_INFO.email}`} className={styles.emailLink}>
              {STUDIO_INFO.email}
            </a>
          </div>
        </div>

        <div className={styles.rightCol} data-contact-reveal>
          <figure className={styles.figure}>
            <div className={styles.imageFrame}>
              <img
                src="/images/contact-vessel.jpg"
                alt="Sculpted dark bronze and oxide red ceramic vessel on pale sand limestone"
                loading="lazy"
              />
            </div>
            <figcaption className={styles.figcaption}>
              <span>PL. 08 — CLOSING ARTIFACT</span>
              <span style={{ color: 'var(--text-accent)' }}>ISSUE 001</span>
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}
