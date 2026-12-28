import { Request, Response } from "express";
import { PaperWithFiles, VaultError } from "./types.js";
import { VaultService } from "./services/vault.js";
import { AuthService } from "./services/auth.js";

// Runs a handler and turns whatever it throws into a JSON response. Only the
// messages of VaultErrors are meant for the user.
const handle =
  (handler: (req: Request, res: Response) => void) =>
  (req: Request, res: Response) => {
    try {
      handler(req, res);
    } catch (error: any) {
      if (error instanceof VaultError) {
        res
          .status(error.status)
          .json({ message: error.message, code: error.code });
        return;
      }
      console.log(`[Controller] ${req.method} ${req.path} failed:`, error);
      res.status(500).json({ message: "Internal server error" });
    }
  };

const healthcheck = handle((_, res) => {
  res.status(200).json({ message: "PaperVault service is OK:)" });
});

const sanitizeForReadOnly = (paper: PaperWithFiles): PaperWithFiles => {
  const sanitized = { ...paper };
  delete sanitized.review;
  delete sanitized.searched;
  if (!AuthService.allowNotesInReadOnly()) delete sanitized.note;
  if (!AuthService.allowFilesInReadOnly()) sanitized.files = [];
  return sanitized;
};

const getPapers = handle((req, res) => {
  const papers = VaultService.getPapers();
  res
    .status(200)
    .json(
      AuthService.isAuthenticated(req)
        ? papers
        : papers.map(sanitizeForReadOnly),
    );
});

const addPaper = handle((req, res) => {
  res.status(201).json(VaultService.addPaper(req.body));
});

const updatePaper = handle((req, res) => {
  res
    .status(200)
    .json(VaultService.updatePaper(req.params.id as string, req.body));
});

const deletePaper = handle((req, res) => {
  VaultService.deletePaper(req.params.id as string);
  res.status(204).end();
});

const undoDelete = handle((_, res) => {
  res.status(200).json(VaultService.restoreLastDeleted());
});

const check = handle((_, res) => {
  res.status(200).json(VaultService.check());
});

const instructions = handle((_, res) => {
  res.status(200).json(VaultService.getInstructions());
});

const migrate = handle((_, res) => {
  res.status(200).json({ converted: VaultService.migrate() });
});

const addFile = handle((req, res) => {
  if (!req.file) throw new VaultError(400, "No file to add");
  res
    .status(200)
    .json({ name: VaultService.addFile(req.params.id as string, req.file) });
});

const deleteFile = handle((req, res) => {
  VaultService.deleteFile(req.params.id as string, req.params.name as string);
  res.status(204).end();
});

const openFile = handle((req, res) => {
  if (
    !AuthService.isAuthenticated(req) &&
    !AuthService.allowFilesInReadOnly()
  ) {
    throw new VaultError(
      401,
      "This vault is read-only. Unlock full access to view attached files.",
    );
  }
  res.sendFile(
    VaultService.getFilePath(
      req.params.id as string,
      req.params.name as string,
    ),
  );
});

export const Controller = {
  healthcheck,
  getPapers,
  addPaper,
  updatePaper,
  deletePaper,
  undoDelete,
  check,
  instructions,
  migrate,
  addFile,
  deleteFile,
  openFile,
};
