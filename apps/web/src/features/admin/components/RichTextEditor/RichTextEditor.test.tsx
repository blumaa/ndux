import { screen } from '@testing-library/react';
import { renderAdmin } from '@/test-utils/admin';
import { RichTextEditor } from './RichTextEditor';

describe('RichTextEditor', () => {
  it('renders a labelled editable region with the value', async () => {
    renderAdmin(<RichTextEditor value="<p>Hello</p>" onChange={() => undefined} label="Body (English)" lang="en" />);
    expect(await screen.findByRole('textbox', { name: 'Body (English)' })).toHaveTextContent('Hello');
  });

  // CSP style-src 'self' blocks runtime <style> tags in prod; base CSS ships as static files instead.
  it('injects no <style> element', async () => {
    renderAdmin(<RichTextEditor value="<p>Hi</p>" onChange={() => undefined} label="Body" lang="en" />);
    await screen.findByRole('textbox', { name: 'Body' });
    expect(document.head.querySelector('style[data-tiptap-style]')).toBeNull();
  });
});
