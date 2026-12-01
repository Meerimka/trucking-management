
import "server-only";

import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";

const COOKIE_NAME = "trucking_session";

function getSessionSecret() {
    const secret = process.env.SESSION_SECRET;

    if (!secret || secret.length < 32) {
        throw new Error(
            "SESSION_SECRET must be at least 32 characters"
        );
    }

    return new TextEncoder().encode(secret);
}

export async function createSessionToken(
    userId: string
): Promise<string> {
    return new SignJWT({})
        .setProtectedHeader({ alg: "HS256" })
        .setSubject(userId)
        .setIssuedAt()
        .setExpirationTime("7d")
        .sign(getSessionSecret());
}

export async function getCurrentUserId():
    Promise<string | null> {
    const cookieStore = await cookies();

    const token = cookieStore.get(COOKIE_NAME)?.value;

    if (!token) {
        return null;
    }

    try {
        const { payload } = await jwtVerify(
            token,
            getSessionSecret(),
            { algorithms: ["HS256"] }
        );

        return payload.sub ?? null;
    } catch {
        return null;
    }
}

export const SESSION_COOKIE_NAME = COOKIE_NAME;
