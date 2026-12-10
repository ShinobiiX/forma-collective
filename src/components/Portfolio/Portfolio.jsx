import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight } from 'lucide-react';
import { PORTFOLIO_PROJECTS } from '../../data/studioData';
import { useContactModal } from '../../context/ContactModalContext';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import ProjectModal from './ProjectModal';
import styles from './Portfolio.module.css';

gsap.registerPlugin(ScrollTrigger);

const STACK_PROJECTS = PORTFOLIO_PROJECTS.slice(0, 4);
const COMMON_GROUND = PORTFOLIO_PROJECTS[4];
const OBJECT_01 = PORTFOLIO_PROJECTS[5];

export default function Portfolio() {
  const sectionRef = useRef(null);
  const stackTriggerRef = useRef(null);
  const cardRefs = useRef([]);
  const panoramicImgRef = useRef(null);
  const cursorRef = useRef(null);

  const [activeStackIndex, setActiveStackIndex] = useState(0);
  const [selectedProject, setSelectedProject] = useState(null);
  const { openContactModal } = useContactModal();
  const prefersReduced = useReducedMotion();

  // Stacked Exhibition Boards ScrollTrigger (Desktop >= 1024px) & Mobile Reveal
  useEffect(() => {
    const section = sectionRef.current;
    if (!section || prefersReduced) return undefined;

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      // Desktop: Pinned stacked presentation board sequence
      mm.add('(min-width: 1024px)', () => {
        const cards = cardRefs.current.filter(Boolean);
        if (cards.length < 2) return;

        // Initial positions: Card 0 settled, Cards 1..3 waiting below
        cards.forEach((card, i) => {
          if (i === 0) {
            gsap.set(card, {
              yPercent: 0,
              y: 0,
              scale: 1,
              rotation: STACK_PROJECTS[i].rotation,
              opacity: 1,
              zIndex: i + 1,
            });
          } else {
            gsap.set(card, {
              yPercent: 112,
              y: 0,
              scale: 1,
              rotation: STACK_PROJECTS[i].rotation,
              opacity: 1,
              zIndex: i + 1,
            });
          }
        });

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: stackTriggerRef.current,
            start: 'top 10%',
            end: () => `+=${cards.length * 460}`,
            pin: true,
            scrub: 0.65,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              const p = self.progress;
              const idx = Math.min(
                STACK_PROJECTS.length - 1,
                Math.floor(p * STACK_PROJECTS.length * 0.999)
              );
              setActiveStackIndex(idx);
            },
          },
        });

        cards.forEach((_, idx) => {
          if (idx === 0) return;
          const stepStart = (idx - 1) * 1;
          // Bring new card up cleanly
          tl.to(
            cards[idx],
            {
              yPercent: 0,
              y: idx * 10,
              duration: 1,
              ease: 'power2.out',
            },
            stepStart
          );

          // Recede all earlier cards slightly behind it
          for (let prev = 0; prev < idx; prev += 1) {
            const depth = idx - prev;
            tl.to(
              cards[prev],
              {
                scale: 1 - depth * 0.045,
                y: -depth * 14,
                opacity: Math.max(0.55, 1 - depth * 0.16),
                duration: 1,
                ease: 'power2.out',
              },
              stepStart
            );
          }
        });
      });

      // Mobile / Tablet: Clean asymmetric reveal without pinning
      mm.add('(max-width: 1023px)', () => {
        cardRefs.current.filter(Boolean).forEach((card) => {
          gsap.fromTo(
            card,
            { y: 28, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.7,
              ease: 'power3.out',
              scrollTrigger: {
                trigger: card,
                start: 'top 86%',
                once: true,
              },
            }
          );
        });
      });

      // Panoramic image internal parallax (Project 05)
      if (panoramicImgRef.current) {
        gsap.fromTo(
          panoramicImgRef.current,
          { yPercent: -6 },
          {
            yPercent: 6,
            ease: 'none',
            scrollTrigger: {
              trigger: panoramicImgRef.current,
              start: 'top bottom',
              end: 'bottom top',
              scrub: true,
            },
          }
        );
      }
    }, sectionRef);

    return () => ctx.revert();
  }, [prefersReduced]);

  // Desktop cursor-responsive floating badge
  useEffect(() => {
    const section = sectionRef.current;
    const badge = cursorRef.current;
    if (!section || !badge || prefersReduced) return undefined;
    const isFine = window.matchMedia('(pointer: fine)').matches;
    if (!isFine) return undefined;

    const xTo = gsap.quickTo(badge, 'x', { duration: 0.28, ease: 'power3.out' });
    const yTo = gsap.quickTo(badge, 'y', { duration: 0.28, ease: 'power3.out' });

    const onMove = (e) => {
      xTo(e.clientX);
      yTo(e.clientY);
    };

    const onEnterProject = () => {
      gsap.to(badge, { opacity: 1, scale: 1, duration: 0.2, ease: 'power2.out' });
    };

    const onLeaveProject = () => {
      gsap.to(badge, { opacity: 0, scale: 0.85, duration: 0.2, ease: 'power2.out' });
    };

    const targets = section.querySelectorAll('[data-project-interactive]');
    section.addEventListener('mousemove', onMove);
    targets.forEach((t) => {
      t.addEventListener('mouseenter', onEnterProject);
      t.addEventListener('mouseleave', onLeaveProject);
    });

    return () => {
      section.removeEventListener('mousemove', onMove);
      targets.forEach((t) => {
        t.removeEventListener('mouseenter', onEnterProject);
        t.removeEventListener('mouseleave', onLeaveProject);
      });
    };
  }, [prefersReduced]);

  const activeStackProject = STACK_PROJECTS[activeStackIndex] || STACK_PROJECTS[0];

  return (
    <section
      id="work"
      ref={sectionRef}
      aria-labelledby="work-heading"
      className={styles.portfolioSection}
    >
      {/* Desktop Cursor Badge */}
      <div ref={cursorRef} className={styles.cursorBadge} aria-hidden="true">
        <span>Inspect Plate</span>
        <ArrowUpRight size={13} strokeWidth={1.8} />
      </div>

      <div className="container-editorial">
        {/* Section Editorial Header */}
        <div className={styles.headerGrid}>
          <div className={styles.headerLeft}>
            <span className={styles.kicker}>01 — SELECTED WORK</span>
            <h2 id="work-heading" className={styles.heading}>
              Identities in other forms.
            </h2>
          </div>
          <div className={styles.headerRight}>
            <p className={styles.headerLead}>
              An exploration of visual language, material, identity and expression.
            </p>
            <span className={styles.conceptNote}>
              Conceptual Exhibition Index — 01 to 06
            </span>
          </div>
        </div>

        {/* Movement 1: Stacked Exhibition Print Boards (01–04) */}
        <div ref={stackTriggerRef} className={styles.stackStageWrap}>
          <div className={styles.stackGrid}>
            {/* Left Pinned Folio Index (Desktop) */}
            <div className={styles.stackFolio}>
              <div className={styles.folioTop}>
                <span className="text-mono-label" style={{ color: 'var(--text-secondary)' }}>
                  FOLIO STACK
                </span>
                <span className={styles.folioTotal}>
                  {activeStackProject.num} / 04
                </span>
              </div>

              <span className={`${styles.folioCounter} tabular-nums`}>
                {activeStackProject.num}
              </span>

              <div>
                <span className={styles.folioCategory}>
                  {activeStackProject.category}
                </span>
                <h3 className={styles.folioTitle}>{activeStackProject.title}</h3>
              </div>

              <p className={styles.folioDesc}>{activeStackProject.description}</p>

              <div className={styles.folioDeliverables}>
                {activeStackProject.deliverables.map((tag) => (
                  <span key={tag} className={styles.deliverableTag}>
                    {tag}
                  </span>
                ))}
              </div>

              <div className={styles.folioIndexPills}>
                {STACK_PROJECTS.map((proj, idx) => (
                  <button
                    key={proj.id}
                    type="button"
                    onClick={() => setSelectedProject(proj)}
                    className={`${styles.folioPill} ${
                      idx === activeStackIndex ? styles.folioPillActive : ''
                    }`}
                    aria-label={`Inspect ${proj.title} monograph`}
                  >
                    {proj.num}
                  </button>
                ))}
              </div>
            </div>

            {/* Right Stacked Cards Deck */}
            <div className={styles.stackDeck}>
              {STACK_PROJECTS.map((project, idx) => (
                <article
                  key={project.id}
                  ref={(el) => {
                    cardRefs.current[idx] = el;
                  }}
                  className={styles.stackCard}
                  data-project-interactive
                  onClick={() => setSelectedProject(project)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedProject(project);
                    }
                  }}
                  tabIndex={0}
                  role="button"
                  aria-label={`Open monograph for ${project.num} ${project.title}`}
                >
                  <div className={styles.stackCardBar}>
                    <div className={styles.stackCardLeft}>
                      <span className={`${styles.stackNum} tabular-nums`}>
                        {project.num}
                      </span>
                      <h3 className={styles.stackTitle}>{project.title}</h3>
                    </div>
                    <span className={styles.stackCat}>{project.category}</span>
                  </div>

                  <div className={styles.stackMediaWrap}>
                    <img
                      src={project.image}
                      alt={project.alt}
                      className={styles.stackImg}
                      loading={idx === 0 ? 'eager' : 'lazy'}
                    />
                  </div>

                  <div className={styles.stackCardFoot}>
                    <p className={styles.stackFootDesc}>{project.description}</p>
                    <span className={styles.inspectLink}>
                      <span>Monograph</span>
                      <ArrowUpRight size={13} strokeWidth={1.7} aria-hidden="true" />
                    </span>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>

        {/* Movement 2: Asymmetric Feature Spreads (05 & 06) */}
        <div className={styles.spreadZone}>
          {/* Project 05 — COMMON GROUND (Panoramic 11-Col Parallax Spread) */}
          <div className={styles.panoramicGrid}>
            <article
              className={styles.panoramicArticle}
              data-project-interactive
              onClick={() => setSelectedProject(COMMON_GROUND)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSelectedProject(COMMON_GROUND);
                }
              }}
              tabIndex={0}
              role="button"
              aria-label={`Open monograph for ${COMMON_GROUND.num} ${COMMON_GROUND.title}`}
            >
              <div className={styles.panoramicMedia}>
                <img
                  ref={panoramicImgRef}
                  src={COMMON_GROUND.image}
                  alt={COMMON_GROUND.alt}
                  className={styles.parallaxImg}
                  loading="lazy"
                />
              </div>

              <div className={styles.panoramicMeta}>
                <div className={styles.panTitleGroup}>
                  <span className={`${styles.projectNumLg} tabular-nums`}>
                    {COMMON_GROUND.num}
                  </span>
                  <h3 className={styles.projectTitleMd}>{COMMON_GROUND.title}</h3>
                </div>
                <div className={styles.panDescCol}>
                  <p className={styles.projectDesc}>{COMMON_GROUND.description}</p>
                </div>
                <div className={styles.panCatCol}>
                  <span className="text-mono-label" style={{ color: 'var(--text-secondary)' }}>
                    {COMMON_GROUND.category}
                  </span>
                </div>
              </div>
            </article>
          </div>

          {/* Project 06 — OBJECT / 01 (Offset Right + Pale Sand Monograph Note) */}
          <div className={styles.offsetRow}>
            <aside className={styles.offsetNoteCard}>
              <span className="text-mono-label" style={{ color: 'var(--text-accent)' }}>
                ARCHIVE EDITION — 06
              </span>
              <p className={styles.projectDesc} style={{ color: 'var(--text-primary)' }}>
                Each conceptual study investigates how material restraint, paper weight, and
                quiet typographic tension give an abstract brand a memorable physical presence.
              </p>
              <div className={styles.swatchRow} aria-hidden="true">
                <span className={styles.swatch} style={{ backgroundColor: '#F1EEE6' }} />
                <span className={styles.swatch} style={{ backgroundColor: '#D9D0C1' }} />
                <span className={styles.swatch} style={{ backgroundColor: '#A83E32' }} />
                <span className={styles.swatch} style={{ backgroundColor: '#171717' }} />
              </div>
              <button
                type="button"
                onClick={() => openContactModal({ projectType: 'Brand Identity' })}
                className="btn-editorial-outline"
                style={{ alignSelf: 'flex-start', marginTop: '0.25rem' }}
              >
                <span>Commission a study</span>
                <ArrowUpRight size={15} strokeWidth={1.7} aria-hidden="true" />
              </button>
            </aside>

            <article
              className={styles.offsetArticle}
              data-project-interactive
              onClick={() => setSelectedProject(OBJECT_01)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSelectedProject(OBJECT_01);
                }
              }}
              tabIndex={0}
              role="button"
              aria-label={`Open monograph for ${OBJECT_01.num} ${OBJECT_01.title}`}
            >
              <div className={styles.offsetFrameWrap}>
                <span className={`vertical-text text-mono-label ${styles.offsetVerticalLabel}`}>
                  {OBJECT_01.verticalLabel}
                </span>
                <div className={styles.offsetMedia}>
                  <img
                    src={OBJECT_01.image}
                    alt={OBJECT_01.alt}
                    loading="lazy"
                  />
                </div>
              </div>

              <div className={styles.offsetMetaBar}>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: '1rem' }}>
                  <span className={`${styles.projectNumLg} tabular-nums`}>
                    {OBJECT_01.num}
                  </span>
                  <h3 className={styles.projectTitleMd}>{OBJECT_01.title}</h3>
                </div>
                <span className="text-mono-label" style={{ color: 'var(--text-secondary)' }}>
                  {OBJECT_01.category}
                </span>
              </div>

              <p className={styles.projectDesc} style={{ paddingTop: '0.75rem', maxWidth: '30rem' }}>
                {OBJECT_01.description}
              </p>
            </article>
          </div>
        </div>
      </div>

      {/* Monograph Inspection Modal */}
      <ProjectModal
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
      />
    </section>
  );
}
