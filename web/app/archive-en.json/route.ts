import { listedPosts } from "@/lib/content";
import { cardFor } from "@/lib/archive";

export const dynamic = "force-static";
export function GET() {
  return Response.json(listedPosts("en").map(cardFor));
}
