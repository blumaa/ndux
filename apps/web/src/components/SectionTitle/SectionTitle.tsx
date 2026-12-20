import styles from './SectionTitle.module.css';

/** Section heading with the saffron stamen rule. One look for every h2 band. */
export function SectionTitle({ id, children }: { id: string; children: string }) {
  return (
    <h2 id={id} className={styles.title}>
      {children}
    </h2>
  );
}
