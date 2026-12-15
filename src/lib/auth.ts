import * as jwt from "jsonwebtoken";

export const AUTH_COOKIE = "auth";

const JWT_EXPIRES = process.env.JWT_EXPIRES ?? "7d";

// tajna se cita pri svakom pozivu, i ako ne postoji, server odbija da radi
function getSecret(): jwt.Secret {
  const s = process.env.JWT_SECRET;
  if (!s) throw new Error("JWT_SECRET is not set");
  return s;
}

export type JwtUserClaims = {
  id: string;
  email: string;
  ime?: string;
  prezime?: string;
  uloga?: string;
};

export function signAuthToken(claims: JwtUserClaims) {
  return jwt.sign({ ...claims }, getSecret(), {
    algorithm: "HS256",
    expiresIn: JWT_EXPIRES as jwt.SignOptions["expiresIn"],
    subject: claims.id,
  });
}

export function verifyAuthToken(token: string): JwtUserClaims {
  // prihvatamo samo HS256 (nikad "none" ni drugi algoritam)
  const payload = jwt.verify(token, getSecret(), {
    algorithms: ["HS256"],
  }) as jwt.JwtPayload & any;

  const id = (payload.sub ?? payload.id) as string | undefined;
  const email = payload.email as string | undefined;

  if (!id || !email) throw new Error("invalid token");

  return {
    id,
    email,
    ime: payload.ime ?? payload.name,
    prezime: payload.prezime,
    uloga: payload.uloga ?? payload.role,
  };
}

export function cookieOpts() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  };
}