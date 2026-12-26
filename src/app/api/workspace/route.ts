import type { NextRequest } from "next/server";
import { WorkspaceBody } from "@/db/bodies";
import { answer } from "@/db/errors";
import { readWorkspace, setContactLang, setLanguages } from "@/db/preferences";
import { getSession, getVisitor } from "@/db/session";
import { getSnapshot } from "@/db/state";

const read = async (id: string) => readWorkspace(id, (await getSnapshot(id)).createdAt ?? new Date().toISOString());

/** Languages, what works here, and what you have left today. */
export const GET = (req: NextRequest) => answer(async () => read((await getSession(req)).id));

export const POST = (req: NextRequest) => answer(async () => {
  const { id } = await getVisitor(req);
  const body = WorkspaceBody.parse(await req.json());
  if ("contactId" in body) await setContactLang(id, body.contactId, body.lang);
  else await setLanguages(id, body);
  return read(id);
});
