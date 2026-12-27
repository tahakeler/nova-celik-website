'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X } from 'lucide-react';
import { nav } from '@/lib/company';

export default function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);

  const [scrolled, setScrolled] = useState(false);
  // The homepage opens on a photo, so the bar stays clear until you scroll.
  const clear = pathname === '/' && !scrolled && !open;

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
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

  const links = nav.map((item) => (
    <Link
      key={item.href}
      href={item.href}
      onClick={() => setOpen(false)}
      aria-current={pathname === item.href ? 'page' : undefined}
      className="flex min-h-[44px] items-center py-2 text-lg font-medium underline-offset-8 hover:underline aria-[current=page]:underline lg:text-base"
    >
      {item.label}
    </Link>
  ));

  return (
    <header
      className={`sticky top-0 z-40 border-b transition-colors duration-300 ${clear ? 'border-transparent text-white' : 'border-line bg-white text-ink'}`}
    >
      <div className="wrap flex h-[76px] items-center justify-between gap-6">
        <Link href="/" aria-label="NovaCelik home" className="shrink-0">
          <Image src={clear ? '/brand/logo-white.svg' : '/brand/logo.svg'} alt="" width={148} height={48} priority unoptimized />
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-7 lg:flex">
          {links}
        </nav>
        <div className="flex items-center gap-3">
          <Link href="/request-demo" className={`${clear ? 'btn-glass' : 'btn-primary'} hidden sm:inline-flex`}>
            Request a demo
          </Link>
          <button
            ref={toggle}
            type="button"
            className="grid h-12 w-12 place-items-center rounded-lg lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X aria-hidden /> : <Menu aria-hidden />}
          </button>
        </div>
      </div>
      <nav
        id="mobile-menu"
        aria-label="Mobile"
        hidden={!open}
        className="max-h-[calc(100dvh-76px)] overflow-y-auto border-t border-line bg-white lg:hidden"
      >
        <div className="wrap flex flex-col py-4">
          {links}
          <Link
            href="/request-demo"
            onClick={() => setOpen(false)}
            className="btn-primary mt-3 sm:hidden"
          >
            Request a demo
          </Link>
        </div>
      </nav>
    </header>
  );
}
