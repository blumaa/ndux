import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { RichText } from './RichText';
import { prepareHtml } from './sanitize';

describe('prepareHtml', () => {
  it('strips scripts and handlers', () => {
    const out = prepareHtml('<p onclick="x()">hi<script>alert(1)</script><img src=x onerror="y()"></p>', 'en');
    expect(out).not.toMatch(/script|onclick|onerror/);
    expect(out).toContain('hi');
  });

  it('prefixes internal links with the language', () => {
    expect(prepareHtml('<a href="/contact">c</a>', 'es')).toContain('href="/es/contact"');
    expect(prepareHtml('<a href="/en/faqs">f</a>', 'es')).toContain('href="/en/faqs"');
  });

  it('opens external links in a new tab without opener', () => {
    const out = prepareHtml('<a href="https://x.test">x</a>', 'en');
    expect(out).toContain('target="_blank"');
    expect(out).toContain('rel="noopener noreferrer"');
  });

  it('drops javascript: urls', () => {
    expect(prepareHtml('<a href="javascript:alert(1)">x</a>', 'en')).not.toContain('javascript');
  });
});

describe('RichText', () => {
  it('routes internal links client-side', async () => {
    const router = createMemoryRouter(
      [
        { path: '/en', element: <RichText html='<p><a href="/contact">Contact</a></p>' /> },
        { path: '/en/contact', element: <h1>Contact page</h1> },
      ],
      { initialEntries: ['/en'] },
    );
    render(<RouterProvider router={router} />);
    await userEvent.click(screen.getByRole('link', { name: 'Contact' }));
    expect(await screen.findByRole('heading', { name: 'Contact page' })).toBeInTheDocument();
  });
});
