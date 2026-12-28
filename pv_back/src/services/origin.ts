import { Request, Response, NextFunction } from "express";

// Origins allowed to talk to the backend from a browser: the local frontend,
// plus any listed in ALLOWED_ORIGINS (comma-separated) for hosted setups.
const allowedOrigins = (): string[] => {
  const port = process.env.FRONTEND_PORT || "5173";
  const extra = (process.env.ALLOWED_ORIGINS ?? "")
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean);

  return [`http://localhost:${port}`, `http://127.0.0.1:${port}`, ...extra];
};

// CORS headers alone only stop other websites from reading responses. Simple
// requests (e.g. form posts) would still be executed, so reject them outright.
// Requests without an Origin header don't come from another site's scripts.
const rejectForeignOrigins = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const origin = req.headers.origin;
  if (!origin || allowedOrigins().includes(origin)) return next();

  res.status(403).json({
    message: `Origin ${origin} is not allowed. Add it to ALLOWED_ORIGINS in pv.config.json if this is your own frontend.`,
  });
};

export const OriginService = {
  allowedOrigins,
  rejectForeignOrigins,
};
