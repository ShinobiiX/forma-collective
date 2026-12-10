import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import styles from './StudioPhilosophy.module.css';

gsap.registerPlugin(ScrollTrigger);

export default function StudioPhilosophy() {
  const sectionRef = useRef(null);
  const imgRef = useRef(null);
  const cardRef = useRef(null);
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || prefersReduced) return undefined;

    const ctx = gsap.context(() => {
      // Subtle image parallax inside frame
      gsap.fromTo(
        imgRef.current,
        { yPercent: -6 },
        {
          yPercent: 6,
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: 'top bottom',
            end: 'bottom top',
            scrub: true,
          },
        }
      );

      // Gentle background tone shift from warm paper to warm tint
      gsap.fromTo(
        section,
        { backgroundColor: '#F1EEE6' },
        {
          backgroundColor: '#E8E3D8',
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: 'top 65%',
            end: 'center center',
            scrub: true,
          },
        }
      );

      // Staggered card text reveal
      gsap.fromTo(
        '[data-studio-reveal]',
        { y: 22, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.75,
          stagger: 0.1,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: cardRef.current,
            start: 'top 80%',
            once: true,
          },
        }
      );
    }, sectionRef);

    return () => ctx.revert();
  }, [prefersReduced]);

  return (
    <section
      id="studio"
      ref={sectionRef}
      aria-labelledby="philosophy-heading"
      className={styles.studioSection}
    >
      <div className={`container-editorial ${styles.layout}`}>
        <div className={styles.mediaCol}>
          <div className={styles.imageFrame}>
            <img
              ref={imgRef}
              src="/images/studio-still-life.jpg"
              alt="Architectural still life of limestone blocks, terracotta vessel, and plaster form"
              className={styles.image}
              loading="lazy"
            />
          </div>
        </div>

        <div className={styles.verticalCol}>
          <span className={`vertical-text ${styles.verticalLabel}`}>
            03 — STUDIO PHILOSOPHY
          </span>
        </div>

        <div ref={cardRef} className={styles.cardCol}>
          <span className={styles.kicker} data-studio-reveal>
            ON MEANING &amp; PRESENCE
          </span>
          <h2 id="philosophy-heading" className={styles.heading} data-studio-reveal>
            Design should mean something.
          </h2>
          <p className={styles.bodyText} data-studio-reveal>
            We believe the strongest identities are not simply seen. They are felt,
            remembered and experienced. Every detail has a role. Every decision
            creates meaning.
          </p>
          <div className={styles.colophonRow} data-studio-reveal>
            <span className={styles.colophonNote}>PL. 07 — MATERIAL BALANCE</span>
            <span className={styles.colophonNote} style={{ color: 'var(--text-accent)' }}>
              LIMESTONE / TERRACOTTA
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
