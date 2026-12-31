import styles from './still-looking.module.css'

/** Appears when a search takes longer than a second, see the styles. */
export const StillLooking = () => (
  <p className={styles.looking}>Looking for books…</p>
)
