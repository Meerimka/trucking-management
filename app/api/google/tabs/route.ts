
import { NextResponse } from "next/server";
import { google } from "googleapis";
import type { Credentials } from "google-auth-library";

import { getGoogleOAuthClient } from "../../../../lib/google";
import { loadGoogleTokens } from "../../../../lib/googleTokenStore";
import { getCurrentUserId } from "../../../../lib/session";

export async function GET(request: Request) {
    try {
        // Identify the currently signed-in user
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

        // Load tokens belonging to this Google user
        const tokens = await loadGoogleTokens<Credentials>(userId);

        if (!tokens) {
            return NextResponse.json(
                { error: "Google account not connected" },
                { status: 401 }
            );
        }

        const auth = getGoogleOAuthClient();
        auth.setCredentials(tokens);

        const sheets = google.sheets({
            version: "v4",
            auth,
        });

        const result = await sheets.spreadsheets.get({
            spreadsheetId,
            fields: "properties(title),sheets(properties(sheetId,title))",
        });

        const tabs = (result.data.sheets ?? []).flatMap((sheet) => {
            const id = sheet.properties?.sheetId;
            const name = sheet.properties?.title;

            if (id == null || !name) {
                return [];
            }

            return [{ id: String(id), name }];
        });

        return NextResponse.json({
            spreadsheet: result.data.properties?.title ?? "",
            tabs,
        });
    } catch (error) {
        console.error("Google Sheets tabs request failed:", error);

        return NextResponse.json(
            { error: "Failed to load statement tabs" },
            { status: 500 }
        );
    }
}
