import { Router } from "express";
import { Controller } from "./controller.js";
import { AuthService } from "./services/auth.js";
import multer from "multer";

const upload = multer({ storage: multer.memoryStorage() });

export const router = Router();

// Healthcheck
router.get("/healthcheck", Controller.healthcheck);

// Read-only mode auth
router.get("/auth/status", AuthService.status);
router.post("/auth/unlock", AuthService.unlock);
router.post("/auth/lock", AuthService.lock);

// Typical vault CRUD
router.get("/papers", Controller.getPapers);
router.post("/papers", AuthService.requireAuth, Controller.addPaper);
router.patch("/papers/:id", AuthService.requireAuth, Controller.updatePaper);
router.delete("/papers/:id", AuthService.requireAuth, Controller.deletePaper);
router.post(
  "/papers/undo-delete",
  AuthService.requireAuth,
  Controller.undoDelete,
);

// Problems found in the vault
router.get("/check", AuthService.requireAuth, Controller.check);

// The instructions that an LLM needs to maintain the vault
router.get("/instructions", AuthService.requireAuth, Controller.instructions);

// Convert a vault from the old format
router.post("/migrate", AuthService.requireAuth, Controller.migrate);

// Attached files.
router.post(
  "/papers/:id/files",
  AuthService.requireAuth,
  upload.single("file"),
  Controller.addFile,
);
router.delete(
  "/papers/:id/files/:name",
  AuthService.requireAuth,
  Controller.deleteFile,
);
// Serves the file itself to the client's browser; gated inside the
// controller by READONLY_ALLOW_FILES rather than always requiring auth.
router.get("/papers/:id/files/:name/open", Controller.openFile);
