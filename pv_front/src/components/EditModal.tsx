import React, { FormEvent, useEffect, useState } from 'react';
import { Paper, PaperFields } from '../types';

const CURRENT_YEAR = new Date().getFullYear();

interface EditModalProps {
  open: boolean;
  paper?: Paper | null;
  onClose: () => void;
  onSave: (id: string | null, values: PaperFields) => Promise<void>;
}

type Draft = {
  title: string;
  authors: string[];
  venue: string;
  year: string;
  bibtex: string;
  links: [label: string, url: string][];
  abstract: string;
  note: string;
};

const EMPTY_DRAFT: Draft = {
  title: '',
  authors: [''],
  venue: '',
  year: String(CURRENT_YEAR),
  bibtex: '',
  links: [
    ['DOI', ''],
    ['arXiv', ''],
  ],
  abstract: '',
  note: '',
};

const draftFromPaper = (paper: Paper): Draft => ({
  title: paper.title,
  authors: paper.authors.length > 0 ? paper.authors : [''],
  venue: paper.venue ?? '',
  year: String(paper.year),
  bibtex: paper.bibtex ?? '',
  links: Object.entries(paper.links ?? {}),
  abstract: paper.abstract ?? '',
  note: paper.note ?? '',
});

/** Accepts a bare DOI or arXiv id as well as a URL. */
const toUrl = (value: string): string => {
  const text = value.trim();
  if (/^10\.\d+\//.test(text)) return `https://doi.org/${text}`;
  if (/^\d{4}\.\d{4,5}(v\d+)?$/.test(text)) return `https://arxiv.org/abs/${text}`;
  return /^[a-z]+:/i.test(text) ? text : `https://${text}`;
};

export const EditModal: React.FC<EditModalProps> = ({ open, paper, onClose, onSave }) => {
  const isEdit = !!paper;
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [submitted, setSubmitted] = useState<boolean>(false);

  useEffect(() => {
    if (!open) return;
    setDraft(paper ? draftFromPaper(paper) : EMPTY_DRAFT);
  }, [open, paper]);

  const handleOverlayClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) onClose();
  };

  const set = <K extends keyof Draft>(field: K, value: Draft[K]) =>
    setDraft((prev: Draft) => ({ ...prev, [field]: value }));

  const setLink = (index: number, link: [string, string]) =>
    set(
      'links',
      draft.links.map((old, i) => (i === index ? link : old))
    );

  const setAuthor = (index: number, value: string) => {
    const next = [...draft.authors];
    next[index] = value;
    set('authors', next);
  };

  const addAuthor = () => set('authors', [...draft.authors, '']);

  const removeAuthor = (index: number) =>
    set(
      'authors',
      draft.authors.filter((_, i) => i !== index)
    );

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    // Empty optional fields are sent as they are, which removes them.
    const clean: PaperFields = {
      title: draft.title.trim(),
      authors: draft.authors.map((a) => a.trim()).filter(Boolean),
      venue: draft.venue.trim(),
      year: Number(draft.year),
      bibtex: draft.bibtex.trim(),
      links: Object.fromEntries(
        draft.links
          .filter(([label, url]) => label.trim() && url.trim())
          .map(([label, url]) => [label.trim(), toUrl(url)])
      ),
      abstract: draft.abstract.trim(),
      note: draft.note.trim(),
    };

    setSubmitted(true);
    await onSave(paper?.id ?? null, clean);
    setSubmitted(false);
  };

  return (
    <div className={`overlay${open ? ' open' : ''}`} onClick={handleOverlayClick}>
      <div className="modal">
        <div className="modal-title">{isEdit ? 'Edit paper' : 'Add paper'}</div>

        <form className="modal-form" onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="mfield">
              <div className="mlabel">Title</div>
              <input
                placeholder="Paper title"
                value={draft.title}
                onChange={(e) => set('title', e.target.value)}
              />
            </div>

            <div className="mlabel">Authors</div>

            <div className="authors-list">
              {draft.authors.map((author: string, i: number) => (
                <div key={i} className="mrow">
                  <div className="mfield">
                    <input
                      placeholder={`Author ${i + 1}`}
                      value={author}
                      onChange={(e) => setAuthor(i, e.target.value)}
                    />
                  </div>
                  <button
                    disabled={draft.authors.length <= 1}
                    type="button"
                    className="mbtn-del-author"
                    onClick={() => removeAuthor(i)}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>

            <button type="button" className="mbtn-add-author" onClick={addAuthor}>
              + Add author
            </button>

            <div className="mrow">
              <div className="mfield">
                <div className="mlabel">Venue</div>
                <input
                  placeholder="Venue"
                  value={draft.venue}
                  onChange={(e) => set('venue', e.target.value)}
                />
              </div>

              <div className="mfield">
                <div className="mlabel">Year</div>
                <input
                  placeholder="Year of publication"
                  value={draft.year}
                  onChange={(e) => set('year', e.target.value)}
                />
              </div>
            </div>

            <div className="mlabel">Links</div>
            {draft.links.map(([label, url], i) => (
              <div key={i} className="mrow">
                <div className="mfield link-label">
                  <input
                    placeholder="Label"
                    value={label}
                    onChange={(e) => setLink(i, [e.target.value, url])}
                  />
                </div>
                <div className="mfield">
                  <input
                    placeholder="https://..."
                    value={url}
                    onChange={(e) => setLink(i, [label, e.target.value])}
                  />
                </div>
                <button
                  type="button"
                  className="mbtn-del-author"
                  onClick={() =>
                    set(
                      'links',
                      draft.links.filter((_, j) => j !== i)
                    )
                  }
                >
                  ×
                </button>
              </div>
            ))}
            <button
              type="button"
              className="mbtn-add-author"
              onClick={() => set('links', [...draft.links, ['', '']])}
            >
              + Add link
            </button>

            <div className="mfield">
              <div className="mlabel">BibTeX</div>
              <textarea
                className="mono bibtex-field"
                value={draft.bibtex}
                onChange={(e) => set('bibtex', e.target.value)}
                placeholder="@article{key2002, ...}"
              />
            </div>

            <div className="mfield">
              <div className="mlabel">Abstract</div>
              <textarea
                value={draft.abstract}
                onChange={(e) => set('abstract', e.target.value)}
                placeholder="Paper abstract"
              />
            </div>

            <div className="mfield">
              <div className="mlabel">Note</div>
              <textarea
                className="note-modal-textarea"
                value={draft.note}
                onChange={(e) => set('note', e.target.value)}
                placeholder="Personal notes about this paper…"
              />
            </div>
          </div>

          <div className="mactions">
            <button className="btn-cancel" type="button" onClick={onClose}>
              Cancel
            </button>
            <button disabled={submitted} className="btn-save" type="submit">
              {submitted ? 'Saving changes...' : isEdit ? 'Save changes' : 'Add paper'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
