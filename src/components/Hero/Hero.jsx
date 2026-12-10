import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import { STUDIO_INFO } from '../../data/studioData';
import { useContactModal } from '../../context/ContactModalContext';
import { useLenis } from '../../context/LenisContext';
import { useMagnetic } from '../../hooks/useMagnetic';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import styles from './Hero.module.css';

gsap.registerPlugin(ScrollTrigger);

export default function Hero() {
  const sectionRef = useRef(null);
  const headlineRef = useRef(null);
  const mediaWrapRef = useRef(null);
  const imageFrameRef = useRef(null);
  const imageRef = useRef(null);
  const ctaRef = useMagnetic(0.22);
  const { openContactModal } = useContactModal();
  const { scrollTo } = useLenis();
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || prefersReduced) return undefined;

    const ctx = gsap.context(() => {
      // Staggered editorial opening sequence
      const tl = gsap.timeline({ defaults: { ease: 'power4.out' } });

      tl.fromTo(
        '[data-hero-mast]',
        { y: 18, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.75, stagger: 0.08 }
      )
        .fromTo(
          '[data-hero-line]',
          { yPercent: 108 },
          { yPercent: 0, duration: 0.95, stagger: 0.1 },
          '-=0.45'
        )
        .fromTo(
          imageFrameRef.current,
          { clipPath: 'inset(100% 0% 0% 0%)' },
          { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.05, ease: 'power3.inOut' },
          '-=0.8'
        )
        .fromTo(
          imageRef.current,
          { scale: 1.12 },
          { scale: 1, duration: 1.2, ease: 'power3.out' },
          '<'
        )
        .fromTo(
          '[data-hero-meta]',
          { y: 14, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.65, stagger: 0.08 },
          '-=0.55'
        );

      // Scroll-driven differential parallax on desktop
      const mm = gsap.matchMedia();
      mm.add('(min-width: 1024px)', () => {
        gsap.to(mediaWrapRef.current, {
          yPercent: -8,
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        });

        gsap.to(headlineRef.current, {
          yPercent: 5,
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        });
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [prefersReduced]);

  // Subtle cursor-responsive depth on hero plate on desktop
  useEffect(() => {
    const frame = imageFrameRef.current;
    if (!frame || prefersReduced) return undefined;
    const isFine = window.matchMedia('(pointer: fine)').matches;
    if (!isFine) return undefined;

    const onMove = (e) => {
      const rect = frame.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      gsap.to(imageRef.current, {
        x: x * -10,
        y: y * -10,
        duration: 0.6,
        ease: 'power2.out',
      });
    };

    const onLeave = () => {
      gsap.to(imageRef.current, {
        x: 0,
        y: 0,
        duration: 0.7,
        ease: 'power3.out',
      });
    };

    frame.addEventListener('mousemove', onMove);
    frame.addEventListener('mouseleave', onLeave);
    return () => {
      frame.removeEventListener('mousemove', onMove);
      frame.removeEventListener('mouseleave', onLeave);
    };
  }, [prefersReduced]);

  return (
    <section
      ref={sectionRef}
      aria-labelledby="hero-headline"
      className={styles.heroSection}
    >
      <div className="container-editorial">
        {/* Top Publication Masthead Row */}
        <div className={styles.masthead}>
          <div className={styles.mastIntro} data-hero-mast>
            <span className={styles.mastKicker}>
              FORMA® COLLECTIVE — JOURNAL &amp; STUDIO
            </span>
            <p className={styles.mastLead}>{STUDIO_INFO.intro}</p>
          </div>

          <div className={styles.mastDisciplines} data-hero-mast>
            <span className={styles.mastLabel}>DISCIPLINES</span>
            <span className={styles.mastDiscText}>{STUDIO_INFO.disciplines}</span>
          </div>

          <div className={styles.mastIssue} data-hero-mast>
            <span className={`${styles.issueNum} tabular-nums`}>
              {STUDIO_INFO.issueNumber}
            </span>
            <span className={styles.mastLabel}>{STUDIO_INFO.issue}</span>
          </div>
        </div>

        {/* Asymmetric Cover Composition */}
        <div className={styles.coverGrid}>
          {/* Left Zone: Enormous Asymmetric Headline + Inquiry CTA */}
          <div className={styles.coverLeft}>
            <h1 id="hero-headline" ref={headlineRef} className={styles.headline}>
              <span className="line-mask">
                <span className="line-mask-inner" data-hero-line>
                  THE ART
                </span>
              </span>
              <span className="line-mask">
                <span
                  className={`line-mask-inner ${styles.headlineIndent}`}
                  data-hero-line
                >
                  OF GIVING
                </span>
              </span>
              <span className="line-mask">
                <span className="line-mask-inner" data-hero-line>
                  FORM.
                </span>
              </span>
            </h1>

            <div className={styles.actionRow}>
              <div className={styles.ctaCol} data-hero-meta>
                <button
                  ref={ctaRef}
                  type="button"
                  onClick={() => openContactModal()}
                  className="btn-editorial"
                >
                  <span>Inquire for a project</span>
                  <ArrowUpRight
                    size={16}
                    strokeWidth={1.75}
                    className="btn-icon"
                    aria-hidden="true"
                  />
                </button>
              </div>

              <div className={styles.scrollCueCol} data-hero-meta>
                <a
                  href="#work"
                  onClick={(e) => {
                    e.preventDefault();
                    scrollTo('#work');
                  }}
                  className={styles.scrollCue}
                >
                  <span>Next: Selected Work</span>
                  <span className={styles.scrollArrow} aria-hidden="true">
                    <ArrowDown size={15} strokeWidth={1.6} />
                  </span>
                </a>
              </div>
            </div>
          </div>

          {/* Right Zone: Sculptural Installation Plate + Vertical Caption */}
          <div ref={mediaWrapRef} className={styles.coverRight}>
            <figure className={styles.figure}>
              <div ref={imageFrameRef} className={styles.imageFrame}>
                <img
                  ref={imageRef}
                  src="/images/hero-installation.jpg"
                  alt="Sculptural travertine and terracotta installation on a warm limestone plinth"
                  className={styles.heroImage}
                  loading="eager"
                  fetchPriority="high"
                />
              </div>
              <figcaption className={styles.figcaption} data-hero-meta>
                <span className={styles.figLeft}>PL. 01 — MATERIAL STUDY</span>
                <span className={styles.figRight}>WARM PAPER / OXIDE</span>
              </figcaption>
            </figure>

            <span
              className={`vertical-text ${styles.verticalCaption}`}
              data-hero-meta
            >
              INSTALLATION ARCHIVE NO. 001
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
