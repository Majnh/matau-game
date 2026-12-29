export function CardDebuff({ label, keepCorners }: { label: string; keepCorners?: boolean }) {
  return (
    <svg viewBox="0 0 71 95" preserveAspectRatio="none" role="img" aria-label={label}
      className="solo-card-debuff h-full w-full">
      {/* Leave the two printed rank and suit indices at their original contrast. */}
      <path fill="black" fillOpacity=".62"
        d={keepCorners ? "M17 0H71V68H54V95H0V27H17Z" : "M0 0H71V95H0Z"} />
      <path d={keepCorners ? "M22 29L49 66 M64 8L7 87" : "M7 8L64 87 M64 8L7 87"}
        stroke="#FE5F55" strokeWidth="8" strokeLinecap="round" />
    </svg>
  );
}
