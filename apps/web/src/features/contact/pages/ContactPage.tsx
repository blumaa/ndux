import { usePageSections } from '@/api/content';
import { ContentSections } from '@/components/ContentSections/ContentSections';
import { PageIntro } from '@/components/PageIntro/PageIntro';
import { PageShell } from '@/components/PageShell/PageShell';
import { ContactForm } from '../components/ContactForm/ContactForm';
import { ContactInfo } from '../components/ContactInfo/ContactInfo';
import { StudioMap } from '../components/StudioMap/StudioMap';
import styles from './ContactPage.module.css';

// Old-site order: page notes ("use the form below"), then details + form, then map.
export function ContactPage() {
  const sections = usePageSections('contact');
  return (
    <>
      <PageIntro slug="contact" />
      <PageShell>
        <ContentSections sections={sections} />
        <div className={styles.cols}>
          <ContactInfo />
          <ContactForm />
        </div>
        <StudioMap />
      </PageShell>
    </>
  );
}
