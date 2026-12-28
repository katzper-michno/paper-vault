/**
 * A small parser for a single BibTeX entry. It is only used to check entries:
 * the stored text itself is never rewritten.
 */
export interface BibTeXEntry {
  type: string;
  key: string;
  fields: Record<string, string>;
}

const parse = (source: string): BibTeXEntry => {
  let pos = 0;

  const fail = (message: string): never => {
    throw new Error(message);
  };

  const skipSpace = () => {
    while (/\s/.test(source[pos] ?? "")) pos++;
  };

  const expect = (char: string) => {
    skipSpace();
    if (source[pos] !== char) {
      fail(`expected "${char}" but found "${source[pos] ?? "the end"}"`);
    }
    pos++;
  };

  const readWhile = (pattern: RegExp): string => {
    skipSpace();
    const start = pos;
    while (pos < source.length && pattern.test(source[pos])) pos++;
    return source.slice(start, pos);
  };

  // Reads up to the closing delimiter that is not nested in braces.
  const readDelimited = (close: string): string => {
    const start = ++pos;
    let depth = 0;
    for (; pos < source.length; pos++) {
      const char = source[pos];
      if (char === "\\") pos++;
      else if (depth === 0 && char === close) return source.slice(start, pos++);
      else if (char === "{") depth++;
      else if (char === "}" && --depth < 0) break;
    }
    return fail("unbalanced braces");
  };

  const readValue = (): string => {
    let value = "";
    do {
      skipSpace();
      if (source[pos] === "#") pos++;
      skipSpace();
      if (source[pos] === "{") value += readDelimited("}");
      else if (source[pos] === '"') value += readDelimited('"');
      else value += readWhile(/[\w.\-]/) || fail("a field has no value");
      skipSpace();
    } while (source[pos] === "#");
    return value.replace(/\s+/g, " ").trim();
  };

  expect("@");
  const type = readWhile(/[a-z]/i).toLowerCase() || fail("no entry type");
  expect("{");
  const key = readWhile(/[^\s,{}]/) || fail("no citation key");

  const fields: Record<string, string> = {};
  for (;;) {
    skipSpace();
    if (source[pos] === "}") break;
    expect(",");
    skipSpace();
    if (source[pos] === "}") break;
    const name = readWhile(/[\w\-]/).toLowerCase() || fail("no field name");
    expect("=");
    if (name in fields) fail(`the field "${name}" appears twice`);
    fields[name] = readValue();
  }
  pos++;
  skipSpace();
  if (pos < source.length) fail("there is text after the entry");

  return { type, key, fields };
};

const LETTERS: Record<string, string> = {
  ł: "l",
  ø: "o",
  đ: "d",
  ß: "ss",
  æ: "ae",
  œ: "oe",
  ı: "i",
};

/** Reduces text (LaTeX or plain) to bare letters and digits for comparison. */
const normalize = (text: string): string =>
  text
    .replace(/\\(ss|ae|oe|[loijd])(?![a-z])/gi, "$1")
    .replace(/\\[a-z]+|\\./gi, "")
    .toLowerCase()
    .replace(/[łøđßæœı]/g, (char) => LETTERS[char])
    .normalize("NFKD")
    // Greek letters are commands such as \beta in BibTeX, which are gone by now.
    .replace(/\p{Script=Greek}|[^\p{L}\p{N}]/gu, "");

export const BibTeXService = { parse, normalize };
