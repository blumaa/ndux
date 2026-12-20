import { usePageSections } from '@/api/content';
import { ContentSections } from '@/components/ContentSections/ContentSections';
import { PageIntro } from '@/components/PageIntro/PageIntro';
import { PageShell } from '@/components/PageShell/PageShell';
import { ContactForm } from '../components/ContactForm/ContactForm';
import { ContactInfo } from '../components/ContactInfo/ContactInfo';
import styles from './ContactPage.module.css';

export function ContactPage() {
  const sections = usePageSections('contact');
  return (
    <>
      <PageIntro slug="contact" />
      <PageShell>
        <div className={styles.cols}>
          <ContactInfo />
          <ContactForm />
        </div>
        <ContentSections sections={sections} />
      </PageShell>
    </>
  );
}
