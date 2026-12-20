type Props = {
  message: string | null;
  onDismiss: () => void;
};

export default function ErrorNotice({ message, onDismiss }: Props) {
  if (!message) return null;
  return (
    <div className="notice" role="status">
      {message}
      <button type="button" onClick={onDismiss} aria-label="Dismiss message">
        ✕
      </button>
    </div>
  );
}
