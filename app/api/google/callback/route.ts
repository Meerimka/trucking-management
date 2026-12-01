
import { NextRequest, NextResponse } from "next/server";
import { google } from "googleapis";
import { getGoogleOAuthClient } from "../../../../lib/google";
import {
    saveGoogleTokens,
    loadGoogleTokens,
} from "../../../../lib/googleTokenStore";
import {
    createSessionToken,
    SESSION_COOKIE_NAME,
} from "../../../../lib/session";
import type { Credentials } from "google-auth-library";

export async function GET(request: NextRequest) {
    const url = new URL(request.url);
    const state = url.searchParams.get("state");
    const code = url.searchParams.get("code");
    const savedState =
        request.cookies.get("google_oauth_state")?.value;

    if (!state || !savedState || state !== savedState || !code) {
        return NextResponse.json(
            { error: "Invalid Google OAuth callback" },
            { status: 400 }
        );
    }

    try {
        const oauth2Client = getGoogleOAuthClient();

        // Exchange authorization code for tokens
        const { tokens } = await oauth2Client.getToken(code);

        if (!tokens.id_token) {
            throw new Error("Google ID token is missing");
        }

        // Verify Google identity
        const ticket = await oauth2Client.verifyIdToken({
            idToken: tokens.id_token,
            audience: process.env.GOOGLE_CLIENT_ID!,
        });

        const payload = ticket.getPayload();
        const userId = payload?.sub;

        if (!userId) {
            throw new Error("Google user ID is missing");
        }

        // Preserve the existing refresh token if Google
        // does not issue a new one during reconnection
        const existingTokens =
            await loadGoogleTokens<Credentials>(userId);

        const mergedTokens: Credentials = {
            ...existingTokens,
            ...tokens,
            refresh_token:
                tokens.refresh_token ??
                existingTokens?.refresh_token,
        };

        // Save encrypted tokens for this Google user
        await saveGoogleTokens(userId, mergedTokens);

        // Create a signed session for this user
        const sessionToken = await createSessionToken(userId);

        const response = NextResponse.redirect(
            new URL("/drivers?google=connected", request.url)
        );

        response.cookies.set(
            SESSION_COOKIE_NAME,
            sessionToken,
            {
                httpOnly: true,
                secure: process.env.NODE_ENV === "production",
                sameSite: "lax",
                path: "/",
                maxAge: 60 * 60 * 24 * 7,
            }
        );

        response.cookies.delete("google_oauth_state");

        return response;
    } catch (error) {
        console.error("Google OAuth callback failed:", error);

        return NextResponse.json(
            { error: "Google authentication failed" },
            { status: 500 }
        );
    }
}
