
import { NextResponse } from "next/server";
import { google } from "googleapis";
import type { Credentials } from "google-auth-library";

import { getCurrentUserId } from "../../../../lib/session";
import { getGoogleOAuthClient } from "../../../../lib/google";
import { loadGoogleTokens } from "../../../../lib/googleTokenStore";

export async function GET() {
    try {
        const userId = await getCurrentUserId();

        if (!userId) {
            return NextResponse.json(
                { authenticated: false },
                { status: 401 }
            );
        }

        const tokens = await loadGoogleTokens<Credentials>(userId);

        if (!tokens) {
            return NextResponse.json(
                { authenticated: false },
                { status: 401 }
            );
        }

        const auth = getGoogleOAuthClient();
        auth.setCredentials(tokens);

        const oauth2 = google.oauth2({
            version: "v2",
            auth,
        });

        const response = await oauth2.userinfo.get();

        return NextResponse.json({
            authenticated: true,
            user: {
                id: userId,
                name: response.data.name ?? "",
                email: response.data.email ?? "",
                picture: response.data.picture ?? "",
            },
        });
    } catch (error) {
        console.error("Failed to load user profile:", error);

        return NextResponse.json(
            { error: "Failed to load user profile" },
            { status: 500 }
        );
    }
}
