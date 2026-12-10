import { createContext, useCallback, useContext, useRef, useState } from 'react';

const ContactModalContext = createContext({
  isOpen: false,
  presetProjectType: '',
  openContactModal: () => {},
  closeContactModal: () => {},
});

export function ContactModalProvider({ children }) {
  const [isOpen, setIsOpen] = useState(false);
  const [presetProjectType, setPresetProjectType] = useState('');
  const returnFocusRef = useRef(null);

  const openContactModal = useCallback((options = {}) => {
    if (document.activeElement instanceof HTMLElement) {
      returnFocusRef.current = document.activeElement;
    }
    setPresetProjectType(typeof options.projectType === 'string' ? options.projectType : '');
    setIsOpen(true);
  }, []);

  const closeContactModal = useCallback(() => {
    setIsOpen(false);
    // Restore focus after modal exit animation settles
    setTimeout(() => {
      if (returnFocusRef.current && typeof returnFocusRef.current.focus === 'function') {
        returnFocusRef.current.focus();
      }
    }, 60);
  }, []);

  return (
    <ContactModalContext.Provider
      value={{ isOpen, presetProjectType, openContactModal, closeContactModal }}
    >
      {children}
    </ContactModalContext.Provider>
  );
}

export function useContactModal() {
  return useContext(ContactModalContext);
}
