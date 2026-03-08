/**
 * REST stubs: file upload and download (requirements 4.2).
 * SECURITY: Add authentication middleware before production use.
 */
import { Router, type Request, type Response } from "express";
import multer from "multer";

const router: Router = Router();
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE },
});

// Stub store (in-memory); replace with real storage in production
const fileMeta = new Map<string, { name: string; mime: string; size: number }>();

/** Sanitize filename for Content-Disposition to prevent header injection. */
function safeFilename(name: string): string {
  return name
    .replace(/[\r\n"]/g, "_")
    .slice(0, 255) || "download";
}

router.post("/upload", upload.single("file"), (req: Request, res: Response) => {
  const file = req.file;
  if (!file) {
    res.status(400).json({ error: "Missing file" });
    return;
  }
  const id = `file-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  const safeName = safeFilename(file.originalname || "file");
  fileMeta.set(id, { name: safeName, mime: file.mimetype, size: file.size });
  res.status(201).json({ id, name: safeName, size: file.size });
});

router.get("/:id/download", (req: Request, res: Response) => {
  const meta = fileMeta.get(req.params.id);
  if (!meta) {
    res.status(404).json({ error: "File not found" });
    return;
  }
  res.setHeader("Content-Disposition", `attachment; filename="${meta.name}"`);
  res.setHeader("Content-Type", meta.mime);
  res.status(200).end(); // Stub: no body; real impl would stream file
});

export default router;
