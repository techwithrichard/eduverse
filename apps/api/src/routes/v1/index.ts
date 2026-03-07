/**
 * REST v1 router: files and execute (requirements 4.2).
 */
import { Router } from "express";
import filesRouter from "./files.js";
import executeRouter from "./execute.js";

const router: Router = Router();
router.use("/files", filesRouter);
router.use("/execute", executeRouter);

export default router;
