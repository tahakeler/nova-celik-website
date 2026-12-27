import { fireEvent, render, screen } from '@testing-library/react';
import ContactForm from '@/components/ContactForm';
import Dashboard from '@/components/Dashboard';
import Estimator from '@/components/Estimator';
import HeatStrip from '@/components/HeatStrip';
import NightGap from '@/components/NightGap';
import ServiceExplorer from '@/components/ServiceExplorer';
import SiteHeader from '@/components/SiteHeader';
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
  fireEvent.keyDown(strip, { key: 'ArrowDown' });
  fireEvent.keyDown(strip, { key: 'ArrowRight' });
  expect(strip).toHaveAttribute('aria-valuetext', expect.stringMatching(/^28 May, 07:15: \d+ kW$/));
});
