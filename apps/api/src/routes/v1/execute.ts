/**
 * REST stubs: code execution (requirements 4.2).
 * All routes require auth (requireAuth on v1 router). Jobs are scoped to authenticated user.
 */
import { Router, type Request, type Response } from "express";

const router: Router = Router();

type JobStatus = "queued" | "running" | "completed" | "failed";
const jobs = new Map<string, { userId: string; status: JobStatus; result?: string; error?: string }>();

router.post("/code", (req: Request, res: Response) => {
  const userId = (req as Request & { user?: { id: string } }).user?.id;
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const body = req.body as { code?: string; language?: string };
  const jobId = `job-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  jobs.set(jobId, { userId, status: "queued" });
  res.status(202).json({ jobId });
});

router.get("/status/:jobId", (req: Request, res: Response) => {
  const userId = (req as Request & { user?: { id: string } }).user?.id;
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const job = jobs.get(req.params.jobId);
  if (!job || job.userId !== userId) {
    res.status(404).json({ error: "Job not found" });
    return;
  }
  res.json({
    jobId: req.params.jobId,
    status: job.status,
    result: job.result,
    error: job.error,
  });
});

export default router;
