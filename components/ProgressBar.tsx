interface ProgressBarProps {
  value: number;
  label: string;
  className?: string;
  trackClassName?: string;
}

export function ProgressBar({
  value,
  label,
  className = 'h-2',
  trackClassName = 'bg-indigo-200/70',
}: ProgressBarProps) {
  const rounded = Math.round(value);
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={rounded}
      className={`w-full rounded-full overflow-hidden ${className} ${trackClassName}`}
    >
      <div
        className="h-full bg-indigo-600 rounded-full transition-all duration-300 ease-out"
        style={{ width: `${value}%` }}
      />
    </div>
  );
}
