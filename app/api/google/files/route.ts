
import { NextResponse } from "next/server";
import { google } from "googleapis";
import type { Credentials } from "google-auth-library";

import { getGoogleOAuthClient } from "../../../../lib/google";
import { loadGoogleTokens } from "../../../../lib/googleTokenStore";
import { getCurrentUserId } from "../../../../lib/session";

export async function GET(request: Request) {
    try {
        // Get the authenticated Google user
        const userId = await getCurrentUserId();

        if (!userId) {
            return NextResponse.json(
                { error: "Please sign in with Google" },
                { status: 401 }
            );
        }

        const { searchParams } = new URL(request.url);
        const folderId = searchParams.get("folderId")?.trim();

        if (!folderId || !/^[a-zA-Z0-9_-]+$/.test(folderId)) {
            return NextResponse.json(
                { error: "A valid driver folder ID is required" },
                { status: 400 }
            );
        }

        // Load tokens for the current user only
        const tokens = await loadGoogleTokens<Credentials>(userId);

        if (!tokens) {
            return NextResponse.json(
                { error: "Google account is not connected" },
                { status: 401 }
            );
        }

        const auth = getGoogleOAuthClient();
        auth.setCredentials(tokens);

        const drive = google.drive({
            version: "v3",
            auth,
        });

        const result = await drive.files.list({
            q: `'${folderId}' in parents and mimeType = 'application/vnd.google-apps.spreadsheet' and trashed = false`,
            pageSize: 100,
        });

        return NextResponse.json({
            files: result.data.files ?? [],
        });
    } catch (error) {
        console.error("Google Drive request failed:", error);

        return NextResponse.json(
            { error: "Failed to read Google Drive files" },
            { status: 500 }
        );
    }
}
