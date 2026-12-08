import "server-only";
import type { Collection, ObjectId } from "mongodb";
import { db } from "./mongodb";

/**
 * Better Auth's `user` collection (read-only use from app code; Better Auth
 * owns writes except the admin fields set through its internal adapter).
 */
export interface UserDoc {
  _id: ObjectId;
  email: string;
  name: string;
  emailVerified: boolean;
  image?: string | null;
  createdAt: Date;
  updatedAt: Date;
  /** Added by the admin plugin. */
  role?: string | null;
  banned?: boolean | null;
  banReason?: string | null;
  banExpires?: Date | null;
}

export const users = (): Collection<UserDoc> => db.collection<UserDoc>("user");
