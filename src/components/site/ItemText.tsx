import React from 'react';

import { parseRichText, RichInline } from '../../richText';
import { ExternalLink } from './ExternalLink';

const renderInline = (nodes: RichInline[]): React.ReactNode[] =>
  nodes.map((node, index) => {
    switch (node.type) {
      case 'text':
        return node.text;
      case 'code':
        return <code key={index}>{node.text}</code>;
      case 'break':
        return <br key={index} />;
      case 'link':
        return (
          <ExternalLink key={index} href={node.href} kind="text">
            {renderInline(node.children)}
          </ExternalLink>
        );
      default:
        return <node.type key={index}>{renderInline(node.children)}</node.type>;
    }
  });

type ItemTextProps = { text: string; isQuote?: boolean; cite?: string };

// The main text of a project or a reading, which can hold old HTML:
// skins/CONTRACT.md, section 3.6.
export const ItemText: React.FC<ItemTextProps> = ({ text, isQuote, cite }) => {
  const blocks = parseRichText(text).map((block, index) => {
    if (block.type === 'pre') return <pre key={index}>{block.text}</pre>;
    const children = renderInline(block.children);
    return block.type === 'heading' ? (
      <p key={index} className="item-subhead">
        <strong>{children}</strong>
      </p>
    ) : (
      <p key={index}>{children}</p>
    );
  });
  if (!blocks.length) return null;
  return isQuote ? (
    <blockquote className="item-text item-quote" cite={cite}>
      {blocks}
    </blockquote>
  ) : (
    <div className="item-text">{blocks}</div>
  );
};
