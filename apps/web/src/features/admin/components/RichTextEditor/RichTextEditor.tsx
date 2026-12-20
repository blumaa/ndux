import { EditorContent, useEditor, useEditorState } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { useTranslation } from 'react-i18next';
import { cx } from '@mond-design-system/react';
import { Bold, Heading3, Italic, Link, List, ListOrdered } from 'lucide-react';
// ProseMirror base CSS as static files: CSP style-src 'self' blocks Tiptap's runtime <style> (injectCSS off).
import 'prosemirror-view/style/prosemirror.css';
import 'prosemirror-gapcursor/style/gapcursor.css';
import styles from './RichTextEditor.module.css';

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  /** Names the editable region (no <label for> on contenteditable). */
  label: string;
  lang: 'en' | 'es';
}

/* Tiptap 3. Output = HTML; public RichText sanitizes with DOMPurify on render, so the editor is not the guard.
   Toolbar limited to what RichText allows: bold, italic, h3, lists, links. */
export function RichTextEditor({ value, onChange, label, lang }: RichTextEditorProps) {
  const { t } = useTranslation();
  const editor = useEditor({
    immediatelyRender: false,
    injectCSS: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [3] },
        link: { openOnClick: false, enableClickSelection: true },
        code: false,
        codeBlock: false,
        horizontalRule: false,
        strike: false,
      }),
    ],
    content: value,
    editorProps: { attributes: { 'aria-label': label, 'aria-multiline': 'true', role: 'textbox', lang, class: styles.content ?? '' } },
    onUpdate: ({ editor: e }) => onChange(e.getHTML()),
  });

  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e?.isActive('bold') ?? false,
      italic: e?.isActive('italic') ?? false,
      heading: e?.isActive('heading', { level: 3 }) ?? false,
      bullets: e?.isActive('bulletList') ?? false,
      numbers: e?.isActive('orderedList') ?? false,
      link: e?.isActive('link') ?? false,
    }),
  });

  function setLink() {
    if (!editor) return;
    const current = editor.getAttributes('link').href as string | undefined;
    const href = window.prompt(t('admin.rich.linkPrompt'), current ?? 'https://');
    if (href === null) return;
    const chain = editor.chain().focus().extendMarkRange('link');
    if (href.trim() === '') chain.unsetLink().run();
    else chain.setLink({ href: href.trim() }).run();
  }

  const tools = [
    { key: 'bold', label: t('admin.rich.bold'), Glyph: Bold, run: () => editor?.chain().focus().toggleBold().run() },
    { key: 'italic', label: t('admin.rich.italic'), Glyph: Italic, run: () => editor?.chain().focus().toggleItalic().run() },
    { key: 'heading', label: t('admin.rich.heading'), Glyph: Heading3, run: () => editor?.chain().focus().toggleHeading({ level: 3 }).run() },
    { key: 'bullets', label: t('admin.rich.bullets'), Glyph: List, run: () => editor?.chain().focus().toggleBulletList().run() },
    { key: 'numbers', label: t('admin.rich.numbers'), Glyph: ListOrdered, run: () => editor?.chain().focus().toggleOrderedList().run() },
    { key: 'link', label: t('admin.rich.link'), Glyph: Link, run: setLink },
  ] as const;

  return (
    <div className={styles.frame}>
      <div role="toolbar" aria-label={t('admin.rich.toolbar')} className={styles.toolbar}>
        {tools.map((tool) => (
          <button
            key={tool.key}
            type="button"
            aria-label={tool.label}
            aria-pressed={state?.[tool.key] ?? false}
            className={cx(styles.tool, state?.[tool.key] && styles.active)}
            onClick={tool.run}
          >
            <tool.Glyph aria-hidden="true" size={16} />
          </button>
        ))}
      </div>
      <EditorContent editor={editor} />
    </div>
  );
}
