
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
                { error: "Please sign in with Google" },
                { status: 401 }
            );
        }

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

        const folders: { id: string; name: string }[] = [];
        let pageToken: string | undefined;

        // Get all accessible Google Drive folders
        do {
            const response = await drive.files.list({
                q: "mimeType = 'application/vnd.google-apps.folder' and trashed = false",
                fields: "nextPageToken,files(id,name)",
                pageSize: 100,
                pageToken,
            });

            for (const folder of response.data.files ?? []) {
                if (folder.id && folder.name) {
                    folders.push({
                        id: folder.id,
                        name: folder.name,
                    });
                }
            }

            pageToken = response.data.nextPageToken ?? undefined;
        } while (pageToken);

        let candidateDriverFolders = 0;

        // Count folders containing Google Sheets
        for (const folder of folders) {
            const response = await drive.files.list({
                q: [
                    `'${folder.id}' in parents`,
                    "mimeType = 'application/vnd.google-apps.spreadsheet'",
                    "trashed = false",
                ].join(" and "),
                fields: "files(id)",
                pageSize: 1,
            });

            if ((response.data.files ?? []).length > 0) {
                candidateDriverFolders++;
            }
        }

        return NextResponse.json({
            candidateDriverFolders,
            verifiedDrivers: null,
            totalGross: null,
            totalExpenses: null,
            totalNetPay: null,
        });
    } catch (error) {
        console.error("Dashboard summary failed:", error);

        return NextResponse.json(
            { error: "Failed to load dashboard summary" },
            { status: 500 }
        );
    }
}
