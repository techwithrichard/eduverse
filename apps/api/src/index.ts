/**
 * Eduverse API - Express + GraphQL server.
 * GraphQL at /graphql; REST and WebSocket in later phases.
 */
import express from "express";
import cors from "cors";
import { ApolloServer } from "apollo-server-express";
import { readFileSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { prisma } from "@eduverse/database";
import { resolvers } from "./resolvers.js";
import { createContext } from "./context.js";
import v1Router from "./routes/v1/index.js";
import * as trpcExpress from "@trpc/server/adapters/express";
import { appRouter } from "./trpc/root.js";
import { createTrpcContext } from "./trpc/context.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const typeDefs = readFileSync(
  path.join(__dirname, "schema.graphql"),
  "utf-8"
);

const app = express();
app.use(cors());
app.use(express.json());
app.use("/api/v1", v1Router);
app.use(
  "/trpc",
  trpcExpress.createExpressMiddleware({
    router: appRouter,
    createContext: createTrpcContext,
  })
);

const apollo = new ApolloServer({
  typeDefs,
  resolvers,
  context: () => createContext(prisma),
});

async function start() {
  await apollo.start();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
apollo.applyMiddleware({ app: app as any, path: "/graphql" });

  const port = Number(process.env.API_PORT) || 4000;
  app.listen(port, () => {
    console.log(`Eduverse API listening on http://localhost:${port}`);
    console.log(`GraphQL: http://localhost:${port}/graphql`);
  console.log(`tRPC: http://localhost:${port}/trpc`);
  });
}

start().catch(console.error);
