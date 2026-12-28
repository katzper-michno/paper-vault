import React, { useState, useRef } from 'react';
import { Paper } from '../types';
import { ExtLinks, DoiRow, Abstract, HighlightedText, trimToLimit } from './PaperMeta';
import { FilesRow } from './FilesRow';
import { CopyButton } from './CopyButton';

const NOTE_CHAR_LIMIT = 200;

interface PaperCardProps {
  paper: Paper;
  filterQuery: string;
  onEdit: (id: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onUpdateNote: (id: string, note: string | undefined) => Promise<void>;
  onResolveReview: () => Promise<void>;
  onAddFile: (paperId: string, file: File) => Promise<void>;
  onRemoveFile: (paperId: string, name: string) => Promise<void>;
  onOpenFile: (paperId: string, name: string) => Promise<void>;
  readOnly: boolean;
}

export const PaperCard: React.FC<PaperCardProps> = ({
  paper,
  filterQuery,
  onEdit,
  onDelete,
  onUpdateNote,
  onResolveReview,
  onAddFile,
  onRemoveFile,
  onOpenFile,
  readOnly,
}) => {
  const [isEdited, setIsEdited] = useState<boolean>(false);
  const [isDeleted, setIsDeleted] = useState<boolean>(false);
  const modifyLock = isEdited || isDeleted;

  const [bibtexOpen, setBibtexOpen] = useState<boolean>(false);

  const [editingNote, setEditingNote] = useState<boolean>(false);
  const [noteDraft, setNoteDraft] = useState<string>('');
  const [noteUserExpanded, setNoteUserExpanded] = useState<boolean>(false);

  const [dragOver, setDragOver] = useState(false);
  const dragCounter = useRef(0);

  const handleDragEnter = (e: React.DragEvent) => {
    if (readOnly || !e.dataTransfer.types.includes('Files')) return;
    dragCounter.current++;
    setDragOver(true);
  };

  const handleDragLeave = () => {
    dragCounter.current--;
    if (dragCounter.current === 0) setDragOver(false);
  };

  const handleDragOver = (e: React.DragEvent) => {
    if (readOnly || !e.dataTransfer.types.includes('Files')) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    dragCounter.current = 0;
    setDragOver(false);
    if (readOnly) return;
    const files = Array.from(e.dataTransfer.files);
    for (const file of files) {
      await onAddFile(paper.id, file);
    }
  };

  // ── Note collapse/expand logic (mirrors Abstract) ──────────────────────
  const noteText = paper.note ?? '';
  const isNoteCollapsible = noteText.length > NOTE_CHAR_LIMIT;

  const noteMatchInText =
    isNoteCollapsible &&
    !!filterQuery &&
    noteText.toLowerCase().includes(filterQuery.toLowerCase());

  const isNoteExpanded = noteUserExpanded || noteMatchInText;
  const displayedNote =
    !isNoteCollapsible || isNoteExpanded ? noteText : trimToLimit(noteText, NOTE_CHAR_LIMIT);

  // ── Handlers ────────────────────────────────────────────────────────────
  const handleEdit = async () => {
    setIsEdited(true);
    await onEdit(paper.id);
    setIsEdited(false);
  };

  const handleDelete = async () => {
    setIsDeleted(true);
    await onDelete(paper.id);
    setIsDeleted(false);
  };

  const handleStartEditNote = () => {
    setNoteDraft(paper.note ?? '');
    setEditingNote(true);
  };

  const handleSaveNote = async () => {
    await onUpdateNote(paper.id, noteDraft.trim() || undefined);
    setEditingNote(false);
  };

  const handleRemoveNote = async () => {
    await onUpdateNote(paper.id, undefined);
  };

  return (
    <div
      className={`paper-card${dragOver ? ' drag-over' : ''}`}
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      {dragOver && <div className="drop-overlay">Drop to attach</div>}
      {/* ── Header row ── */}
      <div className="card-top">
        <div className="card-main">
          <div className="paper-title">
            <HighlightedText text={paper.title} query={filterQuery} />
          </div>
          <div className="paper-authors">
            <HighlightedText text={paper.authors.join(', ')} query={filterQuery} />
          </div>
        </div>
        <div className="card-actions">
          {paper.bibtex && (
            <>
              <button onClick={() => setBibtexOpen(true)} className="act-btn bibtex">
                Show BibTeX
              </button>
              <CopyButton
                className="act-btn bibtex"
                label="Copy BibTeX"
                getText={() => paper.bibtex!}
              />
            </>
          )}
          {!readOnly && (
            <button className="act-btn" onClick={handleEdit}>
              {isEdited ? 'Editing...' : 'Edit'}
            </button>
          )}
          {!readOnly && (
            <button disabled={modifyLock} className="act-btn del" onClick={handleDelete}>
              {isDeleted ? 'Removing...' : 'Remove'}
            </button>
          )}
        </div>
      </div>

      {/* ── Tags ── */}
      <div className="paper-meta">
        {paper.venue && <span className="tag venue">{paper.venue}</span>}
        <span className="tag">{paper.year}</span>
      </div>

      <DoiRow links={paper.links} />

      {/* ── Ext links + "Add note" button ── */}
      <div className="links-row">
        <ExtLinks links={paper.links} />
        {!readOnly && !editingNote && !paper.note && (
          <button className="add-note-btn" onClick={handleStartEditNote}>
            + Add note
          </button>
        )}
      </div>

      {/* ── Open question ── */}
      {paper.review && !readOnly && (
        <div className="review-box">
          <span className="review-text">{paper.review}</span>
          <button className="act-btn" onClick={onResolveReview} title="Remove this question">
            Done
          </button>
        </div>
      )}

      {/* ── Note (above abstract) ── */}
      {!editingNote && paper.note && (
        <div className="note-box">
          <div className="note-text">
            <HighlightedText text={displayedNote} query={filterQuery} />
            {isNoteCollapsible && !noteMatchInText && (
              <span className="note-expand" onClick={() => setNoteUserExpanded((p) => !p)}>
                {isNoteExpanded ? ' △ Less' : ' ▽ More'}
              </span>
            )}
          </div>
          {!readOnly && (
            <div className="note-box-actions">
              <button className="note-act-btn" onClick={handleStartEditNote} title="Edit note">
                ✎
              </button>
              <button className="note-act-btn del" onClick={handleRemoveNote} title="Remove note">
                ×
              </button>
            </div>
          )}
        </div>
      )}
      {editingNote && (
        <div className="note-edit-area">
          <textarea
            className="note-textarea"
            value={noteDraft}
            onChange={(e) => setNoteDraft(e.target.value)}
            onBlur={handleSaveNote}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSaveNote();
              }
            }}
            placeholder="Personal notes about this paper… (Enter to save, Shift+Enter for new line)"
            autoFocus
          />
        </div>
      )}

      {/* ── Abstract ── */}
      {paper.abstract && <Abstract text={paper.abstract} filterQuery={filterQuery} />}

      {/* ── Files ── */}
      <FilesRow
        paper={paper}
        readOnly={readOnly}
        onAddFile={(file: File) => onAddFile(paper.id, file)}
        onRemoveFile={(name: string) => onRemoveFile(paper.id, name)}
        onOpenFile={(name: string) => onOpenFile(paper.id, name)}
      />

      {/* ── BibTeX modal ── */}
      {bibtexOpen && (
        <div
          className="overlay open"
          onClick={(e) => e.target === e.currentTarget && setBibtexOpen(false)}
        >
          <div className="modal bibtex-modal">
            <div className="modal-title">BibTeX citation</div>
            <textarea className="bibtex-textarea" readOnly value={paper.bibtex} />
            <div className="mactions">
              <button className="btn-cancel" type="button" onClick={() => setBibtexOpen(false)}>
                Close
              </button>
              <CopyButton className="btn-save" label="Copy" getText={() => paper.bibtex!} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
