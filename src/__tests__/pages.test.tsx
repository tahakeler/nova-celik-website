import { fireEvent, render, screen } from '@testing-library/react';
import ContactForm from '@/components/ContactForm';
import Dashboard from '@/components/Dashboard';
import Estimator from '@/components/Estimator';
import HeatStrip from '@/components/HeatStrip';
import NightGap from '@/components/NightGap';
import ServiceExplorer from '@/components/ServiceExplorer';
import ServiceTour from '@/components/ServiceTour';
import SiteHeader from '@/components/SiteHeader';
import { parseLayout } from '@/lib/dashboard';
import { billAt, estimateMessage } from '@/lib/estimate';

jest.mock('next/navigation', () => ({ usePathname: () => '/services' }));

test('header marks the current page and toggles the mobile menu', () => {
  render(<SiteHeader />);
  expect(screen.getByRole('link', { name: 'Services', current: 'page' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Open menu' }));
  expect(screen.getByRole('button', { name: 'Close menu' })).toHaveAttribute('aria-expanded', 'true');
  fireEvent.keyDown(window, { key: 'Escape' });
  expect(screen.getByRole('button', { name: 'Open menu' })).toHaveFocus();
});

test('contact form never claims a message was sent', () => {
  jest.spyOn(console, 'error').mockImplementation(() => {}); // jsdom cannot open mailto:
  render(<ContactForm />);
  fireEvent.change(screen.getByLabelText('Your name'), { target: { value: 'Somchai' } });
  fireEvent.change(screen.getByLabelText('Work email'), { target: { value: 'a@example.com' } });
  fireEvent.change(screen.getByLabelText('Your site and what you need'), { target: { value: 'Hello' } });
  fireEvent.click(screen.getByRole('radio', { name: 'Energy monitoring' }));
  expect(screen.getByRole('radio', { name: 'Energy audit' })).not.toBeChecked();
  fireEvent.click(screen.getByRole('button', { name: 'Open as an email' }));
  expect(screen.getByRole('status')).toHaveTextContent('not sent yet');
});

test('dashboard switches day and measurement', () => {
  render(<Dashboard />);
  fireEvent.click(screen.getByRole('button', { name: '27 May' }));
  fireEvent.click(screen.getByRole('button', { name: 'Voltage' }));
  expect(screen.getByRole('slider')).toHaveAccessibleName(/Voltage on 27 May 2025/);
});

test('night comparison recalculates cost and handles an empty price', () => {
  render(<NightGap />);
  const price = screen.getByLabelText('At');
  const before = screen.getByText(/THB in one morning/).textContent;
  fireEvent.change(price, { target: { value: '8' } });
  expect(screen.getByText(/THB in one morning/).textContent).not.toBe(before);
  fireEvent.change(price, { target: { value: '' } });
  expect(screen.queryByText(/THB in one morning/)).toBeNull();
});

test('savings sliders carry their figures to the contact page', () => {
  render(<Estimator />);
  fireEvent.change(screen.getByLabelText('If you used this much less'), { target: { value: '20' } });
  expect(screen.getByRole('link', { name: 'Ask us if this is realistic' })).toHaveAttribute(
    'href',
    `/contact?bill=${billAt(44)}&cut=20`
  );
});

test('contact message is filled only from sensible figures', () => {
  expect(estimateMessage('100000', '10')).toContain('120,000 THB a year');
  expect(estimateMessage('100000', null)).toBeUndefined();
  expect(estimateMessage('<b>', '10')).toBeUndefined();
  expect(estimateMessage('100000', '400')).toBeUndefined();
});

test('service explorer shows the picked service', () => {
  render(<ServiceExplorer />);
  fireEvent.click(screen.getByRole('button', { name: /HVAC optimization/ }));
  expect(screen.getByRole('img')).toHaveAccessibleName('Sketch: The afternoon cooling peak, reduced');
});

test('four-day strip can be read with the keyboard', () => {
  render(<HeatStrip />);
  const strip = screen.getByRole('slider');
  for (let i = 0; i < 4; i++) fireEvent.keyDown(strip, { key: 'ArrowUp' });
  for (let i = 0; i < 48; i++) fireEvent.keyDown(strip, { key: 'ArrowRight' });
  expect(strip).toHaveAttribute('aria-valuetext', expect.stringMatching(/^26 May, 23:30: \d+ kW$/));
  fireEvent.keyDown(strip, { key: 'ArrowLeft' });
  fireEvent.keyDown(strip, { key: 'ArrowDown' });
  expect(strip).toHaveAttribute('aria-valuetext', expect.stringMatching(/^27 May, 23:00: \d+ kW$/));
});

test('dashboard boxes can be removed, restored in place and moved by keyboard', () => {
  const { container } = render(<Dashboard />);
  const boxes = () => [...container.querySelectorAll<HTMLElement>('[data-flip="panel"]')].map((n) => n.dataset.key);
  const original = boxes();
  fireEvent.click(screen.getByRole('button', { name: 'Edit layout' }));
  fireEvent.click(screen.getByRole('button', { name: 'Remove Highest demand' }));
  expect(boxes()).not.toContain('peak');
  fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
  expect(boxes()).toEqual(original);
  fireEvent.keyDown(screen.getByRole('button', { name: /Move Energy used/ }), { key: 'ArrowRight' });
  expect(boxes().slice(0, 2)).toEqual(['peak', 'energy']);
  fireEvent.click(screen.getByRole('button', { name: 'Reset layout' }));
  expect(boxes()).toEqual(original);
});

test('hours can be sorted by power', () => {
  const { container } = render(<Dashboard />);
  fireEvent.click(screen.getByRole('button', { name: 'Highest first' }));
  const hours = [...container.querySelectorAll('[data-flip="hour"]')];
  expect(hours[0]).not.toHaveTextContent('00:00');
  expect(hours).toHaveLength(24);
});

test('a damaged saved layout is ignored', () => {
  expect(parseLayout('["energy","energy"]')).toBeNull();
  expect(parseLayout('["nope"]')).toBeNull();
  expect(parseLayout('{')).toBeNull();
  expect(parseLayout('["cost","energy"]')).toEqual(['cost', 'energy']);
});

test('services page shows a sketch for every service when 3D is missing', () => {
  render(<ServiceTour />);
  expect(screen.getAllByRole('img')).toHaveLength(6);
  expect(screen.getAllByRole('link', { name: 'Ask about this service' })[1]).toHaveAttribute('href', '/contact?service=hvac');
});
