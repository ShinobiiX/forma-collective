import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { AlertCircle, ArrowUpRight, Check, Loader2, X } from 'lucide-react';
import {
  BUDGET_RANGES,
  PROJECT_TYPES,
  TIMELINE_OPTIONS,
} from '../../data/studioData';
import { useContactModal } from '../../context/ContactModalContext';
import { useLenis } from '../../context/LenisContext';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import styles from './Contact.module.css';

const EMAIL_PATTERN =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/;

const INITIAL_FORM = {
  name: '',
  email: '',
  company: '',
  projectType: '',
  budget: '',
  timeline: '',
  message: '',
  website: '', // honeypot
};

// Submission state machine: IDLE | VALIDATING | SUBMITTING | SUCCESS | ERROR
export default function ContactModal() {
  const { isOpen, presetProjectType, closeContactModal } = useContactModal();
  const { pause, resume } = useLenis();
  const prefersReduced = useReducedMotion();

  const sheetRef = useRef(null);
  const closeBtnRef = useRef(null);
  const loadedAtRef = useRef(Date.now());

  const [form, setForm] = useState(INITIAL_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [status, setStatus] = useState('IDLE');
  const [serverMessage, setServerMessage] = useState('');

  // Reset timing & apply preset projectType whenever modal opens
  useEffect(() => {
    if (!isOpen) {
      document.body.classList.remove('modal-open');
      resume();
      return undefined;
    }

    loadedAtRef.current = Date.now();
    document.body.classList.add('modal-open');
    pause();

    if (presetProjectType) {
      setForm((prev) => ({
        ...prev,
        projectType: prev.projectType || presetProjectType,
      }));
    }

    const focusTimer = setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 50);

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeContactModal();
      }
      // Simple Tab focus trap inside modal sheet
      if (e.key === 'Tab' && sheetRef.current) {
        const focusables = sheetRef.current.querySelectorAll(
          'button:not([disabled]), input:not([tabindex="-1"]), select, textarea, a[href]'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKeyDown);
      document.body.classList.remove('modal-open');
      resume();
    };
  }, [isOpen, presetProjectType, closeContactModal, pause, resume]);

  // GSAP modal & staggered field reveal
  useEffect(() => {
    if (!isOpen || !sheetRef.current || prefersReduced) return undefined;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        sheetRef.current,
        { y: 28, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.42, ease: 'power3.out' }
      );
      gsap.fromTo(
        '[data-modal-field]',
        { y: 12, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.4,
          stagger: 0.04,
          delay: 0.1,
          ease: 'power2.out',
        }
      );
    }, sheetRef);

    return () => ctx.revert();
  }, [isOpen, prefersReduced]);

  if (!isOpen) return null;

  const validateClient = (data) => {
    const errors = {};
    const name = data.name.trim();
    const email = data.email.trim();
    const message = data.message.trim();

    if (!name || name.length < 2) {
      errors.name = 'Please enter your full name.';
    } else if (name.length > 120) {
      errors.name = 'Full name must be 120 characters or fewer.';
    }

    if (!email || !EMAIL_PATTERN.test(email) || email.length > 254) {
      errors.email = 'Please enter a valid email address.';
    }

    if (data.company.trim().length > 160) {
      errors.company = 'Company or brand name must be 160 characters or fewer.';
    }

    if (!data.projectType) {
      errors.projectType = 'Please select a project type.';
    }

    if (!message || message.length < 10) {
      errors.message = 'Please share a few details about your project (at least 10 characters).';
    } else if (message.length > 4000) {
      errors.message = 'Project message must be 4,000 characters or fewer.';
    }

    return errors;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
    if (status === 'ERROR') {
      setStatus('IDLE');
      setServerMessage('');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (status === 'SUBMITTING') return;

    setStatus('VALIDATING');
    setServerMessage('');
    const errors = validateClient(form);

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setStatus('ERROR');
      setServerMessage('Please review the highlighted fields before submitting.');
      return;
    }

    setFieldErrors({});
    setStatus('SUBMITTING');

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim(),
          company: form.company.trim(),
          projectType: form.projectType,
          budget: form.budget,
          timeline: form.timeline,
          message: form.message.trim(),
          website: form.website,
          formLoadedAt: loadedAtRef.current,
        }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok || !data || data.ok !== true) {
        if (data?.fieldErrors && typeof data.fieldErrors === 'object') {
          setFieldErrors(data.fieldErrors);
        }
        setStatus('ERROR');
        setServerMessage(
          data?.error ||
            'We could not submit your enquiry right now. Please try again.'
        );
        return;
      }

      // Only enter SUCCESS state after confirmed server delivery
      setStatus('SUCCESS');
      setServerMessage(
        data.message || "Your enquiry has been received. We'll be in touch soon."
      );
      setForm(INITIAL_FORM);
      setFieldErrors({});
    } catch {
      setStatus('ERROR');
      setServerMessage(
        'Network error while sending your enquiry. Your details are preserved — please retry.'
      );
    }
  };

  const handleResetAndClose = () => {
    if (status === 'SUCCESS') {
      setStatus('IDLE');
      setServerMessage('');
    }
    closeContactModal();
  };

  return (
    <div
      className={styles.modalBackdrop}
      role="dialog"
      aria-modal="true"
      aria-labelledby="contact-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleResetAndClose();
      }}
    >
      <div ref={sheetRef} className={styles.modalSheet} data-lenis-prevent>
        <div className={styles.modalHeader}>
          <div>
            <span className="text-mono-label" style={{ color: 'var(--text-accent)' }}>
              FORMA® COLLECTIVE — PROJECT ENQUIRY
            </span>
            <h2 id="contact-modal-title" className={styles.modalTitle}>
              Let’s work together.
            </h2>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={handleResetAndClose}
            aria-label="Close project enquiry modal"
            className={styles.modalCloseBtn}
          >
            <span>Close</span>
            <X size={15} strokeWidth={1.7} aria-hidden="true" />
          </button>
        </div>

        {status === 'SUCCESS' ? (
          <div className={styles.successState} role="status" aria-live="polite">
            <span className={styles.successBadge}>
              <Check size={16} strokeWidth={2} aria-hidden="true" />
              <span>Enquiry Confirmed</span>
            </span>
            <h3 className={styles.successHeading}>Thank you for reaching out.</h3>
            <p className={styles.successCopy}>
              {serverMessage || "Your enquiry has been received. We'll be in touch soon."}
            </p>
            <button
              type="button"
              onClick={handleResetAndClose}
              className="btn-editorial"
            >
              <span>Return to studio</span>
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className={styles.form}>
            {/* Hidden Honeypot */}
            <div className={styles.honeypot} aria-hidden="true">
              <label htmlFor="contact-website">Leave this field empty</label>
              <input
                id="contact-website"
                name="website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={form.website}
                onChange={handleChange}
              />
            </div>

            {status === 'ERROR' && serverMessage && (
              <div className={styles.statusBannerError} role="alert">
                <AlertCircle size={18} strokeWidth={1.75} style={{ flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
                <span>{serverMessage}</span>
              </div>
            )}

            <div className={styles.fieldRow2} data-modal-field>
              <div className={styles.fieldGroup}>
                <label htmlFor="enquiry-name" className={styles.label}>
                  <span>
                    Full name<span className={styles.requiredMark}>*</span>
                  </span>
                </label>
                <input
                  id="enquiry-name"
                  name="name"
                  type="text"
                  required
                  maxLength={120}
                  autoComplete="name"
                  placeholder="Adaobi Okafor"
                  value={form.name}
                  onChange={handleChange}
                  aria-invalid={Boolean(fieldErrors.name)}
                  className={`${styles.input} ${fieldErrors.name ? styles.inputError : ''}`}
                />
                {fieldErrors.name && (
                  <span className={styles.fieldErrorMsg}>{fieldErrors.name}</span>
                )}
              </div>

              <div className={styles.fieldGroup}>
                <label htmlFor="enquiry-email" className={styles.label}>
                  <span>
                    Email address<span className={styles.requiredMark}>*</span>
                  </span>
                </label>
                <input
                  id="enquiry-email"
                  name="email"
                  type="email"
                  required
                  maxLength={254}
                  autoComplete="email"
                  placeholder="name@company.com"
                  value={form.email}
                  onChange={handleChange}
                  aria-invalid={Boolean(fieldErrors.email)}
                  className={`${styles.input} ${fieldErrors.email ? styles.inputError : ''}`}
                />
                {fieldErrors.email && (
                  <span className={styles.fieldErrorMsg}>{fieldErrors.email}</span>
                )}
              </div>
            </div>

            <div className={styles.fieldRow2} data-modal-field>
              <div className={styles.fieldGroup}>
                <label htmlFor="enquiry-company" className={styles.label}>
                  <span>Company or brand</span>
                  <span className={styles.optionalTag}>Optional</span>
                </label>
                <input
                  id="enquiry-company"
                  name="company"
                  type="text"
                  maxLength={160}
                  autoComplete="organization"
                  placeholder="Studio / Brand Name"
                  value={form.company}
                  onChange={handleChange}
                  className={styles.input}
                />
              </div>

              <div className={styles.fieldGroup}>
                <label htmlFor="enquiry-projectType" className={styles.label}>
                  <span>
                    Project type<span className={styles.requiredMark}>*</span>
                  </span>
                </label>
                <select
                  id="enquiry-projectType"
                  name="projectType"
                  required
                  value={form.projectType}
                  onChange={handleChange}
                  aria-invalid={Boolean(fieldErrors.projectType)}
                  className={`${styles.select} ${
                    fieldErrors.projectType ? styles.inputError : ''
                  }`}
                >
                  <option value="">Select a discipline</option>
                  {PROJECT_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
                {fieldErrors.projectType && (
                  <span className={styles.fieldErrorMsg}>
                    {fieldErrors.projectType}
                  </span>
                )}
              </div>
            </div>

            <div className={styles.fieldRow2} data-modal-field>
              <div className={styles.fieldGroup}>
                <label htmlFor="enquiry-budget" className={styles.label}>
                  <span>Budget range</span>
                  <span className={styles.optionalTag}>Optional</span>
                </label>
                <select
                  id="enquiry-budget"
                  name="budget"
                  value={form.budget}
                  onChange={handleChange}
                  className={styles.select}
                >
                  <option value="">Select budget range</option>
                  {BUDGET_RANGES.map((range) => (
                    <option key={range} value={range}>
                      {range}
                    </option>
                  ))}
                </select>
              </div>

              <div className={styles.fieldGroup}>
                <label htmlFor="enquiry-timeline" className={styles.label}>
                  <span>Expected timeline</span>
                  <span className={styles.optionalTag}>Optional</span>
                </label>
                <select
                  id="enquiry-timeline"
                  name="timeline"
                  value={form.timeline}
                  onChange={handleChange}
                  className={styles.select}
                >
                  <option value="">Select timeline</option>
                  {TIMELINE_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className={styles.fieldGroup} data-modal-field>
              <label htmlFor="enquiry-message" className={styles.label}>
                <span>
                  Project message<span className={styles.requiredMark}>*</span>
                </span>
              </label>
              <textarea
                id="enquiry-message"
                name="message"
                required
                maxLength={4000}
                placeholder="Tell us about your brand, ambitions, deliverables, and any references you have in mind."
                value={form.message}
                onChange={handleChange}
                aria-invalid={Boolean(fieldErrors.message)}
                className={`${styles.textarea} ${
                  fieldErrors.message ? styles.inputError : ''
                }`}
              />
              {fieldErrors.message && (
                <span className={styles.fieldErrorMsg}>{fieldErrors.message}</span>
              )}
            </div>

            <div className={styles.formFooter} data-modal-field>
              <p className={styles.privacyNote}>
                Direct studio enquiry · Response within 1–2 business days
              </p>

              <button
                type="submit"
                disabled={status === 'SUBMITTING'}
                className={`btn-editorial ${styles.submitBtn}`}
              >
                {status === 'SUBMITTING' ? (
                  <>
                    <Loader2 size={16} className={styles.spinner} aria-hidden="true" />
                    <span>Sending enquiry…</span>
                  </>
                ) : (
                  <>
                    <span>Send enquiry</span>
                    <ArrowUpRight
                      size={16}
                      strokeWidth={1.75}
                      className="btn-icon"
                      aria-hidden="true"
                    />
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
