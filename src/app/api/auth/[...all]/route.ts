import { toNextJsHandler } from "better-auth/next-js";
import { getAuth } from "@/server/auth";

async function handle(request: Request) {
  const handlers = toNextJsHandler(getAuth());
  if (request.method === "GET") return handlers.GET(request);
  return handlers.POST(request);
}

export { handle as GET, handle as POST };