'use client';

import { useCallback, useEffect, useMemo, useRef } from 'react';
import { normalizePastedHtml } from '@/utils/pasteHtml';
import { Node, mergeAttributes } from '@tiptap/core';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Link from '@tiptap/extension-link';
import Underline from '@tiptap/extension-underline';
import TextAlign from '@tiptap/extension-text-align';
import { TextStyle } from '@tiptap/extension-text-style';
import Highlight from '@tiptap/extension-highlight';
import Subscript from '@tiptap/extension-subscript';
import Superscript from '@tiptap/extension-superscript';
import { Table } from '@tiptap/extension-table';
import TableRow from '@tiptap/extension-table-row';
import TableCell from '@tiptap/extension-table-cell';
import TableHeader from '@tiptap/extension-table-header';
import {
  IconBold,
  IconItalic,
  IconStrikethrough,
  IconUnderline,
  IconList,
  IconListNumbers,
  IconLink,
  IconLinkOff,
  IconH2,
  IconH3,
  IconH4,
  IconClearFormatting,
  IconBlockquote,
  IconCode,
  IconSeparator,
  IconArrowBackUp,
  IconArrowForwardUp,
  IconPhoto,
  IconHighlight,
  IconAlignLeft,
  IconAlignCenter,
  IconAlignRight,
  IconAlignJustified,
  IconLetterT,
  IconSubscript,
  IconSuperscript,
  IconTable,
  IconRowInsertTop,
  IconColumnInsertRight,
  IconTableOff,
  IconIndentIncrease,
  IconIndentDecrease,
} from '@tabler/icons-react';

/** Block images for extended editor (blog long description). */
const BlogImage = Node.create({
  name: 'image',
  group: 'block',
  atom: true,
  draggable: true,
  addAttributes() {
    return {
      src: { default: null },
      alt: { default: '' },
      title: { default: null },
    };
  },
  parseHTML() {
    return [{ tag: 'img[src]' }];
  },
  renderHTML({ HTMLAttributes }) {
    return ['img', mergeAttributes(HTMLAttributes, { class: 'max-w-full rounded-lg' })];
  },
  addCommands() {
    return {
      setImage:
        (options) =>
        ({ commands }) =>
          commands.insertContent({
            type: this.name,
            attrs: options,
          }),
    };
  },
});

/** Nothing meaningful to render — treat as empty so `required` still works. */
function isEmptyHtml(html) {
  return !html || html === '<p></p>' || html.replace(/<[^>]*>/g, '').trim() === '';
}

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function ToolbarButton({ onClick, active, disabled, label, children }) {
  return (
    <button
      type="button"
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      aria-pressed={Boolean(active)}
      className={`flex h-7 w-7 items-center justify-center rounded-md transition disabled:cursor-not-allowed disabled:opacity-40 ${
        active ? 'bg-primary/10 text-primary' : 'text-gray-500 hover:bg-gray-100 hover:text-gray-800'
      }`}
    >
      {children}
    </button>
  );
}

function ToolbarDivider() {
  return <span className="mx-1 h-4 w-px bg-gray-200" />;
}

function buildExtensions(variant) {
  const isExtended = variant === 'extended';

  const extensions = [
    StarterKit.configure({
      heading: { levels: isExtended ? [2, 3, 4] : [2, 3] },
      link: false,
    }),
    Link.configure(
      isExtended
        ? {
            openOnClick: false,
            autolink: true,
            HTMLAttributes: { rel: 'noopener noreferrer', target: '_blank' },
          }
        : { openOnClick: false, autolink: true },
    ),
  ];

  if (isExtended) {
    extensions.push(
      Underline,
      TextStyle,
      Highlight.configure({ multicolor: false }),
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      Subscript,
      Superscript,
      Table.configure({ resizable: true }),
      TableRow,
      TableHeader,
      TableCell,
      BlogImage,
    );
  }

  return extensions;
}

function DefaultToolbar({ editor, setLink }) {
  return (
    <>
      <ToolbarButton
        label="Bold"
        active={editor.isActive('bold')}
        onClick={() => editor.chain().focus().toggleBold().run()}
      >
        <IconBold className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton
        label="Italic"
        active={editor.isActive('italic')}
        onClick={() => editor.chain().focus().toggleItalic().run()}
      >
        <IconItalic className="h-4 w-4" />
      </ToolbarButton>

      <ToolbarDivider />

      <ToolbarButton
        label="Heading"
        active={editor.isActive('heading', { level: 2 })}
        onClick={() => {
          editor.chain().focus().setHeading({ level: 2 }).run();
        }}
      >
        <IconH2 className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton
        label="Subheading"
        active={editor.isActive('heading', { level: 3 })}
        onClick={() => {
          editor.chain().focus().setHeading({ level: 3 }).run();
        }}
      >
        <IconH3 className="h-4 w-4" />
      </ToolbarButton>

      <ToolbarDivider />

      <ToolbarButton
        label="Bullet list"
        active={editor.isActive('bulletList')}
        onClick={() => editor.chain().focus().toggleBulletList().run()}
      >
        <IconList className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton
        label="Numbered list"
        active={editor.isActive('orderedList')}
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
      >
        <IconListNumbers className="h-4 w-4" />
      </ToolbarButton>

      <ToolbarDivider />

      <ToolbarButton label="Add link" active={editor.isActive('link')} onClick={setLink}>
        <IconLink className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton
        label="Remove link"
        disabled={!editor.isActive('link')}
        onClick={() => editor.chain().focus().unsetLink().run()}
      >
        <IconLinkOff className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton
        label="Clear formatting"
        onClick={() => editor.chain().focus().unsetAllMarks().clearNodes().run()}
      >
        <IconClearFormatting className="h-4 w-4" />
      </ToolbarButton>
    </>
  );
}

function ExtendedToolbar({ editor, setLink, insertImage }) {
  return (
    <>
      <ToolbarButton
        label="Undo"
        disabled={!editor.can().undo()}
        onClick={() => editor.chain().focus().undo().run()}
      >
        <IconArrowBackUp className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton
        label="Redo"
        disabled={!editor.can().redo()}
        onClick={() => editor.chain().focus().redo().run()}
      >
        <IconArrowForwardUp className="h-4 w-4" />
      </ToolbarButton>

      <ToolbarDivider />

      <ToolbarButton
        label="Bold"
        active={editor.isActive('bold')}
        onClick={() => editor.chain().focus().toggleBold().run()}
      >
        <IconBold className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton
        label="Italic"
        active={editor.isActive('italic')}
        onClick={() => editor.chain().focus().toggleItalic().run()}
      >
        <IconItalic className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton
        label="Strikethrough"
        active={editor.isActive('strike')}
        onClick={() => editor.chain().focus().toggleStrike().run()}
      >
        <IconStrikethrough className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton
        label="Underline"
        active={editor.isActive('underline')}
        onClick={() => editor.chain().focus().toggleUnderline().run()}
      >
        <IconUnderline className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton
        label="Highlight"
        active={editor.isActive('highlight')}
        onClick={() => editor.chain().focus().toggleHighlight().run()}
      >
        <IconHighlight className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton
        label="Subscript"
        active={editor.isActive('subscript')}
        onClick={() => editor.chain().focus().toggleSubscript().run()}
      >
        <IconSubscript className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton
        label="Superscript"
        active={editor.isActive('superscript')}
        onClick={() => editor.chain().focus().toggleSuperscript().run()}
      >
        <IconSuperscript className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton
        label="Inline code"
        active={editor.isActive('code')}
        onClick={() => editor.chain().focus().toggleCode().run()}
      >
        <IconCode className="h-4 w-4" />
      </ToolbarButton>

      <ToolbarDivider />

      <ToolbarButton
        label="Paragraph"
        active={editor.isActive('paragraph')}
        onClick={() => editor.chain().focus().setParagraph().run()}
      >
        <IconLetterT className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton
        label="Heading 2"
        active={editor.isActive('heading', { level: 2 })}
        onClick={() => editor.chain().focus().setHeading({ level: 2 }).run()}
      >
        <IconH2 className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton
        label="Heading 3"
        active={editor.isActive('heading', { level: 3 })}
        onClick={() => editor.chain().focus().setHeading({ level: 3 }).run()}
      >
        <IconH3 className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton
        label="Heading 4"
        active={editor.isActive('heading', { level: 4 })}
        onClick={() => editor.chain().focus().setHeading({ level: 4 }).run()}
      >
        <IconH4 className="h-4 w-4" />
      </ToolbarButton>

      <ToolbarDivider />

      <ToolbarButton
        label="Bullet list"
        active={editor.isActive('bulletList')}
        onClick={() => editor.chain().focus().toggleBulletList().run()}
      >
        <IconList className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton
        label="Numbered list"
        active={editor.isActive('orderedList')}
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
      >
        <IconListNumbers className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton
        label="Blockquote"
        active={editor.isActive('blockquote')}
        onClick={() => editor.chain().focus().toggleBlockquote().run()}
      >
        <IconBlockquote className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton
        label="Code block"
        active={editor.isActive('codeBlock')}
        onClick={() => editor.chain().focus().toggleCodeBlock().run()}
      >
        <IconCode className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton
        label="Horizontal rule"
        onClick={() => editor.chain().focus().setHorizontalRule().run()}
      >
        <IconSeparator className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton
        label="Indent list item"
        onClick={() => editor.chain().focus().sinkListItem('listItem').run()}
      >
        <IconIndentIncrease className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton
        label="Outdent list item"
        onClick={() => editor.chain().focus().liftListItem('listItem').run()}
      >
        <IconIndentDecrease className="h-4 w-4" />
      </ToolbarButton>

      <ToolbarDivider />

      <ToolbarButton
        label="Align left"
        active={editor.isActive({ textAlign: 'left' })}
        onClick={() => editor.chain().focus().setTextAlign('left').run()}
      >
        <IconAlignLeft className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton
        label="Align center"
        active={editor.isActive({ textAlign: 'center' })}
        onClick={() => editor.chain().focus().setTextAlign('center').run()}
      >
        <IconAlignCenter className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton
        label="Align right"
        active={editor.isActive({ textAlign: 'right' })}
        onClick={() => editor.chain().focus().setTextAlign('right').run()}
      >
        <IconAlignRight className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton
        label="Justify"
        active={editor.isActive({ textAlign: 'justify' })}
        onClick={() => editor.chain().focus().setTextAlign('justify').run()}
      >
        <IconAlignJustified className="h-4 w-4" />
      </ToolbarButton>

      <ToolbarDivider />

      <ToolbarButton
        label="Insert table"
        onClick={() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}
      >
        <IconTable className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton
        label="Add row"
        onClick={() => editor.chain().focus().addRowAfter().run()}
      >
        <IconRowInsertTop className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton
        label="Add column"
        onClick={() => editor.chain().focus().addColumnAfter().run()}
      >
        <IconColumnInsertRight className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton
        label="Delete table"
        onClick={() => editor.chain().focus().deleteTable().run()}
      >
        <IconTableOff className="h-4 w-4" />
      </ToolbarButton>

      <ToolbarDivider />

      <ToolbarButton label="Add link" active={editor.isActive('link')} onClick={setLink}>
        <IconLink className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton
        label="Remove link"
        disabled={!editor.isActive('link')}
        onClick={() => editor.chain().focus().unsetLink().run()}
      >
        <IconLinkOff className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton label="Insert image" onClick={insertImage}>
        <IconPhoto className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton
        label="Clear formatting"
        onClick={() => editor.chain().focus().unsetAllMarks().clearNodes().run()}
      >
        <IconClearFormatting className="h-4 w-4" />
      </ToolbarButton>
    </>
  );
}

/**
 * HTML editor for fields that accept markup.
 *
 * `variant="default"` — tour fields (unchanged toolbar).
 * `variant="extended"` — long-form content (e.g. blog body).
 */
export default function RichTextEditor({
  value = '',
  onChange,
  placeholder = '',
  required = false,
  minHeight = 160,
  className = '',
  variant = 'default',
}) {
  const extensions = useMemo(() => buildExtensions(variant), [variant]);
  const syncingFromParentRef = useRef(false);

  const editor = useEditor({
    immediatelyRender: false,
    extensions,
    content: value || '',
    editorProps: {
      attributes: {
        class: 'html-content tiptap-editor focus:outline-none',
        style: `min-height:${minHeight}px`,
      },
      transformPastedHTML(html) {
        return normalizePastedHtml(html);
      },
      handlePaste(view, event) {
        const clipboard = event.clipboardData;
        if (!clipboard) return false;

        const html = clipboard.getData('text/html');
        if (html?.trim()) {
          event.preventDefault();
          const cleaned = normalizePastedHtml(html);
          view.pasteHTML(cleaned);
          return true;
        }

        const text = clipboard.getData('text/plain');
        if (text?.includes('\n')) {
          event.preventDefault();
          const blocks = text
            .replace(/\r\n/g, '\n')
            .split(/\n{2,}/)
            .map((block) => block.trim())
            .filter(Boolean)
            .map((block) => {
              const lines = block.split('\n').map((line) => line.trim()).filter(Boolean);
              if (lines.length === 1) return `<p>${escapeHtml(lines[0])}</p>`;
              return `<ul>${lines.map((line) => `<li>${escapeHtml(line)}</li>`).join('')}</ul>`;
            })
            .join('');
          view.pasteHTML(blocks || `<p>${escapeHtml(text.trim())}</p>`);
          return true;
        }

        return false;
      },
    },
    onUpdate: ({ editor: instance }) => {
      if (syncingFromParentRef.current) return;
      const html = instance.getHTML();
      onChange(isEmptyHtml(html) ? '' : html);
    },
  });

  useEffect(() => {
    if (!editor) return;

    const incoming = value || '';
    const current = editor.getHTML();

    if (incoming === current || (isEmptyHtml(incoming) && isEmptyHtml(current))) {
      return;
    }

    if (!editor.isFocused) {
      syncingFromParentRef.current = true;
      editor.commands.setContent(incoming, { emitUpdate: false });
      syncingFromParentRef.current = false;
    }
  }, [editor, value]);

  const setLink = useCallback(() => {
    if (!editor) return;

    const previous = editor.getAttributes('link').href ?? '';
    const url = window.prompt('Link URL', previous);

    if (url === null) return;

    if (url === '') {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      return;
    }

    editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
  }, [editor]);

  const insertImage = useCallback(() => {
    if (!editor) return;

    const url = window.prompt('Image URL');
    if (!url?.trim()) return;

    if (editor.commands.setImage) {
      editor.chain().focus().setImage({ src: url.trim(), alt: '' }).run();
    } else {
      editor.chain().focus().insertContent(`<img src="${url.trim()}" alt="" />`).run();
    }
  }, [editor]);

  if (!editor) {
    return (
      <div
        className={`rounded-xl border border-gray-200 bg-gray-50/60 ${className}`}
        style={{ minHeight: minHeight + 38 }}
      />
    );
  }

  const isExtended = variant === 'extended';

  return (
    <div
      className={`overflow-hidden rounded-xl border border-gray-200 transition focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/10 ${className}`}
    >
      <div className="flex flex-wrap items-center gap-0.5 border-b border-gray-100 bg-gray-50/70 px-2 py-1.5">
        {isExtended ? (
          <ExtendedToolbar editor={editor} setLink={setLink} insertImage={insertImage} />
        ) : (
          <DefaultToolbar editor={editor} setLink={setLink} />
        )}
      </div>

      <div className="relative bg-white px-3.5 py-2.5 text-sm text-gray-900">
        {isEmptyHtml(value) && (
          <p className="pointer-events-none absolute left-3.5 top-2.5 text-sm text-gray-400">
            {placeholder}
          </p>
        )}
        <EditorContent editor={editor} />
      </div>

      {required && (
        <input
          tabIndex={-1}
          required
          value={isEmptyHtml(value) ? '' : 'filled'}
          onChange={() => {}}
          aria-hidden="true"
          className="sr-only h-0 w-0 border-0 p-0"
          style={{ position: 'absolute', opacity: 0 }}
        />
      )}
    </div>
  );
}
