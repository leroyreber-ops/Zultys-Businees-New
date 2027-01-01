import { useId, useState, type ReactNode } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

interface FoldSectionProps {
  /** Chapter label shown in the always-visible fold header bar. */
  title: string;
  children: ReactNode;
  defaultOpen?: boolean;
  className?: string;
}

/**
 * Read more / Read less fold (Leroy's standing rule, Dec 31, 2026).
 *
 * Visual collapse ONLY: children are always rendered in full in the DOM —
 * nothing is removed, truncated, or loaded on click — so search and AI
 * crawlers receive the complete text exactly as on an unfolded page. The
 * collapsed state is just a max-height + overflow clip on the wrapper.
 * The toggle is a real <button> with aria-expanded / aria-controls and is
 * keyboard-operable. The section title stays visible in the header bar so
 * visitors can see the topic and expand it if they want to read more.
 */
export function FoldSection({ title, children, defaultOpen = false, className = '' }: FoldSectionProps) {
  const [isExpanded, setIsExpanded] = useState(defaultOpen);
  const regionId = useId().replace(/[^a-zA-Z0-9_-]/g, '');

  return (
    <div className={className}>
      <div className="border-y border-gray-100 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-4 lg:px-8">
          <span className="text-sm font-black uppercase tracking-widest text-charcoal">{title}</span>
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            aria-expanded={isExpanded}
            aria-controls={regionId}
            className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-zultys-green/40 bg-zultys-green/5 px-4 py-2 text-sm font-bold text-zultys-green transition-colors hover:bg-zultys-green hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-zultys-green"
          >
            {isExpanded ? (
              <>
                <span>Read less</span>
                <ChevronUp className="h-4 w-4" aria-hidden="true" />
              </>
            ) : (
              <>
                <span>Read more</span>
                <ChevronDown className="h-4 w-4" aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </div>
      <div
        id={regionId}
        className="overflow-hidden transition-[max-height] duration-500 ease-in-out"
        style={{ maxHeight: isExpanded ? '9999px' : '0px' }}
      >
        {children}
      </div>
    </div>
  );
}
