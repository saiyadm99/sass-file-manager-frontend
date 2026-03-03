export default function UsageBar({
  label,
  value,
  max
}: {
  label: string;
  value: number;
  max: number;
}) {
  const pct = max <= 0 ? 0 : Math.min(100, Math.round((value / max) * 100));

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs text-neutral-600">
        <span>{label}</span>
        <span>
          {value} / {max}
        </span>
      </div>
      <div className="h-2 w-full rounded-full bg-neutral-200">
        <div className="h-2 rounded-full bg-black" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}