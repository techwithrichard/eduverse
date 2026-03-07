/**
 * tRPC root router: merges all sub-routers for type-safe API.
 */
import { router } from "./trpc.js";
import { institutionRouter } from "./routers/institution.js";
import { usersRouter } from "./routers/users.js";
import { sectionsRouter } from "./routers/sections.js";

export const appRouter = router({
  institution: institutionRouter,
  users: usersRouter,
  sections: sectionsRouter,
});

export type AppRouter = typeof appRouter;
