'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { Download, RotateCcw } from 'lucide-react';
import LoadChart, { type Series } from '@/components/LoadChart';
import MorphIcon from '@/components/MorphIcon';
import SlideTabs from '@/components/SlideTabs';
import Panel from '@/components/dashboard/Panel';
import { Cost, Days, Hours, Moment, Phases, Stat, useReplay } from '@/components/dashboard/widgets';
import { loadLayout, move, PANELS, panelTitle, readingAt, saveLayout, views, type PanelId } from '@/lib/dashboard';
import { glide, measure, shrinkAway, slideIn, SPRING, type Rects } from '@/lib/flip';
import { averageKw, between, blocks, clock, dayLabel, days, meter, summary, toCsv, type Day } from '@/lib/meter';

const small = 'col-span-1 lg:col-span-3';
const medium = 'col-span-2 lg:col-span-4';
const spans: Record<PanelId, string> = {
  energy: small,
  peak: small,
  average: small,
  pf: small,
  chart: 'col-span-2 lg:col-span-8',
  moment: medium,
  phases: medium,
  days: medium,
  cost: medium,
  hours: 'col-span-2 lg:col-span-12',
};

export default function Dashboard() {
  const [day, setDay] = useState<Day>('2025-05-28');
  const [viewId, setViewId] = useState('demand');
  const [time, setTime] = useState(10 * 60);
  const [order, setOrder] = useState<PanelId[]>([...PANELS]);
  const [editing, setEditing] = useState(false);
  const [expanded, setExpanded] = useState<PanelId | null>(null);
  const [dragging, setDragging] = useState<PanelId | null>(null);
  const [removed, setRemoved] = useState<{ id: PanelId; index: number } | null>(null);
  const [news, setNews] = useState('');

  const grid = useRef<HTMLDivElement>(null);
  const before = useRef<Rects | null>(null);
  const direction = useRef(0);
  const drag = useRef<{ id: PanelId; node: HTMLElement; dx: number; dy: number; x: number; y: number; over: string | null } | null>(null);

  const readings = meter[day];
  const view = views.find((v) => v.id === viewId) ?? views[0];
  const facts = useMemo(() => summary(readings), [readings]);
  // Each number gets the line that belongs to it, hour by hour.
  const trends = useMemo(() => {
    const hourly = (read: (list: typeof readings) => number) =>
      Array.from({ length: 24 }, (_, h) => ({ t: h * 60, list: between(readings, h * 60, h * 60 + 60) }))
        .filter((h) => h.list.length > 0)
        .map((h) => ({ t: h.t, value: read(h.list) }));
    return {
      energy: hourly((list) => list[list.length - 1].kwh),
      peak: hourly((list) => Math.max(...blocks(list, 15).map((b) => b.kw))),
      average: hourly(averageKw),
      pf: hourly((list) => averageKw(list) / (list.reduce((sum, r) => sum + r.kva, 0) / list.length)),
    };
  }, [readings]);
  const reading = readingAt(readings, time);
  const { playing, setPlaying } = useReplay(time, setTime, 1435);

  useEffect(() => {
    const saved = loadLayout();
    if (saved) setOrder(saved);
  }, []);

  /** Every change of layout goes through here, so boxes always glide from where they are. */
  const arrange = (next: PanelId[]) => {
    before.current = measure(grid.current, 'panel');
    setOrder(next);
    saveLayout(next);
  };

  /** Keeps a carried box under the pointer after the grid has moved beneath it. */
  const carry = () => {
    const d = drag.current;
    const box = grid.current?.getBoundingClientRect();
    if (!d || !box) return;
    d.node.style.translate = `${d.x - d.dx - box.left - d.node.offsetLeft}px ${d.y - d.dy - box.top - d.node.offsetTop}px`;
  };

  useLayoutEffect(() => {
    if (before.current) glide(grid.current, 'panel', before.current, drag.current?.id);
    before.current = null;
    carry();
  }, [order]);

  useLayoutEffect(() => {
    if (direction.current && grid.current) slideIn(grid.current.querySelectorAll('[data-slide]'), direction.current);
    direction.current = 0;
  }, [day, viewId]);

  const pickDay = (next: Day) => {
    direction.current = Math.sign(days.indexOf(next) - days.indexOf(day));
    setDay(next);
  };
  const pickView = (next: string) => {
    const place = (id: string) => views.findIndex((v) => v.id === id);
    direction.current = Math.sign(place(next) - place(viewId));
    setViewId(next);
  };

  const grab = (id: PanelId) => (event: PointerEvent<HTMLButtonElement>) => {
    const node = event.currentTarget.closest<HTMLElement>('[data-flip="panel"]');
    if (!node || event.button !== 0) return;
    node.getAnimations?.().forEach((a) => a.cancel());
    const box = node.getBoundingClientRect();
    drag.current = { id, node, dx: event.clientX - box.left, dy: event.clientY - box.top, x: event.clientX, y: event.clientY, over: null };
    setDragging(id);
  };

  const latest = useRef({ order, arrange });
  useEffect(() => {
    latest.current = { order, arrange };
  });

  useEffect(() => {
    if (!dragging) return;
    const onMove = (event: globalThis.PointerEvent) => {
      const d = drag.current;
      if (!d) return;
      d.x = event.clientX;
      d.y = event.clientY;
      if (d.y < 110) window.scrollBy(0, -14);
      if (d.y > window.innerHeight - 70) window.scrollBy(0, 14);
      carry();
      const under = document
        .elementsFromPoint(d.x, d.y)
        .map((n) => n.closest<HTMLElement>('[data-flip="panel"]'))
        .find((n) => n && n !== d.node);
      const over = under?.dataset.key ?? null;
      // A box that slid under the pointer must be left before it can swap again.
      if (over && over !== d.over) {
        const list = latest.current.order;
        latest.current.arrange(move(list, list.indexOf(d.id), list.indexOf(over as PanelId)));
      }
      d.over = over;
    };
    const onDrop = () => {
      const d = drag.current;
      drag.current = null;
      if (d) {
        const from = d.node.style.translate;
        d.node.style.translate = '';
        if (from && typeof d.node.animate === 'function')
          d.node.animate([{ translate: from }, { translate: '0px 0px' }], { duration: 520, easing: SPRING, id: 'flip' });
        const list = latest.current.order;
        setNews(`${panelTitle[d.id]} is now number ${list.indexOf(d.id) + 1} of ${list.length}.`);
      }
      setDragging(null);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onDrop);
    window.addEventListener('pointercancel', onDrop);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onDrop);
      window.removeEventListener('pointercancel', onDrop);
    };
  }, [dragging]);

  const nudge = (id: PanelId, step: number) => {
    const from = order.indexOf(id);
    const to = from + step;
    if (to < 0 || to >= order.length) return;
    arrange(move(order, from, to));
    setNews(`${panelTitle[id]} is now number ${to + 1} of ${order.length}.`);
  };
  const remove = (id: PanelId) => {
    shrinkAway(grid.current?.querySelector(`[data-key="${id}"] > section`), () => {
      const list = latest.current.order;
      if (!list.includes(id)) return;
      setRemoved({ id, index: list.indexOf(id) });
      latest.current.arrange(list.filter((p) => p !== id));
    });
  };
  const undo = () => {
    if (!removed) return;
    const next = [...order];
    next.splice(removed.index, 0, removed.id);
    arrange(next);
    setRemoved(null);
    setNews(`${panelTitle[removed.id]} is back.`);
  };
  const reset = () => {
    arrange([...PANELS]);
    setRemoved(null);
  };

  useEffect(() => {
    if (!removed) return;
    const timer = setTimeout(() => setRemoved(null), 12_000);
    return () => clearTimeout(timer);
  }, [removed]);

  const download = () => {
    const url = URL.createObjectURL(new Blob([toCsv(readings)], { type: 'text/csv' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `novacelik-meter-${day}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const series: Series[] = useMemo(
    () =>
      view.lines.map((l) => ({
        name: l.name,
        color: l.color,
        fill: l.fill,
        width: 2.25,
        points: readings.map((r) => ({ t: r.t, value: l.read(r) })),
      })),
    [readings, view]
  );

  const content: Record<PanelId, React.ReactNode> = {
    energy: (
      <Stat value={facts.energy} unit="kWh" note={`${clock(facts.from)} to ${clock(facts.to)}`} trend={trends.energy} />
    ),
    peak: (
      <Stat value={facts.peak.kw} unit="kW" note={`15-minute average at ${clock(facts.peak.t)}`} trend={trends.peak} color="#ffb27a" />
    ),
    average: (
      <Stat value={facts.average} unit="kW" note={`${Math.round(facts.loadFactor * 100)}% of the highest demand`} trend={trends.average} color="#ffe08a" />
    ),
    pf: <Stat value={facts.powerFactor} digits={2} note="Closer to 1 is better" trend={trends.pf} color="#8df07a" />,
    chart: (
      <>
        <SlideTabs label="Measurement" options={views} value={view.id} onChange={pickView} />
        <p className="mb-4 mt-3 max-w-[70ch] text-[15px] text-[#a9b7e0]">{view.explain}</p>
        <div data-slide className="min-w-0">
          <LoadChart
            dark
            label={`${view.label} on ${dayLabel(day)} 2025`}
            series={series}
            unit={view.unit}
            digits={view.digits}
            min={view.min}
            max={view.max}
            ticks={view.ticks}
            height={expanded === 'chart' ? 480 : 340}
            initialTime={time}
            time={time}
            onTime={(t) => {
              setPlaying(false);
              setTime(t);
            }}
          />
        </div>
      </>
    ),
    moment: <Moment reading={reading} time={time} peak={facts.peak.kw} />,
    phases: <Phases reading={reading} />,
    days: <Days day={day} onPick={pickDay} />,
    cost: <Cost energy={facts.energy} />,
    hours: <Hours readings={readings} />,
  };

  const label = (text: string) => (
    <span>
      <span>
        <span>{text}</span>
      </span>
    </span>
  );

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <SlideTabs label="Day" options={days.map((d) => ({ id: d, label: dayLabel(d) }))} value={day} onChange={pickDay} />
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="grow-btn press"
            data-wide={playing}
            onClick={() => {
              if (!playing && time >= 1435) setTime(0);
              setPlaying(!playing);
            }}
          >
            <MorphIcon kind="play" on={playing} />
            {label(playing ? 'Pause' : 'Play the day')}
          </button>
          {process.env.NEXT_PUBLIC_PREVIEW !== '1' && (
            <button type="button" className="grow-btn press" onClick={download}>
              <Download size={20} aria-hidden />
              {label('Download CSV')}
            </button>
          )}
          <button type="button" className="grow-btn press" onClick={reset}>
            <RotateCcw size={19} aria-hidden />
            {label('Reset layout')}
          </button>
          <button type="button" className="grow-btn press" data-wide="true" aria-pressed={editing} onClick={() => setEditing(!editing)}>
            <MorphIcon kind="edit" on={editing} />
            {label(editing ? 'Done' : 'Edit layout')}
          </button>
        </div>
      </div>

      <div ref={grid} className="spots relative mt-5 grid grid-flow-row-dense grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-12">
        {order.map((id) => (
          <Panel
            key={id}
            id={id}
            span={spans[id]}
            editing={editing}
            dragging={dragging === id}
            expanded={expanded === id}
            inert={expanded !== null && expanded !== id}
            expandable={id === 'chart' || id === 'hours'}
            onExpand={(open) => setExpanded(open ? id : null)}
            onRemove={() => remove(id)}
            onGrab={grab(id)}
            onNudge={(step) => nudge(id, step)}
          >
            {content[id]}
          </Panel>
        ))}
      </div>
      {order.length === 0 && (
        <p className="py-16 text-center text-lg text-[#c3cff2]">All boxes are removed. Reset the layout to bring them back.</p>
      )}

      <p role="status" className="sr-only">{news}</p>
      <div
        role="status"
        data-open={removed !== null}
        className="toast fixed bottom-5 left-1/2 z-40 flex items-center gap-4 rounded-full bg-white py-2 pl-5 pr-2 text-ink shadow-2xl"
      >
        {removed && (
          <>
            <span className="whitespace-nowrap">{panelTitle[removed.id]} removed</span>
            <button type="button" onClick={undo} className="btn-primary !min-h-[40px] !rounded-full !px-5 !py-1">
              Undo
            </button>
          </>
        )}
      </div>
    </div>
  );
}
