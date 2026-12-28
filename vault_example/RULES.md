# Rules for this vault

This file is yours: change anything here to change how your entries look.

## Facts

- Never fill in a detail from memory. Take it from the PDF, the publisher's page, DBLP or Crossref.
- If sources disagree, prefer the PDF's first page and leave a question in `review`.

## DOI

- An entry may lack a DOI only if none exists. Before giving up, look in all of these: the PDF, Crossref (by title and author), DBLP, OpenAlex and the publisher's page.
- Check that the DOI resolves to this paper and this version.
- Put it in `links` as `DOI` and in the BibTeX as `doi`.
- If there is none, put today's date in `searched.doi`.

## arXiv

- Always look for an arXiv version, also when the entry cites the published one. Match title and authors, since titles can change.
- Put it in `links` as `arXiv` and in the BibTeX as `eprint` and `archivePrefix`.
- If there is none, put today's date in `searched.arxiv`.

## Which version to cite

- Cite the published version if there is one, not the preprint.
- If both a conference and a journal version exist, cite the one that was asked for. If nothing was said, cite the journal version.

## BibTeX types

Every type also needs `author`, `title` and `year`, and `doi` if it exists.

| Type | Use it for | Fields |
| --- | --- | --- |
| `@article` | a journal paper, including PACMPL and similar journals that publish conference papers | `journal`, `volume`, `number` if any, `pages` or `articleno` |
| `@inproceedings` | a conference or workshop paper, also when the proceedings are in a series such as LIPIcs or LNCS | `booktitle`, `pages`, `series` and `volume` if any |
| `@book` | a whole book | `publisher`, `edition` if not the first |
| `@incollection` | a chapter in an edited book | `booktitle`, `publisher`, `pages`, `editor` if known |
| `@phdthesis`, `@mastersthesis` | a thesis | `school` |
| `@techreport` | a technical report | `institution`, `number` if any |
| `@misc` | an arXiv-only preprint, or anything else | `eprint` for arXiv, otherwise `howpublished` or `url` |

## BibTeX style

- The key of a paper with one author is the last name and the year, in lower case without accents or spaces: `bojanczyk2022`, `maclane1971`.
- The key of a paper with several authors is the first letter of every author's last name, in the order of the paper, in capitals without accents, and then the year: `BKW2012` for Barto, Kozik and Willard. A last name of several words counts once: Germerie Guizouarn gives `G`.
- If the key is taken, add b, c and so on: `BK2024b`.
- Never change the key of an existing entry, because articles may cite it.
- Give full first names where the paper does, with correct accents.
- Protect capitals in titles with braces: `{Boolean}`, `{CSP}`.
- Write page ranges with `--`.
- Leave out the abstract.

## Shown on the page

- `venue` is short: `STOC 2002`, `SIAM J. Comput.`
- `abstract` is the paper's own. If it has none, write two sentences and start them with "Summary:".
