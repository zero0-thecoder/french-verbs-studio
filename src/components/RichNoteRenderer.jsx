import React from 'react';

// Declarative inline parser for **bold** and *italic* without raw HTML injection
function renderInline(text, keyPrefix) {
  const parts = [];
  const regex = /(\*\*[^*]+\*\*|\*[^*]+\*)/g;
  let lastIndex = 0;
  let match;
  let idx = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(
        <React.Fragment key={`${keyPrefix}-t-${idx++}`}>
          {text.slice(lastIndex, match.index)}
        </React.Fragment>
      );
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <strong key={`${keyPrefix}-b-${idx++}`} className="font-semibold text-ink">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      parts.push(
        <em key={`${keyPrefix}-i-${idx++}`} className="italic text-royal-dark">
          {token.slice(1, -1)}
        </em>
      );
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(
      <React.Fragment key={`${keyPrefix}-e-${idx++}`}>
        {text.slice(lastIndex)}
      </React.Fragment>
    );
  }
  return parts;
}

export function RichNoteRenderer({ content }) {
  if (!content || !content.trim()) {
    return <p className="text-sm text-ink-muted italic">No written notes added yet.</p>;
  }

  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks = [];
  let listItems = [];
  let paragraphLines = [];

  const flushParagraph = (key) => {
    if (paragraphLines.length === 0) return;
    const text = paragraphLines.join(' ').trim();
    if (text) {
      blocks.push(
        <p key={`p-${key}`} className="text-[15px] leading-[1.7] text-ink max-w-[70ch]">
          {renderInline(text, `p-${key}`)}
        </p>
      );
    }
    paragraphLines = [];
  };

  const flushList = (key) => {
    if (listItems.length === 0) return;
    blocks.push(
      <ul key={`ul-${key}`} className="space-y-2 pl-5 list-disc marker:text-crimson text-[15px] leading-[1.65] text-ink max-w-[70ch]">
        {listItems.map((item, i) => (
          <li key={`li-${key}-${i}`}>{renderInline(item, `li-${key}-${i}`)}</li>
        ))}
      </ul>
    );
    listItems = [];
  };

  lines.forEach((rawLine, index) => {
    const line = rawLine.trim();
    if (!line) {
      flushParagraph(index);
      flushList(index);
      return;
    }

    if (line.startsWith('### ')) {
      flushParagraph(index);
      flushList(index);
      blocks.push(
        <h4
          key={`h4-${index}`}
          className="font-sans text-base font-semibold text-royal pt-3"
        >
          {line.slice(4)}
        </h4>
      );
      return;
    }

    if (line.startsWith('## ')) {
      flushParagraph(index);
      flushList(index);
      blocks.push(
        <h3
          key={`h3-${index}`}
          className="font-display text-xl font-semibold text-royal pt-5 border-t border-sand first:border-t-0 first:pt-0"
        >
          {line.slice(3)}
        </h3>
      );
      return;
    }

    if (line.startsWith('- ') || line.startsWith('• ')) {
      flushParagraph(index);
      listItems.push(line.slice(2).trim());
      return;
    }

    if (line.startsWith('> ')) {
      flushParagraph(index);
      flushList(index);
      blocks.push(
        <blockquote
          key={`q-${index}`}
          className="bg-cream-soft border border-sand rounded-lg px-4 py-3 text-[15px] text-ink italic max-w-[70ch]"
        >
          {renderInline(line.slice(2).trim(), `q-${index}`)}
        </blockquote>
      );
      return;
    }

    flushList(index);
    paragraphLines.push(line);
  });

  flushParagraph('end');
  flushList('end');

  return <div className="space-y-4">{blocks}</div>;
}
