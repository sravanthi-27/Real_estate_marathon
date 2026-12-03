import styles from './AdminShell.module.css';
import Sidebar from './Sidebar';
import Topbar from './Topbar';

export default function AdminShell({ children, title, role, name }) {
  return (
    <div className={styles.shell}>
      <Sidebar role={role} />
      <div className={styles.main}>
        <Topbar title={title} name={name} role={role} />
        <main className={styles.content}>{children}</main>
      </div>
    </div>
  );
}
