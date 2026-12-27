import type { ReactNode } from 'react';

export default function PageTitle({ title, children }: { readonly title: string; readonly children?: ReactNode }) {
  return (
    <div className="wrap pb-12 pt-16 md:pb-16 md:pt-24">
      <h1 className="rise max-w-[16ch] text-[clamp(2.6rem,6.4vw,5.8rem)] leading-[1] tracking-[-0.03em]">{title}</h1>
      {children && <div className="rise mt-7 max-w-[56ch] [animation-delay:90ms] text-xl leading-relaxed text-ink-soft">{children}</div>}
    </div>
  );
}
