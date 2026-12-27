import { text } from "node:stream/consumers";
import { loadEnv, type Plugin } from "vite";

// Runs api/ai.ts while developing. On Vercel it runs by itself.
export function devApi(): Plugin {
  return {
    name: "dev-api",
    configureServer(server) {
      const { mode, envDir } = server.config;
      Object.assign(
        process.env,
        loadEnv(mode, envDir || server.config.root, [
          "GEMINI_",
          "FIREBASE_SERVICE_ACCOUNT",
          "VITE_FIREBASE_PROJECT_ID",
        ]),
      );
      if (mode === "emulators") {
        process.env.VITE_FIREBASE_PROJECT_ID = "demo-cashcompass";
        process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8080";
      }

      server.middlewares.use("/api/ai", async (request, response, next) => {
        try {
          if (request.method !== "POST") {
            response.writeHead(404).end();
            return;
          }
          const { POST } = await server.ssrLoadModule("/api/ai.ts");
          const answer: Response = await POST(
            new Request("http://localhost/api/ai", {
              method: "POST",
              headers: { authorization: request.headers.authorization ?? "" },
              body: await text(request),
            }),
          );
          response
            .writeHead(answer.status, { "content-type": "application/json" })
            .end(await answer.text());
        } catch (error) {
          next(error);
        }
      });
    },
  };
}
