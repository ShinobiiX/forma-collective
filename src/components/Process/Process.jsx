import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { PROCESS_STAGES } from '../../data/studioData';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import styles from './Process.module.css';

gsap.registerPlugin(ScrollTrigger);

export default function Process() {
  const sectionRef = useRef(null);
  const viewportRef = useRef(null);
  const trackRef = useRef(null);
  const progressRef = useRef(null);
  const [activeStage, setActiveStage] = useState(0);
  const [progressRatio, setProgressRatio] = useState(0.25);
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    const section = sectionRef.current;
    const viewport = viewportRef.current;
    const track = trackRef.current;
    if (!section || !viewport || !track || prefersReduced) return undefined;

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      // Desktop: Horizontal stage track driven cleanly by vertical scroll
      mm.add('(min-width: 1024px)', () => {
        const getScrollDistance = () =>
          Math.max(0, track.scrollWidth - viewport.clientWidth);

        gsap.to(track, {
          x: () => -getScrollDistance(),
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: 'top top',
            end: () => `+=${Math.max(520, getScrollDistance() + 260)}`,
            pin: true,
            scrub: 0.65,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              const p = self.progress;
              setProgressRatio(Math.max(0.25, p));
              const idx = Math.min(
                PROCESS_STAGES.length - 1,
                Math.floor(p * PROCESS_STAGES.length * 0.999)
              );
              setActiveStage(idx);
            },
          },
        });
      });

      // Mobile / Tablet: Staggered vertical timeline reveal
      mm.add('(max-width: 1023px)', () => {
        const cards = track.querySelectorAll('[data-process-card]');
        cards.forEach((card, idx) => {
          gsap.fromTo(
            card,
            { y: 24, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.65,
              ease: 'power3.out',
              scrollTrigger: {
                trigger: card,
                start: 'top 84%',
                once: true,
                onEnter: () => {
                  setActiveStage(idx);
                  setProgressRatio((idx + 1) / PROCESS_STAGES.length);
                },
              },
            }
          );
        });
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [prefersReduced]);

  return (
    <section
      id="process"
      ref={sectionRef}
      aria-labelledby="process-heading"
      className={styles.processSection}
    >
      <div className="container-editorial">
        <div className={styles.headerRow}>
          <div>
            <span className={styles.kicker}>04 — CREATIVE PROCESS</span>
            <h2 id="process-heading" className={styles.heading}>
              From thought to form.
            </h2>
          </div>

          <span className={styles.stageCounter}>
            STAGE {PROCESS_STAGES[activeStage]?.num || '01'} / 04 —{' '}
            {PROCESS_STAGES[activeStage]?.title}
          </span>
        </div>

        {/* Scroll-linked timeline progress bar */}
        <div className={styles.progressTrack} aria-hidden="true">
          <div
            ref={progressRef}
            className={styles.progressFill}
            style={{ transform: `scaleX(${Math.max(0.25, Math.min(1, progressRatio))})` }}
          />
        </div>

        <div ref={viewportRef} className={styles.trackViewport}>
          <div ref={trackRef} className={styles.track}>
            {PROCESS_STAGES.map((stage, idx) => {
              const isActive = idx === activeStage;
              return (
                <article
                  key={stage.num}
                  data-process-card
                  className={`${styles.stageCard} ${
                    isActive ? styles.stageCardActive : ''
                  }`}
                >
                  <div className={styles.stageTop}>
                    <span className={`${styles.stageNum} tabular-nums`}>
                      {stage.num}
                    </span>
                    <span className={styles.stageStepTag}>PHASE {stage.num}</span>
                  </div>

                  <h3 className={styles.stageTitle}>{stage.title}</h3>
                  <p className={styles.stageDesc}>{stage.description}</p>
                  <p className={styles.stageDetail}>{stage.detail}</p>

                  <div className={styles.stageArtifact}>
                    <span>OUTPUT</span>
                    <span>{stage.artifact}</span>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        <div className={styles.stageDots} aria-label="Process stages indicator">
          {PROCESS_STAGES.map((stage, idx) => (
            <button
              key={stage.num}
              type="button"
              onClick={() => setActiveStage(idx)}
              className={`${styles.stageDot} ${
                idx === activeStage ? styles.stageDotActive : ''
              }`}
            >
              {stage.num} · {stage.title}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
