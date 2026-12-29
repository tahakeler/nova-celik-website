'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import GlassLens from '@/components/GlassLens';
import MorphIcon from '@/components/MorphIcon';
import { nav } from '@/lib/company';

/** Middle of the bar, where we look for what lies behind it. */
const LINE = 42;

export default function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [dark, setDark] = useState(pathname === '/' || pathname === '/dashboard');
  const [aim, setAim] = useState<string | null>(null);
  const [mark, setMark] = useState<{ left: number; width: number } | null>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLElement>(null);

  useEffect(() => setOpen(false), [pathname]);

  // The glass takes white or dark text depending on the section behind it.
  useEffect(() => {
    const look = () =>
      setDark(
        [...document.querySelectorAll('[data-tone="dark"]')].some((node) => {
          const box = node.getBoundingClientRect();
          return box.top <= LINE && box.bottom >= LINE;
        })
      );
    look();
    window.addEventListener('scroll', look, { passive: true });
    window.addEventListener('resize', look);
    return () => {
      window.removeEventListener('scroll', look);
      window.removeEventListener('resize', look);
    };
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      toggle.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const target = aim ?? pathname;
  useLayoutEffect(() => {
    const link = menu.current?.querySelector<HTMLElement>(`[data-href="${target}"]`);
    setMark(link ? { left: link.offsetLeft, width: link.offsetWidth } : null);
  }, [target]);

  return (
    <header
      data-glass={dark ? 'dark' : 'light'}
      className="pointer-events-none sticky top-0 z-40 h-[76px] text-ink transition-colors duration-300 data-[glass=dark]:text-white"
    >
      <div className="relative mx-auto max-w-[1280px] px-3 pt-3 sm:px-5">
        <div className="pointer-events-auto relative flex h-[60px] items-center justify-between gap-4 pl-5 pr-2">
          <GlassLens />
          <Link href="/" aria-label="NovaCelik home" className="relative shrink-0">
            <Image src={dark ? '/brand/logo-white.svg' : '/brand/logo.svg'} alt="" width={130} height={42} priority unoptimized />
          </Link>
          <nav
            ref={menu}
            aria-label="Main"
            onPointerLeave={() => setAim(null)}
            className="relative hidden items-center lg:flex"
          >
            {mark && (
              <span
                aria-hidden
                className="glass-mark absolute inset-y-0 left-0 rounded-full transition-[transform,width] duration-500 ease-[cubic-bezier(.22,1,.36,1)]"
                style={{ width: mark.width, transform: `translateX(${mark.left}px)` }}
              />
            )}
            {nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                data-href={item.href}
                aria-current={pathname === item.href ? 'page' : undefined}
                onPointerEnter={() => setAim(item.href)}
                onFocus={() => setAim(item.href)}
                onBlur={() => setAim(null)}
                className="relative flex h-11 items-center rounded-full px-4 text-base font-medium aria-[current=page]:font-semibold"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="relative flex items-center gap-1">
            <Link
              href="/request-demo"
              className={`${dark ? 'btn-light' : 'btn-primary'} hidden !min-h-[44px] !rounded-full !py-2 sm:inline-flex`}
            >
              Request a demo
            </Link>
            <button
              ref={toggle}
              type="button"
              className="grid h-11 w-11 place-items-center rounded-full lg:hidden"
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? 'Close menu' : 'Open menu'}
              onClick={() => setOpen((value) => !value)}
            >
              <MorphIcon kind="menu" on={open} />
            </button>
          </div>
        </div>
        <nav
          id="mobile-menu"
          aria-label="Mobile"
          aria-hidden={!open}
          inert={!open}
          data-open={open}
          className="glass glass-sheet absolute inset-x-3 top-[80px] max-h-[calc(100dvh-96px)] overflow-y-auto rounded-[30px] p-3 sm:inset-x-5 lg:hidden"
        >
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              aria-current={pathname === item.href ? 'page' : undefined}
              className="flex min-h-[52px] items-center rounded-2xl px-4 text-xl font-medium active:bg-current/10 aria-[current=page]:font-bold"
            >
              {item.label}
            </Link>
          ))}
          <Link
            href="/request-demo"
            onClick={() => setOpen(false)}
            className={`${dark ? 'btn-light' : 'btn-primary'} mt-2 w-full !rounded-2xl sm:hidden`}
          >
            Request a demo
          </Link>
        </nav>
      </div>
    </header>
  );
}
