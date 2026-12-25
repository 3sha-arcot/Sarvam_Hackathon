import type { NextRequest } from "next/server";
import { answer } from "@/db/errors";
import { getSession } from "@/db/session";
import { getState } from "@/db/state";

export const GET = (req: NextRequest) => answer(async () => getState((await getSession(req)).id));
