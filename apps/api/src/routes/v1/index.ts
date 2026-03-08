/**
 * REST v1 router: files and execute (requirements 4.2).
 * All v1 routes require auth: send Authorization: Bearer <token> (get token from Next.js GET /api/auth/api-token).
 */
import { Router } from "express";
import { requireAuth } from "../../middleware/requireAuth.js";
import filesRouter from "./files.js";
import executeRouter from "./execute.js";

const router: Router = Router();
router.use(requireAuth);
router.use("/files", filesRouter);
router.use("/execute", executeRouter);

export default router;
