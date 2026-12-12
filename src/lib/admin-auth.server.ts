import { createHmac, timingSafeEqual } from "node:crypto";
import { cloudinaryIsConfigured } from "./cloudinary.server";

const COOKIE_NAME = "tony-admin-session";
const SESSION_SECONDS = 60 * 60 * 12;

function getSecret() {
  return process.env["ADMIN_SESSION_SECRET"];
}

export function adminIsConfigured() {
  return Boolean(process.env["ADMIN_PASSWORD"] && getSecret() && process.env["DATABASE_URL"] && cloudinaryIsConfigured());
}

function signature(payload: string, secret: string) {
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

export function createAdminCookie() {
  const secret = getSecret();
  if (!secret) throw new Error("The admin session secret is not configured.");
  const expiresAt = Math.floor(Date.now() / 1000) + SESSION_SECONDS;
  const payload = String(expiresAt);
  const value = `${payload}.${signature(payload, secret)}`;
  const secure = process.env["NODE_ENV"] === "production" ? "; Secure" : "";
  return `${COOKIE_NAME}=${value}; HttpOnly; Path=/; SameSite=Strict; Max-Age=${SESSION_SECONDS}${secure}`;
}

export function clearAdminCookie() {
  const secure = process.env["NODE_ENV"] === "production" ? "; Secure" : "";
  return `${COOKIE_NAME}=; HttpOnly; Path=/; SameSite=Strict; Max-Age=0${secure}`;
}

export function hasAdminSession(request: Request) {
  const secret = getSecret();
  if (!secret) return false;
  const cookieHeader = request.headers.get("cookie") ?? "";
  const cookie = cookieHeader.split(";").map((part) => part.trim()).find((part) => part.startsWith(`${COOKIE_NAME}=`));
  const value = cookie?.slice(COOKIE_NAME.length + 1);
  if (!value) return false;
  const [expiresAt, receivedSignature, ...extra] = value.split(".");
  if (!expiresAt || !receivedSignature || extra.length > 0 || Number(expiresAt) <= Math.floor(Date.now() / 1000)) return false;
  const expected = Buffer.from(signature(expiresAt, secret));
  const received = Buffer.from(receivedSignature);
  return expected.length === received.length && timingSafeEqual(expected, received);
}

export function verifyAdminPassword(candidate: string) {
  const password = process.env["ADMIN_PASSWORD"];
  const secret = getSecret();
  if (!password || !secret) return false;
  const expected = createHmac("sha256", secret).update(password).digest();
  const received = createHmac("sha256", secret).update(candidate).digest();
  return timingSafeEqual(expected, received);
}

export function hasSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}
