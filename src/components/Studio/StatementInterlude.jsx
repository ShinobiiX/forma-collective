import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import styles from './StatementInterlude.module.css';

gsap.registerPlugin(ScrollTrigger);

export default function StatementInterlude() {
  const sectionRef = useRef(null);
  const line1Ref = useRef(null);
  const line2Ref = useRef(null);
  const line3Ref = useRef(null);
  const imgRef = useRef(null);
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || prefersReduced) return undefined;

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add('(min-width: 1024px)', () => {
        gsap.fromTo(
          line1Ref.current,
          { xPercent: -3 },
          {
            xPercent: 2,
            ease: 'none',
            scrollTrigger: {
              trigger: section,
              start: 'top bottom',
              end: 'bottom top',
              scrub: true,
            },
          }
        );

        gsap.fromTo(
          line2Ref.current,
          { xPercent: 4 },
          {
            xPercent: -2,
            ease: 'none',
            scrollTrigger: {
              trigger: section,
              start: 'top bottom',
              end: 'bottom top',
              scrub: true,
            },
          }
        );

        gsap.fromTo(
          line3Ref.current,
          { xPercent: -2 },
          {
            xPercent: 3,
            ease: 'none',
            scrollTrigger: {
              trigger: section,
              start: 'top bottom',
              end: 'bottom top',
              scrub: true,
            },
          }
        );
      });

      gsap.fromTo(
        imgRef.current,
        { scale: 1.12 },
        {
          scale: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: 'top bottom',
            end: 'bottom top',
            scrub: true,
          },
        }
      );
    }, sectionRef);

    return () => ctx.revert();
  }, [prefersReduced]);

  return (
    <section
      ref={sectionRef}
      aria-labelledby="statement-heading"
      className={styles.interlude}
    >
      <div className={`container-editorial ${styles.grid}`}>
        <div className={styles.textCol}>
          <span className={styles.kicker}>INTERLUDE — MANIFESTO 01</span>
          <h2 id="statement-heading" className={styles.headline}>
            <span ref={line1Ref} className={styles.line}>
              FORM FOLLOWS FEELING.
            </span>
            <span ref={line2Ref} className={styles.italicLine}>
              IDENTITY FOLLOWS
            </span>
            <span ref={line3Ref} className={styles.line}>
              INTENTION.
            </span>
          </h2>
        </div>

        <div className={styles.mediaCol}>
          <div className={styles.frame}>
            <img
              ref={imgRef}
              src="/images/statement-pigment-stone.jpg"
              alt="Macro detail of raw travertine stone edge and oxide red mineral pigment"
              className={styles.image}
              loading="lazy"
            />
          </div>
          <span className={styles.caption}>FIG. 02 — PIGMENT &amp; STONE</span>
        </div>
      </div>
    </section>
  );
}
