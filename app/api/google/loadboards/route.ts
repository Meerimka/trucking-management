import { NextResponse } from "next/server";
import { google } from "googleapis";
import { getGoogleOAuthClient } from "../../../../lib/google";
import { loadGoogleTokens } from "../../../../lib/googleTokenStore";
import { getCurrentUserId } from "../../../../lib/session";
import type { Credentials } from "google-auth-library";

const MONTHS = [
    "JANUARY",
    "FEBRUARY",
    "MARCH",
    "APRIL",
    "MAY",
    "JUNE",
    "JULY",
    "AUGUST",
    "SEPTEMBER",
    "OCTOBER",
    "NOVEMBER",
    "DECEMBER",
];

interface Loadboard {
    id: string;
    name: string;
    year: number;
    month: number;
    label: string;
}

export async function GET() {
    try {
        const userId = await getCurrentUserId();

        if (!userId) {
            return NextResponse.json(
                { error: "Please sign in with Google" },
                { status: 401 }
            );
        }

        const tokens =
            await loadGoogleTokens<Credentials>(userId);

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

        const loadboards: Loadboard[] = [];
        let pageToken: string | undefined;

        do {
            const result = await drive.files.list({
                q: [
                    "mimeType = 'application/vnd.google-apps.spreadsheet'",
                    "trashed = false",
                ].join(" and "),
                fields: "nextPageToken,files(id,name)",
                pageSize: 100,
                pageToken,
            });

            for (const file of result.data.files ?? []) {
                if (!file.id || !file.name) continue;

                const match = file.name.trim().match(
                    /^(\d{4})\s+([a-z]+)\s+LOAD\s*BOARD$/i
                );

                if (!match) continue;

                const year = Number(match[1]);
                const monthName = match[2].toUpperCase();
                const month = MONTHS.indexOf(monthName) + 1;

                if (month === 0) continue;

                const label = new Date(
                    year,
                    month - 1,
                    1
                ).toLocaleDateString("en-US", {
                    month: "long",
                    year: "numeric",
                });

                loadboards.push({
                    id: file.id,
                    name: file.name,
                    year,
                    month,
                    label,
                });
            }

            pageToken =
                result.data.nextPageToken ?? undefined;

        } while (pageToken);

        // Sort newest month first
        loadboards.sort(
            (a, b) =>
                b.year - a.year || b.month - a.month
        );

        return NextResponse.json({ loadboards });

    } catch (error) {
        console.error("Loadboard search failed:", error);

        return NextResponse.json(
            { error: "Failed to retrieve loadboards" },
            { status: 500 }
        );
    }
}