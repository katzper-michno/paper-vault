import React, { useState } from 'react';

const LINK_CLASSES: Record<string, string> = {
  openalex: 'oa',
  'semantic scholar': 'ss',
  arxiv: 'arxiv',
  'sci-hub': 'sh',
  'open access pdf': 'oapdf',
};

export const ExtLinks: React.FC<{ links?: Record<string, string> }> = ({ links = {} }) => (
  <div className="ext-links">
    {Object.entries(links)
      // An entry edited outside the app may hold anything, so only follow web links.
      .filter(([, url]) => /^https?:\/\//i.test(url))
      .map(([label, url]) => (
        <a
          key={label}
          className={`ext-link ${LINK_CLASSES[label.toLowerCase()] ?? ''}`}
          href={url}
          target="_blank"
          rel="noreferrer"
        >
          ↗ {label}
        </a>
      ))}
  </div>
);

export const DoiRow: React.FC<{ links?: Record<string, string> }> = ({ links = {} }) => {
  const doi = Object.entries(links).find(([label]) => label.toLowerCase() === 'doi')?.[1];
  if (!doi) return null;

  return (
    <div className="doi-row">
      <span className="doi-lbl">DOI</span>
      {doi.replace(/^https?:\/\/(dx\.)?doi\.org\//i, '')}
    </div>
  );
};

export const HighlightedText = ({ text, query }: { text: string; query: string }) => {
  // The query is plain text, so characters like "(" must not act as regex syntax.
  const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // Splitting on a capture group puts the matches at the odd indices.
  const parts = text.split(new RegExp(`(${escapedQuery})`, 'gi'));

  const highlightedText = !query
    ? text
    : parts.map((part, index) =>
        index % 2 === 1 ? (
          <span key={index} className="highlighted-text">
            {part}
          </span>
        ) : (
          part
        )
      );
  return <>{highlightedText} </>;
};

const COLLAPSED_CHAR_LIMIT = 300;

export const trimToLimit = (text: string, limit: number): string => {
  if (text.length <= limit) return text;
  const cut = text.slice(0, limit);
  const lastSpace = cut.lastIndexOf(' ');
  return (lastSpace === -1 ? cut : cut.slice(0, lastSpace)) + '...';
};

export const Abstract: React.FC<{
  text: string;
  filterQuery: string;
}> = ({ text, filterQuery }) => {
  const isCollapsible = text.length > COLLAPSED_CHAR_LIMIT;
  const [userExpanded, setUserExpanded] = useState<boolean>(false);

  // Auto-expand whenever the query matches anywhere in the text.
  // Derived — collapses automatically when query is cleared.
  const matchInText =
    isCollapsible && !!filterQuery && text.toLowerCase().includes(filterQuery.toLowerCase());

  const isExpanded = userExpanded || matchInText;
  const displayText = !isCollapsible || isExpanded ? text : trimToLimit(text, COLLAPSED_CHAR_LIMIT);

  return (
    <div className="abstract">
      <HighlightedText text={displayText} query={filterQuery} />
      {isCollapsible && !matchInText && (
        <span onClick={() => setUserExpanded((p) => !p)} className="abstract-expand">
          {isExpanded ? '△ Less' : '▽ More'}
        </span>
      )}
    </div>
  );
};
