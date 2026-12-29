'use client';

import { useLayoutEffect, useRef, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { GripVertical, Maximize2, X } from 'lucide-react';
import { growBox } from '@/lib/flip';
import { panelTitle, type PanelId } from '@/lib/dashboard';

type Props = {
  readonly id: PanelId;
  readonly span: string;
  readonly editing: boolean;
  readonly dragging: boolean;
  readonly expanded: boolean;
  readonly inert: boolean;
  readonly expandable?: boolean;
  readonly onExpand: (open: boolean) => void;
  readonly onRemove: () => void;
  readonly onGrab: (event: PointerEvent<HTMLButtonElement>) => void;
  readonly onNudge: (step: number) => void;
  readonly children: ReactNode;
};

const tool = 'press grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/[.1] text-white transition-[background-color,color,scale] duration-200 hover:bg-white hover:text-ink';

function openRect() {
  const gap = window.innerWidth < 640 ? 10 : 36;
  const width = Math.min(window.innerWidth - gap * 2, 1240);
  const height = Math.min(window.innerHeight - gap * 2, 760);
  return new DOMRect((window.innerWidth - width) / 2, (window.innerHeight - height) / 2, width, height);
}

/** One dashboard box: it can be opened from where it sits, moved, and taken away. */
export default function Panel(props: Props) {
  const { id, span, editing, dragging, expanded, inert, expandable, onExpand, onRemove, onGrab, onNudge, children } = props;
  const seat = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLElement>(null);
  const start = useRef<DOMRect | null>(null);
  const closing = useRef(false);
  const opener = useRef<HTMLButtonElement>(null);
  const title = panelTitle[id];

  const open = () => {
    if (!box.current || !seat.current) return;
    start.current = box.current.getBoundingClientRect();
    seat.current.style.minHeight = `${start.current.height}px`;
    onExpand(true);
  };
  const close = () => {
    const node = box.current;
    if (!node || !seat.current || closing.current) return;
    closing.current = true;
    // Starts from wherever the box is, so closing halfway through opening works too.
    growBox(node, node.getBoundingClientRect(), seat.current.getBoundingClientRect(), () => {
      closing.current = false;
      onExpand(false);
      requestAnimationFrame(() => opener.current?.focus({ preventScroll: true }));
    });
  };

  useLayoutEffect(() => {
    if (!seat.current || !box.current) return;
    if (!expanded) {
      seat.current.style.minHeight = '';
      return;
    }
    if (start.current) growBox(box.current, start.current, openRect());
    box.current.focus({ preventScroll: true });
  }, [expanded]);

  const rect = expanded ? openRect() : null;
  const onKey = (event: KeyboardEvent) => {
    if (expanded && event.key === 'Escape') close();
  };

  return (
    <div
      ref={seat}
      data-flip="panel"
      data-key={id}
      inert={inert}
      className={`relative min-w-0 ${span} ${dragging ? 'z-30' : ''}`}
    >
      {expanded && <div className="veil fixed inset-0 z-50 bg-[#050a1ccc]" onClick={close} />}
      <section
        ref={box}
        aria-label={title}
        role={expanded ? 'dialog' : undefined}
        aria-modal={expanded || undefined}
        tabIndex={expanded ? -1 : undefined}
        onKeyDown={onKey}
        style={rect ? { top: rect.top, left: rect.left, width: rect.width, height: rect.height } : undefined}
        className={`box spot outline-none ${expanded ? '!fixed z-[60] overflow-auto' : 'h-full'} ${dragging ? 'shadow-2xl ring-2 ring-white/60 transition-shadow' : ''}`}
      >
        <div className="mb-2 flex min-h-[36px] items-center gap-2">
          {editing && !expanded && (
            <button
              type="button"
              aria-label={`Move ${title}. Drag, or use the arrow keys.`}
              onPointerDown={onGrab}
              onKeyDown={(event) => {
                const step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[event.key];
                if (!step) return;
                event.preventDefault();
                onNudge(step);
              }}
              className={`${tool} -ml-1 cursor-grab touch-none active:cursor-grabbing`}
            >
              <GripVertical size={18} aria-hidden />
            </button>
          )}
          <h2 className="mr-auto text-base font-medium leading-tight tracking-normal text-[#c3cff2] [font-stretch:100%]">
            {title}
          </h2>
          {editing && !expanded && (
            <button type="button" aria-label={`Remove ${title}`} onClick={onRemove} className={tool}>
              <X size={18} aria-hidden />
            </button>
          )}
          {expandable && !editing && (
            <button
              ref={opener}
              type="button"
              aria-label={expanded ? `Close ${title}` : `Open ${title} in full`}
              onClick={expanded ? close : open}
              className={tool}
            >
              {expanded ? <X size={18} aria-hidden /> : <Maximize2 size={16} aria-hidden />}
            </button>
          )}
        </div>
        <div className="flex min-h-0 flex-1 flex-col">{children}</div>
      </section>
    </div>
  );
}
