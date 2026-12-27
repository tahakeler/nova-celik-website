import { fireEvent, render, screen } from '@testing-library/react';
import ContactForm from '@/components/ContactForm';
import Dashboard from '@/components/Dashboard';
import NightGap from '@/components/NightGap';
import SiteHeader from '@/components/SiteHeader';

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
