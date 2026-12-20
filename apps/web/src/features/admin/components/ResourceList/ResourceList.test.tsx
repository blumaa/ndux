import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderAdmin } from '@/test-utils/admin';
import { faqs } from '../../resources/configs';
import { ResourceList } from './ResourceList';

const api = vi.hoisted(() => ({ reorder: vi.fn(), remove: vi.fn(async () => undefined) }));
vi.mock('../../api/resources', () => ({
  useReorder: () => ({ mutate: api.reorder, isPending: false, isError: false }),
  useRemoveRow: () => ({ mutateAsync: api.remove }),
}));

const rows = [
  { id: 'a', question: { en: 'First?' } },
  { id: 'b', question: { en: 'Second?' } },
  { id: 'c', question: { en: 'Third?' } },
];

function renderList() {
  return renderAdmin(<ResourceList config={faqs} rows={rows} basePath="/admin/content/faqs" />);
}

describe('ResourceList', () => {
  beforeEach(() => vi.clearAllMocks());

  it('links each row to its edit page and Add to new', () => {
    renderList();
    expect(screen.getByRole('link', { name: 'Edit: Second?' })).toHaveAttribute('href', '/admin/content/faqs/b');
    expect(screen.getByRole('link', { name: 'Add' })).toHaveAttribute('href', '/admin/content/faqs/new');
  });

  it('moves a row down by sending the new key order', async () => {
    renderList();
    await userEvent.click(screen.getByRole('button', { name: 'Move down: First?' }));
    expect(api.reorder).toHaveBeenCalledWith(['b', 'a', 'c']);
  });

  it('disables moving past the edges', () => {
    renderList();
    expect(screen.getByRole('button', { name: 'Move up: First?' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Move down: Third?' })).toBeDisabled();
  });

  it('deletes only after confirming', async () => {
    renderList();
    await userEvent.click(screen.getByRole('button', { name: 'Delete: Third?' }));
    expect(api.remove).not.toHaveBeenCalled();
    const dialog = await screen.findByRole('alertdialog');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));
    expect(api.remove).toHaveBeenCalledWith('c');
  });
});
