/**
 * Eduverse API - Express + GraphQL + tRPC + Socket.io.
 * GraphQL /graphql, tRPC /trpc, REST /api/v1, WebSocket path /ws (Socket.io).
 */
import { createServer as createHttpServer } from "http";
import express from "express";
import cors from "cors";
import { ApolloServer } from "apollo-server-express";
import { readFileSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { Server as SocketServer } from "socket.io";
import { prisma } from "@eduverse/database";
import { resolvers } from "./resolvers.js";
import { createContext } from "./context.js";
import v1Router from "./routes/v1/index.js";
import * as trpcExpress from "@trpc/server/adapters/express";
import { appRouter } from "./trpc/root.js";
import { createTrpcContext } from "./trpc/context.js";
import { attachSocketNamespaces } from "./socket/index.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const typeDefs = readFileSync(
  path.join(__dirname, "schema.graphql"),
  "utf-8"
);

const corsOrigin = process.env.FRONTEND_ORIGIN || process.env.NEXTAUTH_URL || "*";
const app = express();
app.use(cors({ origin: corsOrigin, credentials: true }));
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
  context: async ({ req }) => createContext(prisma, req),
});

async function start() {
  await apollo.start();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  apollo.applyMiddleware({ app: app as any, path: "/graphql" });

  const port = Number(process.env.API_PORT) || 4000;
  // Route so Express does not handle /ws (Socket.io engine). If browser opens /ws or /ws/classroom
  // without Engine.io handshake, return friendly JSON instead of "Transport unknown".
  const httpServer = createHttpServer((req, res) => {
    const url = req.url ?? "";
    if (url.startsWith("/ws")) {
      const isEngineHandshake = url.includes("EIO=") || url.includes("transport=");
      if (req.method === "GET" && !isEngineHandshake) {
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(
          JSON.stringify({
            message:
              "Socket.io WebSocket endpoint. Do not open in browser; use the Socket.io client in your app.",
            path: "/ws",
            namespaces: ["/classroom", "/notifications"],
            example:
              'io("http://localhost:4000/classroom", { path: "/ws", query: { classId: "your-class-id" } })',
          })
        );
        return;
      }
      return; // let Socket.io handle real handshake/upgrade
    }
    app(req, res);
  });
  const io = new SocketServer(httpServer, {
    path: "/ws",
    cors: { origin: corsOrigin, credentials: true },
  });
  attachSocketNamespaces(io);

  httpServer.listen(port, () => {
    console.log(`Eduverse API listening on http://localhost:${port}`);
    console.log(`GraphQL: http://localhost:${port}/graphql`);
    console.log(`tRPC: http://localhost:${port}/trpc`);
    console.log(`WebSocket (Socket.io): path /ws — namespaces /classroom, /notifications`);
  });
}

start().catch(console.error);
