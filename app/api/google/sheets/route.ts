
import { NextResponse } from "next/server";
import { google } from "googleapis";
import type { Credentials } from "google-auth-library";

import { getGoogleOAuthClient } from "../../../../lib/google";
import { loadGoogleTokens } from "../../../../lib/googleTokenStore";
import { getCurrentUserId } from "../../../../lib/session";
import { parseStatement } from "../../../../lib/parseStatement";

export async function GET(request: Request) {
    try {
        // Identify the currently signed-in Google user
        const userId = await getCurrentUserId();

        if (!userId) {
            return NextResponse.json(
                { error: "Please sign in with Google" },
                { status: 401 }
            );
        }

        const { searchParams } = new URL(request.url);

        const requestedSpreadsheetId =
            searchParams.get("spreadsheetId")?.trim();

        const requestedSheetId = searchParams.get("sheetId");

        if (
            !requestedSpreadsheetId ||
            !/^[a-zA-Z0-9_-]+$/.test(requestedSpreadsheetId) ||
            requestedSheetId === null ||
            !/^\d+$/.test(requestedSheetId)
        ) {
            return NextResponse.json(
                {
                    error: "Select a monthly spreadsheet and weekly statement",
                },
                { status: 400 }
            );
        }

        // Load Google tokens for this user only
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

        const spreadsheetId = requestedSpreadsheetId;

        // Retrieve spreadsheet metadata
        const result = await sheets.spreadsheets.get({
            spreadsheetId,
            fields: "properties(title),sheets(properties(sheetId,title))",
        });

        // Find selected weekly statement
        const selectedSheet = result.data.sheets?.find(
            (sheet) =>
                String(sheet.properties?.sheetId) === requestedSheetId
        );

        const sheetTitle = selectedSheet?.properties?.title;

        if (!sheetTitle) {
            return NextResponse.json(
                { error: "Selected weekly statement was not found" },
                { status: 404 }
            );
        }

        const escapedTitle = sheetTitle.replace(/'/g, "''");

        // Retrieve statement rows
        const valuesResult = await sheets.spreadsheets.values.get({
            spreadsheetId,
            range: `'${escapedTitle}'!A1:Z60`,
        });

        const rows = valuesResult.data.values ?? [];

        // Exclude fuel report section
        const fuelReportIndex = rows.findIndex(
            (row) =>
                String(row[0] ?? "").trim().toUpperCase() ===
                "FUEL REPORT"
        );

        const statementRows =
            fuelReportIndex === -1
                ? rows
                : rows.slice(0, fuelReportIndex);

        // Parse statement using your existing function
        const parsedStatement = parseStatement(statementRows);

        return NextResponse.json({
            spreadsheet: result.data.properties?.title,
            statementRows,
            parsedStatement,
            tabs:
                result.data.sheets?.map((sheet) => ({
                    id: sheet.properties?.sheetId,
                    name: sheet.properties?.title,
                })) ?? [],
        });
    } catch (error) {
        console.error("Google Sheets request failed:", error);

        return NextResponse.json(
            { error: "Failed to read Google Sheets" },
            { status: 500 }
        );
    }
}
