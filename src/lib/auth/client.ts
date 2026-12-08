"use client";

import { createAuthClient } from "better-auth/react";

/** Browser auth client. Same-origin, so no baseURL or secrets are needed here. */
export const authClient = createAuthClient();
