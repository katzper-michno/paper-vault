import { Paper } from "../types.js";
import { BibTeXService } from "./bibtex.js";

/** The entry format used up to version 0.2. */
interface OldPaper {
  id: string;
  title: string;
  authors: string[];
  abstract?: string;
  year: number;
  venue?: string;
  doi?: string;
  urls?: Record<string, string | null | undefined>;
  volume?: string | null;
  issue?: string | null;
  pages?: string | null;
  publicationType?: string | null;
  note?: string;
}

const isOldFormat = (entries: unknown[]): boolean =>
  entries.some(
    (entry: any) =>
      entry && typeof entry === "object" && ("urls" in entry || "doi" in entry),
  );

const convertDOIToId = (doi: string): string =>
  doi
    .trim()
    .toLowerCase()
    .replace("/", "__")
    .replace(/[^\w.\-]/g, "_");

const getArxivId = (old: OldPaper): string | undefined =>
  [old.doi, old.urls?.arxiv]
    .map((s) => s?.match(/arxiv(?:\.org\/(?:abs|pdf)\/|\.)(.+?)(?:\.pdf)?$/i))
    .find(Boolean)?.[1];

const CONFERENCE =
  /proceedings|symposium|conference|colloquium on|workshop|lecture notes|\bLICS\b|\bICALP\b|logic in computer science/i;

// The old format rarely knew the publication type and stored many conference
// papers as articles, so the DOI and the venue are better evidence.
const guessType = (old: OldPaper): string => {
  const doi = (old.doi ?? "").toLowerCase();
  const venue = old.venue ?? "";
  if (doi.includes("arxiv")) return "misc";
  if (/^10\.1007\/978[-\d]+$|^10\.1017\/cbo/.test(doi)) return "book";
  if (doi.startsWith("10.4230/lipics")) return "inproceedings";
  // e.g. PACMPL is a journal, despite its name
  if (/^proceedings of the acm on/i.test(venue)) return "article";
  if (CONFERENCE.test(venue)) return "inproceedings";
  if (/^10\.1007\/.+_\d+$/.test(doi)) return "incollection";
  return old.publicationType || (doi || venue ? "article" : "misc");
};

const LATEX_ESCAPES: Record<string, string> = {
  "\\": "\\textbackslash{}",
  "^": "\\^{}",
  "~": "\\~{}",
};

const escapeLatex = (text: string): string =>
  /\$[^$]+\$/.test(text)
    ? text // contains LaTeX already
    : text.replace(/[\\&%$#_{}^~]/g, (c) => LATEX_ESCAPES[c] ?? `\\${c}`);

const toBibTeXName = (name: string): string => {
  const parts = name.trim().split(/\s+/);
  if (name.includes(",") || parts.length === 1) return name.trim();
  return `${parts.pop()}, ${parts.join(" ")}`;
};

// Exactly the key that the old app exported, since articles may cite it.
const getOldKey = (old: OldPaper): string => {
  const lastName = (old.authors[0] ?? "unknown")
    .trim()
    .split(/\s+/)
    .slice(-1)[0]
    .toLowerCase()
    .replace(/[^a-z]/g, "");
  return `${lastName}${old.year}`;
};

const buildBibTeX = (old: OldPaper, key: string): string => {
  const type = guessType(old);
  const arxivId = getArxivId(old);
  const venue = old.venue ? escapeLatex(old.venue) : undefined;
  const isMisc = type === "misc";

  const fields: [string, string | null | undefined][] = [
    ["author", old.authors.map(toBibTeXName).map(escapeLatex).join(" and ")],
    ["title", `{${escapeLatex(old.title)}}`],
    ["year", String(old.year)],
    ["journal", type === "article" ? venue : undefined],
    [
      "booktitle",
      ["inproceedings", "incollection"].includes(type) ? venue : undefined,
    ],
    ["publisher", type === "book" ? venue : undefined],
    ["howpublished", isMisc && !arxivId ? venue : undefined],
    ["volume", isMisc ? undefined : old.volume],
    ["number", isMisc ? undefined : old.issue],
    [
      "pages",
      old.pages?.replace(/^\s*([\w:]+)\s*[-–]+\s*([\w:]+)\s*$/, "$1--$2"),
    ],
    ["eprint", arxivId],
    ["archivePrefix", arxivId && "arXiv"],
    ["doi", old.doi],
  ];

  const body = fields
    .filter(([, value]) => value)
    .map(([name, value]) => `  ${name.padEnd(13)} = {${value}}`)
    .join(",\n");
  return `@${type}{${key},\n${body}\n}`;
};

const LINK_LABELS: Record<string, string> = {
  openAlex: "OpenAlex",
  semanticScholar: "Semantic Scholar",
  sciHub: "Sci-Hub",
  openAccessPdf: "Open access PDF",
};

const toUrl = (url: string): string =>
  /^https?:\/\//i.test(url) ? url : `https://${url}`;

const buildLinks = (old: OldPaper): Record<string, string> => {
  const links: Record<string, string> = {};
  const arxivId = getArxivId(old);
  if (old.doi) links["DOI"] = `https://doi.org/${old.doi.trim()}`;
  if (arxivId) links["arXiv"] = `https://arxiv.org/abs/${arxivId}`;
  else if (old.urls?.arxiv) links["arXiv"] = toUrl(old.urls.arxiv);
  for (const [name, url] of Object.entries(old.urls ?? {})) {
    if (url && name !== "arxiv") links[LINK_LABELS[name] ?? name] = toUrl(url);
  }
  return links;
};

export interface MigrationResult {
  papers: Paper[];
  /** Directories under files/ that have to be renamed: [from, to]. */
  renamedIds: [string, string][];
}

const migrate = (entries: unknown[]): MigrationResult => {
  const usedKeys = new Set<string>();
  const renamedIds: [string, string][] = [];

  const papers = entries.map((entry): Paper => {
    // A vault can be partly converted, e.g. if new entries were added by hand.
    if (!isOldFormat([entry])) return entry as Paper;
    const old = entry as OldPaper;

    // Very old vaults used OpenAlex ids.
    let id = old.id;
    if (old.doi && /^W\d+$/.test(old.id)) {
      id = convertDOIToId(old.doi);
      renamedIds.push([old.id, id]);
    }

    const baseKey = getOldKey(old);
    let key = baseKey;
    for (let i = 98; usedKeys.has(key); i++) {
      key = baseKey + String.fromCharCode(i);
    }
    usedKeys.add(key);

    const links = buildLinks(old);
    return {
      id,
      title: old.title,
      authors: old.authors,
      year: old.year,
      ...(old.venue && { venue: old.venue }),
      ...(Object.keys(links).length > 0 && { links }),
      ...(old.abstract && { abstract: old.abstract }),
      ...(old.note && { note: old.note }),
      bibtex: buildBibTeX(old, key),
    };
  });

  return { papers, renamedIds };
};

export const MigrationService = { isOldFormat, migrate };
