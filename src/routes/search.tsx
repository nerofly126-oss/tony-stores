import { createFileRoute, redirect } from "@tanstack/react-router";
import { z } from "zod";

export const Route = createFileRoute("/search")({
  validateSearch: z.object({ q: z.string().catch("").default("") }),
  beforeLoad: ({ search }) => {
    throw redirect({ to: "/discover", search: { q: search.q || undefined } });
  },
});
