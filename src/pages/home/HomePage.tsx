import { ContactSection } from './ContactSection';
import { HeroSection } from './HeroSection';
import { WorkSection } from './WorkSection';

export function HomePage({ initialProjectIndex = 0 }: { initialProjectIndex?: number }) {
  return (
    <>
      <HeroSection />
      <WorkSection initialIndex={initialProjectIndex} />
      <ContactSection />
    </>
  );
}
