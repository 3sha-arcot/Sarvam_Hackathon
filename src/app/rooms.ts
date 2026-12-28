import { roomsEnabled } from "@/db/rooms";

/** Is Panchayat open here? Read at build time, like the other switches on the home page, so deploy again after changing one. */
export const ROOMS = roomsEnabled() && (process.env.NODE_ENV !== "production" || process.env.DB_EXTRAS === "1");
