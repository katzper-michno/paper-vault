import { Paper, Problem } from "../types.js";
import { BibTeXEntry, BibTeXService } from "./bibtex.js";

const { parse, normalize } = BibTeXService;

const KNOWN_FIELDS = [
  "id",
  "title",
  "authors",
  "year",
  "bibtex",
  "links",
  "venue",
  "abstract",
  "note",
  "searched",
  "review",
];

// Each inner list is a set of alternatives, one of which has to be present.
const REQUIRED_BIBTEX_FIELDS: Record<string, string[][]> = {
  article: [["journal"], ["volume"], ["pages", "eid", "articleno"]],
  inproceedings: [["booktitle"], ["pages", "eid", "articleno"]],
  book: [["publisher"]],
  incollection: [["booktitle"], ["publisher"], ["pages"]],
  phdthesis: [["school"]],
  mastersthesis: [["school"]],
  techreport: [["institution"]],
  misc: [["eprint", "howpublished", "url"]],
};

const SEARCH_AGAIN_AFTER_DAYS = 183;

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isText = (value: unknown): value is string =>
  typeof value === "string" && value.trim() !== "";

/** An id becomes a directory name, so it must not be able to leave files/. */
const isValidId = (id: unknown): id is string =>
  typeof id === "string" && /^[\w\-][\w.\-]*$/.test(id);

const findLink = (paper: Paper, label: string): string | undefined =>
  Object.entries(paper.links ?? {}).find(
    ([key]) => key.toLowerCase() === label,
  )?.[1];

const tryParse = (paper: Paper): BibTeXEntry | undefined => {
  try {
    return paper.bibtex ? parse(paper.bibtex) : undefined;
  } catch {
    return undefined;
  }
};

/** The DOI of a paper, from its links or its BibTeX. */
const getDoi = (paper: Paper): string | undefined =>
  (findLink(paper, "doi") ?? tryParse(paper)?.fields.doi)
    ?.replace(/^https?:\/\/(dx\.)?doi\.org\//i, "")
    .toLowerCase();

/** Problems that make an entry unusable. They block saving. */
const findErrors = (entry: unknown): string[] => {
  if (!isObject(entry)) return ["The entry is not a JSON object"];

  const errors: string[] = [];
  if (!isValidId(entry.id)) {
    errors.push(
      "id must consist of letters, digits, dots, dashes and underscores",
    );
  }
  if (!isText(entry.title)) errors.push("title is required");
  if (
    !Array.isArray(entry.authors) ||
    entry.authors.length === 0 ||
    !entry.authors.every(isText)
  ) {
    errors.push("authors is required and must be a list of names");
  }
  if (!Number.isInteger(entry.year) || (entry.year as number) < 1000) {
    errors.push("year is required and must be a number such as 2002");
  }

  for (const field of ["bibtex", "venue", "abstract", "note", "review"]) {
    if (entry[field] !== undefined && typeof entry[field] !== "string") {
      errors.push(`${field} must be text`);
    }
  }

  if (entry.links !== undefined) {
    if (!isObject(entry.links)) {
      errors.push("links must be an object of label: URL pairs");
    } else {
      for (const [label, url] of Object.entries(entry.links)) {
        if (typeof url !== "string" || !/^https?:\/\/\S+$/i.test(url)) {
          errors.push(`the ${label} link must be a full http(s) URL`);
        }
      }
    }
  }

  if (entry.searched !== undefined) {
    const valid =
      isObject(entry.searched) &&
      Object.entries(entry.searched).every(
        ([key, date]) =>
          ["doi", "arxiv"].includes(key) &&
          typeof date === "string" &&
          /^\d{4}-\d{2}-\d{2}$/.test(date),
      );
    if (!valid) {
      errors.push("searched may only hold doi and arxiv dates (YYYY-MM-DD)");
    }
  }

  if (isText(entry.bibtex)) {
    try {
      parse(entry.bibtex);
    } catch (error: any) {
      errors.push(`the BibTeX can't be read: ${error.message}`);
    }
  }

  return errors;
};

const findBibTeXTodos = (paper: Paper): string[] => {
  const entry = tryParse(paper);
  if (!entry) return paper.bibtex ? [] : ["No BibTeX yet"];

  const { type, fields } = entry;
  const todos: string[] = [];

  const required = REQUIRED_BIBTEX_FIELDS[type];
  if (!required) todos.push(`Unusual BibTeX type @${type}`);
  for (const alternatives of [["author", "editor"], ...(required ?? [])]) {
    if (!alternatives.some((name) => fields[name])) {
      todos.push(`BibTeX @${type} has no ${alternatives.join(" or ")}`);
    }
  }

  if (normalize(fields.title ?? "") !== normalize(paper.title)) {
    todos.push("Title differs between the entry and its BibTeX");
  }
  if ((fields.year ?? fields.date?.slice(0, 4)) !== String(paper.year)) {
    todos.push("Year differs between the entry and its BibTeX");
  }

  if (fields.author) {
    const names = fields.author.split(/\s+and\s+/i);
    const complete = names[names.length - 1].toLowerCase() !== "others";
    const allFound = paper.authors.every((author, i) => {
      const lastName = author.includes(",")
        ? author.split(",")[0]
        : author.trim().split(/\s+/).pop()!;
      return normalize(names[i] ?? "").includes(normalize(lastName));
    });
    if (complete && (!allFound || names.length !== paper.authors.length)) {
      todos.push("Authors differ between the entry and its BibTeX");
    }
  }

  if (findLink(paper, "doi") && !fields.doi) {
    todos.push("The DOI is missing from the BibTeX");
  }

  return todos;
};

const findSearchTodo = (
  label: string,
  present: boolean,
  searched: string | undefined,
  now: Date,
): string[] => {
  if (present) return [];
  if (!searched) return [`No ${label}, and no search for one recorded`];
  const age = (now.getTime() - new Date(searched).getTime()) / 86_400_000;
  return age > SEARCH_AGAIN_AFTER_DAYS
    ? [`No ${label}, last searched on ${searched}`]
    : [];
};

const findTodos = (paper: Paper, now: Date): string[] => {
  const isArxivDoi = Boolean(getDoi(paper)?.startsWith("10.48550/"));
  return [
    ...Object.keys(paper)
      .filter((field) => !KNOWN_FIELDS.includes(field))
      .map((field) => `Unknown field "${field}"`),
    ...findBibTeXTodos(paper),
    ...findSearchTodo("DOI", Boolean(getDoi(paper)), paper.searched?.doi, now),
    ...findSearchTodo(
      "arXiv link",
      Boolean(findLink(paper, "arxiv")) || isArxivDoi,
      paper.searched?.arxiv,
      now,
    ),
    ...(paper.abstract ? [] : ["No abstract"]),
    ...(paper.review ? [`Open question: ${paper.review}`] : []),
  ];
};

const findDuplicates = (
  papers: Paper[],
  what: string,
  level: Problem["level"],
  getValue: (paper: Paper) => string | undefined,
): Problem[] => {
  const seen = new Map<string, string>();
  return papers.flatMap((paper) => {
    const value = getValue(paper);
    if (!value) return [];
    const first = seen.get(value);
    if (first === undefined) {
      seen.set(value, paper.id);
      return [];
    }
    return [
      { id: paper.id, level, message: `Same ${what} as "${first}": ${value}` },
    ];
  });
};

/** Checks a whole vault. `fileDirs` are the directory names under files/. */
const checkVault = (
  entries: unknown[],
  fileDirs: string[] = [],
  now: Date = new Date(),
): Problem[] => {
  const problems: Problem[] = [];
  const valid: Paper[] = [];

  entries.forEach((entry, index) => {
    const errors = findErrors(entry);
    const id = isObject(entry) && isText(entry.id) ? entry.id : `#${index + 1}`;
    problems.push(
      ...errors.map((message) => ({ id, level: "error" as const, message })),
    );
    if (errors.length === 0) valid.push(entry as Paper);
  });

  problems.push(
    ...findDuplicates(valid, "id", "error", (p) => p.id),
    ...findDuplicates(valid, "citation key", "error", (p) => tryParse(p)?.key),
    ...findDuplicates(valid, "DOI", "error", getDoi),
    ...findDuplicates(valid, "title", "todo", (p) => normalize(p.title)),
    ...valid.flatMap((paper) =>
      findTodos(paper, now).map((message) => ({
        id: paper.id,
        level: "todo" as const,
        message,
      })),
    ),
  );

  const ids = new Set(
    entries.map((entry) => (isObject(entry) ? entry.id : undefined)),
  );
  problems.push(
    ...fileDirs
      .filter((dir) => !ids.has(dir))
      .map((dir) => ({
        level: "todo" as const,
        message: `files/${dir} doesn't belong to any entry`,
      })),
  );

  return problems;
};

export const CheckService = { checkVault, isValidId };
