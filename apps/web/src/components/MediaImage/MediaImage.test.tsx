import { render, screen } from '@testing-library/react';
import { MediaImage } from './MediaImage';

describe('MediaImage', () => {
  it('lazy by default, with srcset from storage', () => {
    render(<MediaImage path="site/a.jpg" alt="A flower" />);
    const img = screen.getByRole('img', { name: 'A flower' });
    expect(img).toHaveAttribute('loading', 'lazy');
    expect(img.getAttribute('srcset')).toMatch(/a-640\.jpg 640w, .*a\.jpg 2048w/);
  });
  it('eager + high priority above the fold', () => {
    render(<MediaImage path="site/a.jpg" alt="" priority />);
    const img = document.querySelector('img')!;
    expect(img).toHaveAttribute('loading', 'eager');
    expect(img).toHaveAttribute('fetchpriority', 'high');
  });
  it('renders nothing without a path', () => {
    const { container } = render(<MediaImage path="" alt="x" />);
    expect(container).toBeEmptyDOMElement();
  });
});
