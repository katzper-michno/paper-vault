/** The fields of an entry that can be edited in the app. */
export interface PaperFields {
  title: string;
  authors: string[];
  year: number;
  bibtex?: string;
  /** Label -> URL, e.g. "DOI", "arXiv". */
  links?: Record<string, string>;
  venue?: string;
  abstract?: string;
  note?: string;
  /** An open question about this entry, usually left by an LLM. */
  review?: string;
}

export interface Paper extends PaperFields {
  id: string;
  files: string[];
}

export interface Problem {
  /** Missing for problems that concern the whole vault. */
  id?: string;
  level: 'error' | 'todo';
  message: string;
}

/** What an LLM needs to know to maintain the vault. */
export interface Instructions {
  path: string;
  agents: string;
  rules: string;
}

export interface AuthStatus {
  authEnabled: boolean;
  readOnly: boolean;
  allowNotes: boolean;
  allowFiles: boolean;
}
