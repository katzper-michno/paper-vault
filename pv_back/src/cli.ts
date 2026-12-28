import { readFileSync } from "node:fs";
import { VaultError } from "./types.js";
import { VaultService } from "./services/vault.js";

const USAGE = `Usage:
  pv                          start the app
  pv check                    check every entry in the vault
  pv list                     list ids, years and titles
  pv show <id>                print one entry
  pv add <file.json>          add an entry
  pv update <id> <file.json>  change the given fields of an entry
  pv migrate                  convert a vault from the old format

Use - instead of a file to read from standard input.`;

const readJson = (file: string | undefined): any => {
  if (!file) throw new VaultError(400, USAGE);
  const text = readFileSync(file === "-" ? 0 : file, "utf-8");
  try {
    return JSON.parse(text);
  } catch (error: any) {
    throw new VaultError(400, `Not valid JSON: ${error.message}`);
  }
};

const printProblems = (id?: string) => {
  const problems = VaultService.check().filter((p) => !id || p.id === id);
  for (const { level, id, message } of problems) {
    console.log(
      `${level.toUpperCase().padEnd(5)}  ${id ?? "vault"}: ${message}`,
    );
  }
  const errors = problems.filter((p) => p.level === "error").length;
  if (!id) {
    console.log(`${errors} errors, ${problems.length - errors} to do`);
  }
  return errors;
};

const run = ([command, ...args]: string[]) => {
  switch (command) {
    case "check":
      if (printProblems() > 0) process.exitCode = 1;
      return;
    case "list":
      for (const paper of VaultService.getPapers()) {
        console.log(`${paper.id}  ${paper.year}  ${paper.title}`);
      }
      return;
    case "show": {
      if (!args[0]) throw new VaultError(400, USAGE);
      console.log(JSON.stringify(VaultService.getPaper(args[0]), null, 2));
      return;
    }
    case "add": {
      const paper = VaultService.addPaper(readJson(args[0]));
      console.log(`Added ${paper.id}. Its files go to files/${paper.id}/`);
      printProblems(paper.id);
      return;
    }
    case "update": {
      const changes = readJson(args[1]);
      if (changes && typeof changes === "object" && "note" in changes) {
        throw new VaultError(400, "Notes can only be changed in the app");
      }
      VaultService.updatePaper(args[0], changes);
      console.log(`Updated ${args[0]}`);
      printProblems(args[0]);
      return;
    }
    case "migrate": {
      const count = VaultService.migrate();
      console.log(
        count > 0
          ? `Converted ${count} entries. The old vault.json is in .backups/`
          : "The vault already uses the current format",
      );
      return;
    }
    case "help":
    case "--help":
      console.log(USAGE);
      return;
    default:
      throw new VaultError(400, USAGE);
  }
};

try {
  run(process.argv.slice(2));
} catch (error: any) {
  console.error(error.message);
  process.exitCode = 1;
}
