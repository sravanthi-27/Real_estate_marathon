import Skeleton from './Skeleton';
import EmptyState from './EmptyState';
import styles from './DataTable.module.css';

export default function DataTable({ columns, rows, loading, error, sort, direction, onSort, onRowClick, renderRow, mobileKey = 'full_name', mobileTitle }) {
  if (error) return <EmptyState title="Could not load data" description={error} />;
  if (!loading && rows.length === 0) return <EmptyState title="No results" description="Try changing or clearing the filters." />;
  return (
    <div className={styles.wrap}>
      {loading ? (
        <div className={styles.loading}><Skeleton height="48px" /><Skeleton height="48px" /><Skeleton height="48px" /></div>
      ) : (
        <>
          <table className={styles.table}>
            <thead><tr>{columns.map((column) => (
              <th key={column.key}>
                {column.sortable
                  ? <button type="button" onClick={() => onSort(column.key)}>{column.label}{sort === column.key ? (direction === 'asc' ? ' ↑' : ' ↓') : ''}</button>
                  : column.label}
              </th>
            ))}</tr></thead>
            <tbody>{rows.map((row) => (
              <tr key={row.id} onClick={() => onRowClick(row)}>{renderRow(row)}</tr>
            ))}</tbody>
          </table>
          <div className={styles.cards}>{rows.map((row) => (
            <article className={styles.card} key={row.id}>
              <button type="button" className={styles.cardTitle} onClick={() => onRowClick(row)}>
                {mobileTitle ? mobileTitle(row) : (row[mobileKey] || 'Registration')}
              </button>
              {columns.map((column) => <span key={column.key}><small>{column.label}</small>{typeof column.mobileRender === 'function' ? column.mobileRender(row) : row[column.key] || '—'}</span>)}
            </article>
          ))}</div>
        </>
      )}
    </div>
  );
}
