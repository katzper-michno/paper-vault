export interface Paper {
  /** Names the directory with attached files. Never changes. */
  id: string;
  title: string;
  authors: string[];
  year: number;
  /** A complete BibTeX entry, stored and exported exactly as written. */
  bibtex?: string;
  /** Label -> URL, e.g. "DOI", "arXiv". */
  links?: Record<string, string>;
  venue?: string;
  abstract?: string;
  /** The vault owner's own note. */
  note?: string;
  /** Dates (YYYY-MM-DD) of the last search that found no DOI / arXiv version. */
  searched?: { doi?: string; arxiv?: string };
  /** An open question about this entry for the vault owner. */
  review?: string;
}

export interface PaperWithFiles extends Paper {
  files: string[];
}

export interface Problem {
  /** Missing for problems that concern the whole vault. */
  id?: string;
  /** Errors block saving; todos are things worth fixing. */
  level: "error" | "todo";
  message: string;
}

/** An error whose message is meant to be shown to the user. */
export class VaultError extends Error {
  constructor(
    public status: number,
    message: string,
    public code?: string,
  ) {
    super(message);
  }
}
