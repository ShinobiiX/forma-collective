import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useReducedMotion } from '../hooks/useReducedMotion';

gsap.registerPlugin(ScrollTrigger);

const LenisContext = createContext({
  scrollTo: () => {},
  pause: () => {},
  resume: () => {},
  scrollProgress: 0,
  activeSection: 'top',
});

const TRACKED_SECTION_IDS = ['work', 'services', 'studio', 'process', 'contact'];

export function LenisProvider({ children }) {
  const lenisRef = useRef(null);
  const prefersReduced = useReducedMotion();
  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeSection, setActiveSection] = useState('top');

  useEffect(() => {
    const isTouch =
      typeof window !== 'undefined' &&
      ('ontouchstart' in window || navigator.maxTouchPoints > 0) &&
      window.innerWidth < 1024;

    if (prefersReduced || isTouch) {
      // Keep native scroll on touch mobile or reduced-motion
      const handleNativeScroll = () => {
        const docH = document.documentElement.scrollHeight - window.innerHeight;
        const ratio = docH > 0 ? Math.min(1, Math.max(0, window.scrollY / docH)) : 0;
        setScrollProgress(ratio);
      };
      window.addEventListener('scroll', handleNativeScroll, { passive: true });
      handleNativeScroll();
      return () => window.removeEventListener('scroll', handleNativeScroll);
    }

    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothWheel: true,
      wheelMultiplier: 0.95,
    });

    lenisRef.current = lenis;

    lenis.on('scroll', ({ progress }) => {
      ScrollTrigger.update();
      setScrollProgress(progress ?? 0);
    });

    const tick = (time) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [prefersReduced]);

  // Active section detection via IntersectionObserver + scroll position
  useEffect(() => {
    const updateActive = () => {
      const scrollY = window.scrollY;
      if (scrollY < 260) {
        setActiveSection('top');
        return;
      }

      const viewportAnchor = window.innerHeight * 0.38;
      let current = 'top';
      for (const id of TRACKED_SECTION_IDS) {
        const el = document.getElementById(id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= viewportAnchor) {
          current = id;
        }
      }
      setActiveSection(current);
    };

    window.addEventListener('scroll', updateActive, { passive: true });
    updateActive();
    return () => window.removeEventListener('scroll', updateActive);
  }, []);

  const scrollTo = useCallback(
    (target, options = {}) => {
      const mobileOffset = window.innerWidth < 1024 ? -64 : 0;
      const resolvedTarget =
        typeof target === 'string' && target.startsWith('#')
          ? target === '#top'
            ? 0
            : document.querySelector(target)
          : target;

      if (resolvedTarget === null || resolvedTarget === undefined) return;

      if (lenisRef.current && !prefersReduced) {
        lenisRef.current.scrollTo(resolvedTarget, {
          offset: options.offset ?? mobileOffset,
          duration: options.duration ?? 1.15,
        });
      } else if (typeof resolvedTarget === 'number') {
        window.scrollTo({ top: resolvedTarget, behavior: prefersReduced ? 'auto' : 'smooth' });
      } else if (resolvedTarget instanceof Element) {
        const top = resolvedTarget.getBoundingClientRect().top + window.scrollY + (options.offset ?? mobileOffset);
        window.scrollTo({ top, behavior: prefersReduced ? 'auto' : 'smooth' });
      }
    },
    [prefersReduced]
  );

  const pause = useCallback(() => {
    lenisRef.current?.stop();
  }, []);

  const resume = useCallback(() => {
    lenisRef.current?.start();
  }, []);

  return (
    <LenisContext.Provider
      value={{ scrollTo, pause, resume, scrollProgress, activeSection }}
    >
      {children}
    </LenisContext.Provider>
  );
}

export function useLenis() {
  return useContext(LenisContext);
}
