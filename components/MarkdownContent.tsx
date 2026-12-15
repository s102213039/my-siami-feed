import React from 'react';

interface MarkdownContentProps {
  source: string;
}

type Block =
  | { type: 'heading'; level: 2 | 3; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'list'; ordered: boolean; items: string[] }
  | { type: 'quote'; text: string };

function parseBlocks(source: string): Block[] {
  const lines = source.replace(/\r\n/g, '\n').split('\n');
  const blocks: Block[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];
    if (line === undefined) break;

    if (!line.trim()) {
      index += 1;
      continue;
    }

    const heading = /^(#{2,3})\s+(.+)$/.exec(line);
    if (heading && heading[1] && heading[2]) {
      blocks.push({
        type: 'heading',
        level: heading[1].length === 2 ? 2 : 3,
        text: heading[2].trim(),
      });
      index += 1;
      continue;
    }

    if (line.startsWith('> ')) {
      const quote: string[] = [];
      while (index < lines.length) {
        const current = lines[index];
        if (!current || !current.startsWith('> ')) break;
        quote.push(current.slice(2).trim());
        index += 1;
      }
      blocks.push({ type: 'quote', text: quote.join(' ') });
      continue;
    }

    if (/^[-*] /.test(line)) {
      const items: string[] = [];
      while (index < lines.length) {
        const current = lines[index];
        if (!current || !/^[-*] /.test(current)) break;
        items.push(current.slice(2).trim());
        index += 1;
      }
      blocks.push({ type: 'list', ordered: false, items });
      continue;
    }

    if (/^\d+\. /.test(line)) {
      const items: string[] = [];
      while (index < lines.length) {
        const current = lines[index];
        if (!current || !/^\d+\. /.test(current)) break;
        items.push(current.replace(/^\d+\. /, '').trim());
        index += 1;
      }
      blocks.push({ type: 'list', ordered: true, items });
      continue;
    }

    const paragraph: string[] = [];
    while (index < lines.length) {
      const current = lines[index];
      if (!current || !current.trim() || /^(#{2,3}\s|[-*] |\d+\. |> )/.test(current)) break;
      paragraph.push(current.trim());
      index += 1;
    }
    blocks.push({ type: 'paragraph', text: paragraph.join(' ') });
  }

  return blocks;
}

function safeHttpUrl(value: string) {
  try {
    const url = new URL(value);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    return url.toString();
  } catch {
    return null;
  }
}

function renderInline(text: string, keyPrefix: string) {
  const nodes: React.ReactNode[] = [];
  const pattern = /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)|\*\*([^*]+)\*\*|`([^`]+)`/g;
  let lastIndex = 0;
  let match = pattern.exec(text);
  let part = 0;

  while (match) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    if (match[1] && match[2]) {
      const href = safeHttpUrl(match[2]);
      nodes.push(
        href ? (
          <a
            key={`${keyPrefix}-link-${part}`}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#ff7447] underline underline-offset-2 hover:text-[#ff8b63]"
          >
            {match[1]}
          </a>
        ) : (
          match[1]
        )
      );
    } else if (match[3]) {
      nodes.push(
        <strong key={`${keyPrefix}-strong-${part}`} className="font-semibold text-zinc-100">
          {match[3]}
        </strong>
      );
    } else if (match[4]) {
      nodes.push(
        <code
          key={`${keyPrefix}-code-${part}`}
          className="rounded bg-[#0d0a09] px-1 py-0.5 text-[0.85em] text-[#ffb199]"
        >
          {match[4]}
        </code>
      );
    }

    lastIndex = match.index + match[0].length;
    part += 1;
    match = pattern.exec(text);
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

export default function MarkdownContent({ source }: MarkdownContentProps) {
  const blocks = parseBlocks(source);

  return (
    <div className="space-y-3 text-sm leading-7 text-zinc-300">
      {blocks.map((block, index) => {
        const key = `md-${index}`;

        if (block.type === 'heading') {
          const className = block.level === 2
            ? 'text-base font-semibold text-zinc-50'
            : 'text-sm font-semibold text-zinc-100';
          return React.createElement(
            block.level === 2 ? 'h4' : 'h5',
            { key, className },
            renderInline(block.text, key)
          );
        }

        if (block.type === 'list') {
          const ListTag = block.ordered ? 'ol' : 'ul';
          return (
            <ListTag
              key={key}
              className={`space-y-1 pl-5 ${block.ordered ? 'list-decimal' : 'list-disc'}`}
            >
              {block.items.map((item, itemIndex) => (
                <li key={`${key}-${itemIndex}`}>{renderInline(item, `${key}-${itemIndex}`)}</li>
              ))}
            </ListTag>
          );
        }

        if (block.type === 'quote') {
          return (
            <blockquote
              key={key}
              className="border-l-2 border-[#ff7447]/50 pl-3 text-zinc-400"
            >
              {renderInline(block.text, key)}
            </blockquote>
          );
        }

        return <p key={key}>{renderInline(block.text, key)}</p>;
      })}
    </div>
  );
}
