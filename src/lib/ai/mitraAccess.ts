import { NextRequest, NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { adminAuth, adminDb } from "@/lib/firebaseAdmin";
import { checkMemoryRateLimit, getClientIp } from "@/lib/rateLimit";

const digest = (key: string) => createHash("sha256").update(key).digest("hex");
export const historyRef = (uid: string) => adminDb.collection("mitra_history").doc(digest(uid));
export const reply = (message: string, status = 200, login = false, retry = 0) =>
  NextResponse.json({message, login}, {status, headers: {"Cache-Control":"private, no-store",
    ...(retry ? {"Retry-After": String(retry)} : {})}});

export async function access(req: NextRequest, history = false) {
  const ip = digest(req.headers.get("x-vercel-forwarded-for")?.split(",")[0].trim() && process.env.VERCEL
    ? req.headers.get("x-vercel-forwarded-for")!.split(",")[0].trim() : getClientIp(req));
  if (!checkMemoryRateLimit("mitra-"+ip, 30, 60000).allowed)
    return reply("Too many requests. Please wait a minute.",429,false,60);
  const token = req.headers.get("authorization");
  let uid = "";
  if (token) {
    try {
      if (!token.startsWith("Bearer ")) throw Error();
      uid = (await adminAuth.verifyIdToken(token.slice(7), true)).uid;
    } catch { return reply("Please sign in again.",401,true); }
  }
  if (history) return uid || reply("Sign in to see your chats.",401,true);

  const limits = [
    {id:"burst-"+ip, max:12, ms:60000},
    {id:uid ? "account-"+digest(uid) : "guest-"+ip, max:uid ? 40 : 7, ms:86400000},
    {id:"total", max: Number(process.env.MITRA_HOURLY_LIMIT) || 100, ms:3600000},
  ];
  const refs = limits.map(l=>adminDb.collection("rate_limits").doc("mitra-"+l.id));
  const blocked = await adminDb.runTransaction(async tx => {
    const snapshots = await tx.getAll(...refs);
    const now = Date.now();
    const next = snapshots.map((doc,i) => {
      const current = doc.data();
      const active = current && current.resetAt > now;
      return {count: active ? Number(current.count)+1 : 1,
        resetAt: active ? current.resetAt : now+limits[i].ms, last:now};
    });
    for (const [i,record] of next.entries()) {
      if (record.count > limits[i].max)
        return {login: !uid && i===1, seconds: Math.ceil((record.resetAt-now)/1000)};
    }
    refs.forEach((ref,i)=>tx.set(ref,next[i]));
    return null;
  });
  if (blocked) return reply(blocked.login ? "You’ve used the 7 free questions on this network. Sign in to continue." :
    "Please try again in " + (blocked.seconds < 60 ? blocked.seconds+" seconds." : Math.ceil(blocked.seconds/60)+" minutes."),
    429,blocked.login,blocked.seconds);
  return uid;
}
