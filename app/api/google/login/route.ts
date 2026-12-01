
import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { getGoogleOAuthClient } from "../../../../lib/google";

export async function GET() {
    try {
        const oauth2Client = getGoogleOAuthClient();

        const state = randomBytes(32).toString("hex");

        const authUrl = oauth2Client.generateAuthUrl({
            access_type: "offline",
            scope: [
                "openid",
                "email",
                "profile",
                "https://www.googleapis.com/auth/drive.readonly",
                "https://www.googleapis.com/auth/spreadsheets.readonly",
                "https://www.googleapis.com/auth/gmail.send",
            ],
            state,
            prompt: "consent select_account",
        });

        const response = NextResponse.redirect(authUrl);

        response.cookies.set("google_oauth_state", state, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/",
            maxAge: 600,
        });

        return response;
    } catch (error) {
        console.error("Google authentication error:", error);

        return NextResponse.json(
            { error: "Failed to start Google authentication" },
            { status: 500 }
        );
    }
}
