import { Children, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { VsLang } from "./vs-labels";

interface Props {
  children: ReactNode;
  lang: VsLang;
  className?: string;
  style?: CSSProperties;
  cellWidth: number;
  rowHeight: number;
  tableHead?: ReactNode;
}

/** Reserve space for page controls only when the full grid would overflow. */
export function VsPages({ children, lang, className = "", style, cellWidth, rowHeight, tableHead }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const items = Children.toArray(children);
  const count = items.length;
  const isTable = Boolean(tableHead);
  const [layout, setLayout] = useState({ columns: 1, size: 0 });
  const [first, setFirst] = useState(0);

  useLayoutEffect(() => {
    const node = ref.current!;
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      const { width, height } = entry.contentRect;
      const columns = isTable ? 1 : Math.max(1, Math.floor(width / cellWidth));
      const available = height - (isTable ? 32 : 0);
      const row = isTable && width >= 470 ? 29 : rowHeight;
      const fits = Math.ceil(count / columns) * row <= available;
      const size = width ? columns * Math.max(1, Math.floor((available - (fits ? 0 : 42)) / row)) : 0;
      setLayout(prev => prev.columns === columns && prev.size === size ? prev : { columns, size });
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [cellWidth, rowHeight, count, isTable]);

  const { columns, size } = layout;
  const pages = size ? Math.ceil(count / size) : 1;
  const page = size ? Math.max(0, Math.min(pages - 1, Math.floor(first / size))) : 0;
  const visible = size ? items.slice(page * size, (page + 1) * size) : items;
  const vi = lang === "vi";
  return (
    <div ref={ref} className="vs-pages">
      {tableHead ? (
        <table className="vs-table">{tableHead}<tbody>{visible}</tbody></table>
      ) : (
        <div className={`vs-page-grid ${className}`} style={size ? { ...style, gridTemplateColumns: `repeat(${columns},minmax(0,1fr))` } : style}>
          {visible}
        </div>
      )}
      {pages > 1 && (
        <nav className="vs-pager" aria-label={vi ? "Chọn trang" : "Select page"}>
          <button type="button" className="vs-btn vs-btn--sm" aria-label={vi ? "Trang trước" : "Previous page"}
            onClick={() => setFirst(((page + pages - 1) % pages) * size)}>◀</button>
          <span aria-live="polite">{page + 1} / {pages}</span>
          <button type="button" className="vs-btn vs-btn--sm" aria-label={vi ? "Trang sau" : "Next page"}
            onClick={() => setFirst(((page + 1) % pages) * size)}>▶</button>
        </nav>
      )}
    </div>
  );
}
