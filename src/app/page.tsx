import { redirect } from "next/navigation";
import { getOptionalSession } from "@/server/auth/guards";
import { pathFor } from "@/server/auth/permissions";

export default async function Home() {
  const session = await getOptionalSession();
  redirect(session ? pathFor(session) : "/login");
}
