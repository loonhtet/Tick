export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span
      style={{ fontFamily: "var(--font-brand)" }}
      className={`whitespace-nowrap italic tracking-tight ${className}`}
    >
      Tick
    </span>
  );
}
