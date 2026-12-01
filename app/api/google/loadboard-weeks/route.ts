import { NextResponse } from "next/server";
import { google } from "googleapis";
import { getGoogleOAuthClient } from "../../../../lib/google";
import { loadGoogleTokens } from "../../../../lib/googleTokenStore";
import { getCurrentUserId } from "../../../../lib/session";
import type { Credentials } from "google-auth-library";

interface LoadboardWeek {
    id: number;
    title: string;
    startDate: string;
    endDate: string;
}

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);

        const spreadsheetId = searchParams.get("spreadsheetId");
        const year = Number(searchParams.get("year"));
        const month = Number(searchParams.get("month"));

        if (
            !spreadsheetId ||
            !Number.isInteger(year) ||
            year < 2000 ||
            year > 2100 ||
            !Number.isInteger(month) ||
            month < 1 ||
            month > 12
        ) {
            return NextResponse.json(
                { error: "Spreadsheet ID, year and month are required" },
                { status: 400 }
            );
        }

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

        const response = await sheets.spreadsheets.get({
            spreadsheetId,
            fields: "sheets(properties(sheetId,title))",
        });

        const weeks: LoadboardWeek[] = [];

        for (const sheet of response.data.sheets ?? []) {
            const title = sheet.properties?.title;
            const sheetId = sheet.properties?.sheetId;

            if (!title || sheetId == null) continue;

            // Match weekly tabs such as 11/02-11/09
            const match = title.trim().match(
                /^(\d{1,2})\/(\d{1,2})\s*[-–—]\s*(\d{1,2})\/(\d{1,2})$/
            );

            if (!match) continue;

            const startMonth = Number(match[1]);
            const startDay = Number(match[2]);
            const endMonth = Number(match[3]);
            const endDay = Number(match[4]);

            // Handle weeks crossing December and January
            let startYear = year;

            if (month === 1 && startMonth === 12) {
                startYear = year - 1;
            }

            if (month === 12 && startMonth === 1) {
                startYear = year + 1;
            }

            const endYear =
                endMonth < startMonth
                    ? startYear + 1
                    : startYear;

            const start = new Date(
                Date.UTC(startYear, startMonth - 1, startDay)
            );

            const end = new Date(
                Date.UTC(endYear, endMonth - 1, endDay)
            );

            // Reject invalid calendar dates
            if (
                start.getUTCMonth() !== startMonth - 1 ||
                start.getUTCDate() !== startDay ||
                end.getUTCMonth() !== endMonth - 1 ||
                end.getUTCDate() !== endDay ||
                end <= start
            ) {
                continue;
            }

            weeks.push({
                id: sheetId,
                title,
                startDate: start.toISOString().slice(0, 10),
                endDate: end.toISOString().slice(0, 10),
            });
        }

        // Sort newest week first
        weeks.sort((a, b) =>
            b.endDate.localeCompare(a.endDate)
        );

        // Use Chicago business date
        const today = new Intl.DateTimeFormat("en-CA", {
            timeZone: "America/Chicago",
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
        }).format(new Date());

        const latestCompletedWeek =
            weeks.find((week) => week.endDate < today) ?? null;

        return NextResponse.json({
            weeks,
            latestCompletedWeek,
        });

    } catch (error) {
        console.error("Loadboard weeks error:", error);

        return NextResponse.json(
            { error: "Failed to retrieve loadboard weeks" },
            { status: 500 }
        );
    }
}