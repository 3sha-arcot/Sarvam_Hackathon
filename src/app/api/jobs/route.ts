import type { NextRequest } from "next/server";
import { answer } from "@/db/errors";
import { jobsOf } from "@/db/jobs";
import { getSession } from "@/db/session";

/** Every job on this board, so a page that was closed can pick up where it was. */
export const GET = (req: NextRequest) => answer(async () => jobsOf((await getSession(req)).id));
