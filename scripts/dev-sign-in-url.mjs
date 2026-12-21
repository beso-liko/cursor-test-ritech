// Prints a one-time sign-in URL for the E2E Clerk test user (local visual QA only).
import { createClerkClient } from "@clerk/backend";
import fs from "fs";

for (const line of fs.readFileSync(".env.local", "utf8").split(/\r?\n/)) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
}

const client = createClerkClient({ secretKey: process.env.CLERK_SECRET_KEY });
const { data: users } = await client.users.getUserList({
  emailAddress: [process.env.E2E_CLERK_USER_EMAIL],
});
if (!users.length) throw new Error("E2E user not found");
const token = await client.signInTokens.createSignInToken({
  userId: users[0].id,
  expiresInSeconds: 300,
});
const base = process.argv[2] ?? "http://localhost:3000";
console.log(`${base}/sign-in?__clerk_ticket=${token.token}`);
