import { NextResponse } from "next/server";
import { google } from "googleapis";
import { getGoogleOAuthClient } from "../../../../lib/google";
import { loadGoogleTokens } from "../../../../lib/googleTokenStore";
import { getCurrentUserId } from "../../../../lib/session";
import type { Credentials } from "google-auth-library";

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const name = searchParams.get("name")?.trim() ?? "";

        if (!name) {
            return NextResponse.json(
                { error: "Enter a driver name" },
                { status: 400 }
            );
        }

        // Identify the currently signed-in user
        const userId = await getCurrentUserId();

        if (!userId) {
            return NextResponse.json(
                { error: "Please sign in with Google" },
                { status: 401 }
            );
        }

// Load only this user's Google tokens
        const tokens = await loadGoogleTokens<Credentials>(userId);

        if (!tokens) {
            return NextResponse.json(
                { error: "Google account not connected" },
                { status: 401 }
            );
        }

        const auth = getGoogleOAuthClient();
        auth.setCredentials(tokens);

        const drive = google.drive({
            version: "v3",
            auth,
        });

        // Escape special characters for the Drive search query.
        const escapedName = name
            .replace(/\\/g, "\\\\")
            .replace(/'/g, "\\'");

        const drivers: { id: string; name: string }[] = [];
        let pageToken: string | undefined;

        do {
            const result = await drive.files.list({
                q: [
                    "mimeType = 'application/vnd.google-apps.folder'",
                    "trashed = false",
                    `name contains '${escapedName}'`,
                ].join(" and "),
                fields: "nextPageToken,files(id,name)",
                orderBy: "name",
                pageSize: 100,
                pageToken,
            });

            for (const folder of result.data.files ?? []) {
                if (folder.id && folder.name) {
                    drivers.push({
                        id: folder.id,
                        name: folder.name,
                    });
                }
            }

            pageToken = result.data.nextPageToken ?? undefined;
        } while (pageToken);

        return NextResponse.json({ drivers });
    } catch (error) {
        console.error("Google Drive driver search failed:", error);

        return NextResponse.json(
            { error: "Failed to search driver folders" },
            { status: 500 }
        );
    }
}