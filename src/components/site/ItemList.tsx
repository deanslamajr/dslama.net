import React from 'react';

import { safeUrl } from '../../contentPolicy';
import { formatDate, isoDate } from '../../utils';
import { cssVars } from './cssVars';
import { ExternalLink } from './ExternalLink';
import { Ornament } from './Ornament';

export type Item = {
  id: string;
  // Epoch milliseconds.
  date?: number | null;
  // The main text, which sets data-length.
  text: string;
  body: React.ReactNode;
};

const lengthOf = (text: string): 'short' | 'medium' | 'long' => {
  if (text.length < 140) return 'short';
  return text.length < 420 ? 'medium' : 'long';
};

// One entry per item. An item without a valid date has no date hooks. The year
// is compared with the nearest item before it that has a date.
const dateHooks = (items: Item[]) => {
  let previousYear: string | undefined;
  return items.map(({ date }) => {
    const [year, month] = isoDate(date).split('-');
    if (!year) return {};
    const isFirstOfYear = year !== previousYear;
    previousYear = year;
    return {
      'data-year': year,
      'data-month': month,
      'data-first-of-year': isFirstOfYear ? '' : undefined,
    };
  });
};

const latestOf = (items: Item[]): string | undefined => {
  const dates = items
    .map(({ date }) => date)
    .filter((date): date is number => Boolean(formatDate(date)));
  return dates.length ? formatDate(Math.max(...dates)) : undefined;
};

export const ItemList: React.FC<{ items: Item[] }> = ({ items }) => {
  const hooks = dateHooks(items);
  return (
    <ol
      className="items"
      data-count={items.length}
      data-latest={latestOf(items)}
      style={cssVars({ '--n': items.length })}>
      {items.map(({ id, text, body }, index) => (
        <li
          key={id}
          className="item"
          {...hooks[index]}
          data-length={lengthOf(text)}
          style={cssVars({ '--i': index })}>
          <Ornament slot="item-top" />
          {body}
          <Ornament slot="item-bottom" />
        </li>
      ))}
    </ol>
  );
};

type ItemTitleProps = {
  title: string;
  url: string;
  kind: 'post' | 'app' | 'reading';
};

export const ItemTitle: React.FC<ItemTitleProps> = ({ title, url, kind }) => {
  const href = safeUrl(url);
  if (!title) return null;
  return (
    <h2 className="item-title">
      {href ? (
        <ExternalLink className="item-link" href={href} kind={kind}>
          {title}
        </ExternalLink>
      ) : (
        title
      )}
    </h2>
  );
};

type DateTextProps = { date?: number | null; className?: string };

export const DateText: React.FC<DateTextProps> = ({ date, className }) => {
  const text = formatDate(date);
  return text ? (
    <time className={className} dateTime={isoDate(date)}>
      {text}
    </time>
  ) : null;
};

// The meta line of a post and a project, which holds only the date.
export const DateMeta: React.FC<{ date?: number | null }> = ({ date }) =>
  formatDate(date) ? (
    <p className="item-meta">
      <DateText className="item-date" date={date} />
    </p>
  ) : null;
