import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight } from 'lucide-react';
import { SERVICES_LIST } from '../../data/studioData';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import styles from './Services.module.css';

gsap.registerPlugin(ScrollTrigger);

export default function Services() {
  const sectionRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [mobileExpanded, setMobileExpanded] = useState(0);
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || prefersReduced) return undefined;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        '[data-service-row]',
        { y: 20, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.65,
          stagger: 0.07,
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

  const activeService = SERVICES_LIST[activeIndex] || SERVICES_LIST[0];

  const handleRowClick = (idx) => {
    setActiveIndex(idx);
    setMobileExpanded((prev) => (prev === idx ? -1 : idx));
  };

  return (
    <section
      id="services"
      ref={sectionRef}
      aria-labelledby="services-heading"
      className={styles.servicesSection}
    >
      <div className="container-editorial">
        <div className={styles.headerGrid}>
          <div className={styles.headerLeft}>
            <span className={styles.kicker}>02 — CAPABILITIES INDEX</span>
            <h2 id="services-heading" className={styles.heading}>
              What we make possible.
            </h2>
          </div>
          <div className={styles.headerHintWrap}>
            <span className={styles.headerHint}>Hover or tap an index entry</span>
          </div>
        </div>

        <div className={styles.contentGrid}>
          {/* Left: Editorial Index */}
          <div className={styles.indexCol}>
            <ul className={styles.indexList}>
              {SERVICES_LIST.map((service, idx) => {
                const isActive = idx === activeIndex;
                const isMobileOpen = idx === mobileExpanded;

                return (
                  <li
                    key={service.id}
                    data-service-row
                    className={`${styles.serviceRow} ${
                      isActive ? styles.serviceRowActive : ''
                    }`}
                    onMouseEnter={() => setActiveIndex(idx)}
                  >
                    <button
                      type="button"
                      className={styles.rowBtn}
                      onClick={() => handleRowClick(idx)}
                      onFocus={() => setActiveIndex(idx)}
                      aria-expanded={isMobileOpen}
                    >
                      <div className={styles.rowLeft}>
                        <span className={`${styles.rowNum} tabular-nums`}>
                          {service.num}
                        </span>
                        <span className={styles.rowTitle}>{service.title}</span>
                      </div>
                      <ArrowUpRight
                        size={18}
                        strokeWidth={1.6}
                        className={styles.rowArrow}
                        aria-hidden="true"
                      />
                    </button>

                    {/* Desktop Active Details */}
                    <div className={styles.desktopDesc}>
                      <p className={styles.descText}>{service.description}</p>
                      <div className={styles.scopeRow}>
                        {service.scope.map((tag) => (
                          <span key={tag} className={styles.scopeTag}>
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Mobile Accordion Details + Plate */}
                    {isMobileOpen && (
                      <div className={styles.mobilePanel}>
                        <p className={styles.descText}>{service.description}</p>
                        <div className={styles.scopeRow}>
                          {service.scope.map((tag) => (
                            <span key={tag} className={styles.scopeTag}>
                              {tag}
                            </span>
                          ))}
                        </div>
                        <div className={styles.mobileThumb}>
                          <img
                            src={service.image}
                            alt={service.alt}
                            loading="lazy"
                          />
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Right: Desktop Sticky Visual Plate */}
          <div className={styles.previewCol}>
            <figure className={styles.previewFigure}>
              <div className={styles.previewFrame}>
                {SERVICES_LIST.map((service, idx) => (
                  <img
                    key={service.id}
                    src={service.image}
                    alt={service.alt}
                    className={`${styles.previewImg} ${
                      idx === activeIndex ? styles.previewImgActive : ''
                    }`}
                    loading={idx === 0 ? 'eager' : 'lazy'}
                  />
                ))}
              </div>
              <figcaption className={styles.previewCaption}>
                {activeService.caption}
              </figcaption>
            </figure>
          </div>
        </div>
      </div>
    </section>
  );
}
