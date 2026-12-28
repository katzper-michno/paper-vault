import assert from "node:assert/strict";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { beforeEach, test } from "node:test";
import { BibTeXService } from "../services/bibtex.js";
import { CheckService } from "../services/check.js";
import { MigrationService } from "../services/migrate.js";
import { VaultService } from "../services/vault.js";

const khot = {
  id: "khot2002",
  title: "On the power of unique 2-prover 1-round games",
  authors: ["Subhash Khot"],
  year: 2002,
  abstract: "...",
  links: {
    DOI: "https://doi.org/10.1145/509907.510017",
  },
  searched: { arxiv: "2026-01-01" },
  bibtex: `@inproceedings{khot2002,
    author = {Khot, Subhash},
    title = {{On the power of unique 2-prover 1-round games}},
    booktitle = "Proceedings of {STOC}",
    pages = {767--775},
    year = 2002,
    doi = {10.1145/509907.510017},
  }`,
};
const now = new Date("2026-02-01");
const messages = (...entries: unknown[]) =>
  CheckService.checkVault(entries, [], now).map((p) => p.message);

const oldEntry = {
  id: "10.1145__3531130.3533326",
  title: "Transducers of 100% growth",
  authors: ["Mikołaj Bojańczyk"],
  abstract: "",
  year: 2022,
  venue: "Logic in Computer Science",
  doi: "10.1145/3531130.3533326",
  urls: { openAlex: "https://openalex.org/W1", arxiv: null },
  pages: "1 - 27",
  issue: null,
  publicationType: "article",
  saved: false,
  note: "mine",
};

let dir: string;
const meta = () => path.join(dir, "vault.json");
beforeEach(() => {
  dir = mkdtempSync(path.join(tmpdir(), "pv-"));
  process.env.VAULT_PATH = dir;
});

test("parses BibTeX values with braces, quotes, numbers and joins", () => {
  const entry = BibTeXService.parse(
    '@Article{a1, title = {A {B} \\} c}, year = 2002, journal = "x {"} y" # jan}',
  );
  assert.equal(entry.type, "article");
  assert.deepEqual(entry.fields, {
    title: "A {B} \\} c",
    year: "2002",
    journal: 'x {"} yjan',
  });
});

test("rejects broken BibTeX", () => {
  for (const bad of ["", "x", "@a{k, t = {x}", "@a{k, t = }", "@a{k} more"]) {
    assert.throws(() => BibTeXService.parse(bad), Error, bad);
  }
});

test("compares LaTeX accents with plain letters", () => {
  assert.equal(
    BibTeXService.normalize("Boja{\\'n}czyk, Miko{\\l}aj"),
    BibTeXService.normalize("Bojańczyk Mikołaj"),
  );
  assert.equal(
    BibTeXService.normalize("{$\\beta\\eta$}-Equality"),
    BibTeXService.normalize("βη-Equality"),
  );
});

test("finds nothing wrong with a complete entry", () => {
  assert.deepEqual(messages(khot), []);
});

test("requires title, authors and year but not a DOI", () => {
  const { links, ...rest } = khot;
  const withoutDoi = {
    ...rest,
    bibtex: khot.bibtex.replace(/doi.*\n/, "\n"),
  };
  assert.deepEqual(messages(withoutDoi), [
    "No DOI, and no search for one recorded",
  ]);
  assert.equal(messages({ id: "x" }).length, 3);
});

test("reports mismatches, old searches and unsafe values", () => {
  assert.deepEqual(messages({ ...khot, year: 2003 }), [
    "Year differs between the entry and its BibTeX",
  ]);
  assert.deepEqual(messages({ ...khot, authors: ["A. Nother"] }), [
    "Authors differ between the entry and its BibTeX",
  ]);
  assert.deepEqual(messages({ ...khot, searched: { arxiv: "2025-01-01" } }), [
    "No arXiv link, last searched on 2025-01-01",
  ]);
  assert.equal(messages({ ...khot, id: "../x" }).length, 1);
  assert.equal(messages({ ...khot, links: { X: "javascript:1" } }).length, 1);
  assert.equal(messages(khot, { ...khot, id: "other" }).length, 3);
});

test("converts old entries and keeps their keys", () => {
  const { papers } = MigrationService.migrate([
    oldEntry,
    { ...oldEntry, id: "b", doi: "" },
  ]);
  assert.equal(papers[0].note, "mine");
  assert.deepEqual(papers[0].links, {
    DOI: "https://doi.org/10.1145/3531130.3533326",
    OpenAlex: "https://openalex.org/W1",
  });
  const first = BibTeXService.parse(papers[0].bibtex!);
  assert.equal(first.type, "inproceedings");
  assert.equal(first.key, "bojaczyk2022");
  assert.equal(first.fields.pages, "1--27");
  assert.equal(first.fields.title, "{Transducers of 100\\% growth}");
  assert.equal(BibTeXService.parse(papers[1].bibtex!).key, "bojaczyk2022b");
});

test("converts an old vault only when asked, with a backup", () => {
  const original = JSON.stringify([oldEntry]);
  writeFileSync(meta(), original);
  VaultService.writeInstructions();
  assert.throws(() => VaultService.getPapers(), /old entry format/);
  assert.equal(readFileSync(meta(), "utf-8"), original);

  assert.equal(VaultService.migrate(), 1);
  assert.equal(VaultService.migrate(), 0);
  assert.equal(VaultService.getPapers().length, 1);
  const [backup] = readdirSync(path.join(dir, ".backups"));
  assert.equal(
    readFileSync(path.join(dir, ".backups", backup), "utf-8"),
    original,
  );
});

test("adds, updates, deletes and restores a paper", () => {
  const { id: _, ...input } = khot;
  const added = VaultService.addPaper(input);
  assert.equal(added.id, "khot2002");
  assert.throws(() => VaultService.addPaper(input), /Same/);
  assert.throws(() => VaultService.addPaper({ title: "x" }), /authors/);

  VaultService.updatePaper("khot2002", { note: "hi", venue: "STOC 2002" });
  VaultService.updatePaper("khot2002", { note: "" });
  assert.throws(
    () => VaultService.updatePaper("khot2002", { year: "2002" }),
    /year/,
  );
  const paper = VaultService.getPaper("khot2002");
  assert.equal(paper.note, undefined);
  assert.equal(paper.venue, "STOC 2002");
  assert.equal(paper.bibtex, khot.bibtex);

  mkdirSync(path.join(dir, "files/khot2002"), { recursive: true });
  writeFileSync(path.join(dir, "files/khot2002/a.pdf"), "x");
  VaultService.deletePaper("khot2002");
  assert.equal(VaultService.getPapers().length, 0);
  assert.ok(!existsSync(path.join(dir, "files/khot2002")));
  assert.deepEqual(VaultService.restoreLastDeleted().files, ["a.pdf"]);
  assert.throws(
    () => VaultService.getFilePath("khot2002", "../../vault.json"),
    /Invalid/,
  );
});

test("reports a broken vault.json without touching it", () => {
  writeFileSync(meta(), "[{");
  assert.throws(() => VaultService.addPaper(khot), /not valid JSON/);
  assert.equal(readFileSync(meta(), "utf-8"), "[{");
});

test("keeps the owner's RULES.md and foreign AGENTS.md", () => {
  writeFileSync(path.join(dir, "RULES.md"), "mine");
  writeFileSync(path.join(dir, "AGENTS.md"), "also mine");
  VaultService.writeInstructions();
  assert.deepEqual(VaultService.getInstructions(), {
    path: dir,
    rules: "mine",
    agents: "also mine",
  });
});
