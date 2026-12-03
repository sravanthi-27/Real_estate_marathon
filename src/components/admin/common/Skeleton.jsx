import styles from './Skeleton.module.css';

export default function Skeleton({ height = '40px' }) {
  return <div className={styles.skeleton} style={{ height }} aria-hidden="true" />;
}
