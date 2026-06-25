// tone: 'error' | 'success' | 'notice'
export default function StatusBanner({ tone = 'notice', children, onDismiss }) {
  return (
    <div className={`status-banner status-banner--${tone}`} role={tone === 'error' ? 'alert' : 'status'}>
      <span>{children}</span>
      {onDismiss && (
        <button type="button" className="status-banner__dismiss" onClick={onDismiss} aria-label="Dismiss">
          ×
        </button>
      )}
    </div>
  );
}
