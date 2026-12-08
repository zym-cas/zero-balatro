import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import katex from 'katex';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderTex(tex: string): string {
  try {
    return katex.renderToString(tex, {
      throwOnError: false,
      displayMode: false,
      output: 'html',
      strict: 'ignore',
      trust: false,
    });
  } catch {
    return `<span class="katex-error">${escapeHtml(tex)}</span>`;
  }
}

interface LatexProps {
  tex: string;
  className?: string;
}

/** Plain inline KaTeX. */
export function Latex({ tex, className }: LatexProps) {
  const html = useMemo(() => renderTex(tex), [tex]);
  return <span className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}

interface FitProps extends LatexProps {
  /** Smallest allowed scale before the text is simply clipped. */
  minScale?: number;
  style?: React.CSSProperties;
}

/**
 * Auto-shrinking formula: renders at the natural size, then scales the whole
 * box down until it fits the container. A ResizeObserver keeps it honest when
 * the viewport or the font changes, so long fractions never overflow a 375px
 * screen.
 */
export function LatexFit({ tex, className, minScale = 0.36, style }: FitProps) {
  const html = useMemo(() => renderTex(tex), [tex]);
  const wrapRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLSpanElement>(null);
  const [scale, setScale] = useState(1);

  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    const inner = innerRef.current;
    if (!wrap || !inner) return;
    let frame = 0;
    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const avail = wrap.clientWidth;
        const need = inner.scrollWidth;
        if (!avail || !need) return;
        const next = Math.max(minScale, Math.min(1, (avail - 4) / need));
        setScale((prev) => (Math.abs(prev - next) < 0.005 ? prev : next));
      });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(wrap);
    if (document.fonts?.ready) void document.fonts.ready.then(measure).catch(() => undefined);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
    };
  }, [html, minScale]);

  return (
    <div ref={wrapRef} className="formula-fit overflow-hidden" style={style}>
      <span
        ref={innerRef}
        className={className}
        style={{
          display: 'inline-block',
          whiteSpace: 'nowrap',
          transform: `scale(${scale})`,
          transformOrigin: 'center center',
          transition: 'transform 140ms ease',
        }}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </div>
  );
}
