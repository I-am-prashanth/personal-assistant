
export default function Notice({
  message,
  onDismiss,
}: {
  message: string;
  onDismiss: () => void;
}) {
  return (
    <div className="notice" role="status">
      {message}

      <button onClick={onDismiss} aria-label="Dismiss message">
        ✕
      </button>
    </div>
  );
}
