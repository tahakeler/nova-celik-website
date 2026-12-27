'use client';

import { useState, type FormEvent } from 'react';
import { company } from '@/lib/company';

const subjects = ['Request a demo', 'Energy audit', 'Energy monitoring', 'Efficiency Academy', 'Something else'];

type Props = { readonly defaultSubject?: string; readonly defaultMessage?: string };

export default function ContactForm({ defaultSubject = 'Energy audit', defaultMessage }: Props) {
  const [message, setMessage] = useState<{ subject: string; body: string } | null>(null);
  const [copied, setCopied] = useState<'yes' | 'failed' | null>(null);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const value = (name: string) => String(data.get(name) ?? '').trim();
    const details = [
      ['Name', value('name')],
      ['Email', value('email')],
      ['Phone', value('phone')],
      ['Company', value('company')],
    ]
      .filter(([, v]) => v)
      .map(([k, v]) => `${k}: ${v}`);
    const next = {
      subject: `${value('subject')}: ${value('company') || value('name')}`,
      body: `${value('message')}\n\n${details.join('\n')}`,
    };
    setMessage(next);
    setCopied(null);
    window.location.href = `mailto:${company.email}?subject=${encodeURIComponent(next.subject)}&body=${encodeURIComponent(next.body)}`;
  };

  const copy = async () => {
    if (!message) return;
    try {
      await navigator.clipboard.writeText(`${message.subject}\n\n${message.body}`);
      setCopied('yes');
    } catch {
      setCopied('failed');
    }
  };

  const text = 'mb-1.5 block font-medium';
  return (
    <form onSubmit={submit} className="grid gap-5 sm:grid-cols-2">
      <div>
        <label htmlFor="name" className={text}>Your name</label>
        <input id="name" name="name" required autoComplete="name" className="field" />
      </div>
      <div>
        <label htmlFor="email" className={text}>Work email</label>
        <input id="email" name="email" type="email" required autoComplete="email" className="field" />
      </div>
      <div>
        <label htmlFor="company" className={text}>Company (optional)</label>
        <input id="company" name="company" autoComplete="organization" className="field" />
      </div>
      <div>
        <label htmlFor="phone" className={text}>Phone (optional)</label>
        <input id="phone" name="phone" type="tel" autoComplete="tel" className="field" />
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="subject" className={text}>What is it about?</label>
        <select id="subject" name="subject" defaultValue={defaultSubject} className="field">
          {subjects.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="message" className={text}>Your site and what you need</label>
        <textarea
          id="message"
          name="message"
          required
          rows={defaultMessage ? 7 : 5}
          defaultValue={defaultMessage}
          className="field"
          placeholder="For example: a food factory in Rayong that wants to cut its cooling costs"
        />
      </div>
      <div className="sm:col-span-2">
        <button type="submit" className="btn-primary w-full sm:w-auto">Open as an email</button>
        <p className="mt-3 text-[15px] text-ink-soft">
          This opens your email app with the message filled in. You send it from there.
        </p>
      </div>
      <div role="status" className="sm:col-span-2">
        {message && (
          <div className="rounded-xl bg-cobalt-pale p-5">
            <p>
              Your message is ready, but not sent yet. If your email app didn’t open, copy the
              message and send it to <strong className="break-words">{company.email}</strong>.
            </p>
            <button type="button" onClick={copy} className="btn-line mt-4">
              Copy the message
            </button>
            {copied === 'yes' && <span className="ml-4">Copied.</span>}
            {copied === 'failed' && (
              <pre className="mt-4 whitespace-pre-wrap rounded-lg bg-white p-4 font-sans text-base">
                {message.subject}
                {'\n\n'}
                {message.body}
              </pre>
            )}
          </div>
        )}
      </div>
    </form>
  );
}
