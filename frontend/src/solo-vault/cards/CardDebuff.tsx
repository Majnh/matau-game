import { EDITION_COL, editionSliceStyle } from "./sprites";

export function CardDebuff({ label, caption }: { label: string; caption?: string }) {
  return (
    <div className="solo-card-debuff" role="img" aria-label={label}>
      <div aria-hidden="true" className="solo-card-debuff-desktop absolute inset-0">
        <div className="absolute inset-0 opacity-95" style={editionSliceStyle(EDITION_COL.debuff)} />
        <svg viewBox="0 0 71 95" className="absolute inset-0 h-full w-full">
          <path d="M7 8 L64 87 M64 8 L7 87" stroke="#FE5F55" strokeWidth="9" strokeLinecap="square" />
        </svg>
      </div>
      <div aria-hidden="true" className="solo-card-debuff-touch">
        {caption && <span className="solo-card-debuff-caption">{caption}</span>}
        <span className="solo-card-debuff-mark">×</span>
      </div>
    </div>
  );
}
