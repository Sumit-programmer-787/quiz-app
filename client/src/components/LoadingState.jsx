export default function LoadingState({ label = 'Loading…' }) {
  return (
    <div className="page-container">
      <p className="loading-state">{label}</p>
    </div>
  );
}
