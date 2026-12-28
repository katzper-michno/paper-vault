import express from "express";
import cors from "cors";
import { router } from "./router.js";
import { OriginService } from "./services/origin.js";
import { VaultService } from "./services/vault.js";

VaultService.writeInstructions();

const app = express();

app.use(OriginService.rejectForeignOrigins);
app.use(cors({ origin: OriginService.allowedOrigins(), credentials: true }));
app.use(express.json({ limit: "1mb" }));
app.use("/api", router);

app.listen(process.env.BACKEND_PORT, () => {
  console.log(
    `Papervault server running on http://localhost:${process.env.BACKEND_PORT}`,
  );
});
