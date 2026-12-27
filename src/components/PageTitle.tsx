import type { ReactNode } from 'react';

export default function PageTitle({ title, children }: { readonly title: string; readonly children?: ReactNode }) {
  return (
    <div className="wrap pb-12 pt-16 md:pb-16 md:pt-24">
      <h1 className="max-w-[18ch]">{title}</h1>
      {children && <div className="mt-6 max-w-[60ch] text-xl leading-relaxed text-ink-soft">{children}</div>}
    </div>
  );
}
