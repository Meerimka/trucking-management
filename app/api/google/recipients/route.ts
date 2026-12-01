
import { NextResponse } from "next/server";
import { google } from "googleapis";
import type { Credentials } from "google-auth-library";

import { getGoogleOAuthClient } from "../../../../lib/google";
import { loadGoogleTokens } from "../../../../lib/googleTokenStore";
import { getCurrentUserId } from "../../../../lib/session";

type Recipient = {
    email: string;
    name: string;
    type: string;
    role: string;
};

export async function GET(request: Request) {
    try {
        // Identify the signed-in user
        const userId = await getCurrentUserId();

        if (!userId) {
            return NextResponse.json(
                { error: "Please sign in with Google" },
                { status: 401 }
            );
        }

        const { searchParams } = new URL(request.url);
        const spreadsheetId =
            searchParams.get("spreadsheetId")?.trim();

        if (
            !spreadsheetId ||
            !/^[a-zA-Z0-9_-]+$/.test(spreadsheetId)
        ) {
            return NextResponse.json(
                { error: "A valid spreadsheet ID is required" },
                { status: 400 }
            );
        }

        // Load tokens for this user only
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

        const recipients = new Map<string, Recipient>();
        let pageToken: string | undefined;

        do {
            const result = await drive.permissions.list({
                fileId: spreadsheetId,
                supportsAllDrives: true,
                fields:
                    "nextPageToken,permissions(emailAddress,displayName,type,role,deleted)",
                pageSize: 100,
                pageToken,
            });

            for (const permission of result.data.permissions ?? []) {
                const email = permission.emailAddress?.trim();

                if (
                    !email ||
                    permission.deleted ||
                    !["user", "group"].includes(permission.type ?? "")
                ) {
                    continue;
                }

                recipients.set(email.toLowerCase(), {
                    email,
                    name: permission.displayName ?? "",
                    type: permission.type ?? "",
                    role: permission.role ?? "",
                });
            }

            pageToken = result.data.nextPageToken ?? undefined;
        } while (pageToken);

        return NextResponse.json({
            recipients: Array.from(recipients.values()).sort(
                (a, b) => a.email.localeCompare(b.email)
            ),
        });
    } catch (error) {
        console.error(
            "Failed to load spreadsheet recipients:",
            error
        );

        return NextResponse.json(
            {
                error: "Failed to load spreadsheet sharing email addresses",
            },
            { status: 500 }
        );
    }
}
