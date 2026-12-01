import { NextResponse } from "next/server";
import { google } from "googleapis";
import { getGoogleOAuthClient } from "../../../../lib/google";
import { loadGoogleTokens } from "../../../../lib/googleTokenStore";
import { getCurrentUserId } from "../../../../lib/session";
import {
    parseLoadboard,
    extractAllDrivers,
} from "../../../../lib/parseLoadboard";
import type { Credentials } from "google-auth-library";

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);

        const spreadsheetId = searchParams.get("spreadsheetId");
        const week = searchParams.get("week");

        if (!spreadsheetId || !week) {
            return NextResponse.json(
                { error: "Spreadsheet ID and week are required" },
                { status: 400 }
            );
        }

        if (!/^\d{1,2}\/\d{1,2}\s*[-–—]\s*\d{1,2}\/\d{1,2}$/.test(week.trim())) {
            return NextResponse.json(
                { error: "Invalid weekly tab" },
                { status: 400 }
            );
        }

        // Authenticate current user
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

        const sheets = google.sheets({
            version: "v4",
            auth,
        });

        // Retrieve selected weekly tab
        const response = await sheets.spreadsheets.values.get({
            spreadsheetId,
            range: `'${week.replace(/'/g, "''")}'`,
            valueRenderOption: "FORMATTED_VALUE",
        });

        const rows = response.data.values ?? [];

        const loads = parseLoadboard(rows, week);

        const allDrivers = extractAllDrivers(rows);

        const companies = [
            ...new Set(loads.map((load) => load.company)),
        ].sort();

        function calculateSummary(items: typeof loads) {
            const totalGross = items.reduce(
                (sum, load) => sum + Math.round(load.gross * 100),
                0
            ) / 100;

            const totalMiles = items.reduce(
                (sum, load) => sum + (load.miles ?? 0),
                0
            );

            const loadsWithMiles = items.filter(
                (load) => load.miles !== null && load.miles > 0
            );

            const grossWithMiles = loadsWithMiles.reduce(
                (sum, load) => sum + load.gross,
                0
            );

            return {
                totalLoads: items.length,
                totalGross,
                totalMiles,

                revenuePerMile:
                    totalMiles > 0
                        ? Number(
                            (grossWithMiles / totalMiles).toFixed(2)
                        )
                        : null,

                averageLoadRevenue:
                    items.length > 0
                        ? Number(
                            (totalGross / items.length).toFixed(2)
                        )
                        : 0,

                totalDrivers: new Set(
                    items
                        .map((load) => load.driverName)
                        .filter(Boolean)
                ).size,

                missingMileageLoads:
                    items.length - loadsWithMiles.length,
            };
        }

        // Group statistics by company
        const companyStats = companies.map((company) => {
            const companyLoads = loads.filter(
                (load) => load.company === company
            );

            return {
                company,
                ...calculateSummary(companyLoads),
            };
        });

        // Highest gross revenue first
        companyStats.sort(
            (a, b) => b.totalGross - a.totalGross
        );

        // Identify possible duplicate load IDs
        const loadIdCounts = new Map<string, number>();

        for (const load of loads) {
            const key = load.loadId.trim().toUpperCase();

            loadIdCounts.set(
                key,
                (loadIdCounts.get(key) ?? 0) + 1
            );
        }

        const duplicateLoadIds = [...loadIdCounts.entries()]
            .filter(([, count]) => count > 1)
            .map(([loadId, count]) => ({ loadId, count }));

        return NextResponse.json({
            week,
            summary: calculateSummary(loads),
            companies,
            companyStats,
            duplicateLoadIds,
            loads,
            allDrivers,
            totalListedDrivers: allDrivers.length,
        });

    } catch (error) {
        console.error("Loadboard parsing failed:", error);

        return NextResponse.json(
            { error: "Failed to parse loadboard" },
            { status: 500 }
        );
    }
}