import React from 'react';
import { Paper } from '../types';
import { PaperCard } from './PaperCard';

interface VaultPanelProps {
  savedPapers?: undefined | Paper[];
  searchQuery: string;
  onSearchChange: (q: string) => void;
  filterQuery: string;
  problemCount: number;
  /** Shown instead of the papers when the vault can't be read. */
  notice?: React.ReactNode;
  onCheck: () => void;
  onAddPaper: () => void;
  onEdit: (id: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onUpdateNote: (id: string, note: string | undefined) => Promise<void>;
  onResolveReview: (id: string) => Promise<void>;
  onAddFile: (paperId: string, file: File) => Promise<void>;
  onRemoveFile: (paperId: string, name: string) => Promise<void>;
  onOpenFile: (paperId: string, name: string) => Promise<void>;
  readOnly: boolean;
}

export const VaultPanel: React.FC<VaultPanelProps> = ({
  savedPapers,
  searchQuery,
  onSearchChange,
  filterQuery,
  problemCount,
  notice,
  onCheck,
  onAddPaper,
  onEdit,
  onDelete,
  onUpdateNote,
  onResolveReview,
  onAddFile,
  onRemoveFile,
  onOpenFile,
  readOnly,
}) => {
  const filteredSavedPapers: Paper[] = savedPapers
    ? savedPapers.filter(
        (paper) =>
          paper.title.toLowerCase().includes(filterQuery) ||
          paper.authors.join(', ').toLowerCase().includes(filterQuery) ||
          (paper.abstract?.toLowerCase().includes(filterQuery) ?? false) ||
          (paper.venue?.toLowerCase().includes(filterQuery) ?? false) ||
          String(paper.year).includes(filterQuery) ||
          (paper.note?.toLowerCase().includes(filterQuery) ?? false)
      )
    : [];

  return (
    <div className="db-panel">
      <div className="db-search-wrap">
        <div className="db-search-input-wrap">
          <span className="search-icon">⌕</span>
          <input
            type="text"
            placeholder="Search your vault…"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>
        {!readOnly && (
          <button className="add-paper-btn" onClick={onAddPaper} title="Add a new paper">
            + Add
          </button>
        )}
        {!readOnly && (
          <button className="add-paper-btn" onClick={onCheck} title="See what could be fixed">
            {problemCount > 0 ? `Check (${problemCount})` : 'Check'}
          </button>
        )}
      </div>
      <div className="db-list">
        {filteredSavedPapers.reverse().map((p) => (
          <PaperCard
            key={p.id}
            paper={p}
            filterQuery={filterQuery}
            onEdit={onEdit}
            onDelete={onDelete}
            onUpdateNote={onUpdateNote}
            onResolveReview={() => onResolveReview(p.id)}
            onAddFile={onAddFile}
            onRemoveFile={onRemoveFile}
            onOpenFile={onOpenFile}
            readOnly={readOnly}
          />
        ))}
        {notice}
        {!notice && savedPapers && filteredSavedPapers.length === 0 && (
          <div className="empty-state">No papers match your search.</div>
        )}
      </div>
    </div>
  );
};
