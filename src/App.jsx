import { LenisProvider } from './context/LenisContext';
import { ContactModalProvider } from './context/ContactModalContext';
import Navigation from './components/Navigation/Navigation';
import Hero from './components/Hero/Hero';
import Portfolio from './components/Portfolio/Portfolio';
import StatementInterlude from './components/Studio/StatementInterlude';
import Services from './components/Services/Services';
import StudioPhilosophy from './components/Studio/StudioPhilosophy';
import Process from './components/Process/Process';
import ContactSection from './components/Contact/ContactSection';
import ContactModal from './components/Contact/ContactModal';
import Footer from './components/Footer/Footer';

export default function App() {
  return (
    <LenisProvider>
      <ContactModalProvider>
        <a href="#main-content" className="skip-link">
          Skip to content
        </a>

        <div className="paper-grain" aria-hidden="true" />

        <Navigation />

        <div id="top" className="app-shell">
          <main id="main-content">
            <Hero />
            <Portfolio />
            <StatementInterlude />
            <Services />
            <StudioPhilosophy />
            <Process />
            <ContactSection />
          </main>

          <Footer />
        </div>

        <ContactModal />
      </ContactModalProvider>
    </LenisProvider>
  );
}
