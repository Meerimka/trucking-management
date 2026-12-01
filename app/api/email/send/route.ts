
import { NextResponse } from "next/server";
import { google } from "googleapis";
import MailComposer from "nodemailer/lib/mail-composer";
import type { Credentials } from "google-auth-library";

import { getGoogleOAuthClient } from "../../../../lib/google";
import { loadGoogleTokens } from "../../../../lib/googleTokenStore";
import { getCurrentUserId } from "../../../../lib/session";

export async function POST(request: Request) {
    try {
        // Identify the authenticated user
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
                { error: "Connect your Google account first" },
                { status: 401 }
            );
        }

        const formData = await request.formData();

        const pdf = formData.get("pdf");
        const recipientsValue = formData.get("recipients");

        if (!(pdf instanceof File) || pdf.size === 0) {
            return NextResponse.json(
                { error: "A PDF attachment is required" },
                { status: 400 }
            );
        }

        if (pdf.size > 10 * 1024 * 1024) {
            return NextResponse.json(
                { error: "The PDF must be smaller than 10 MB" },
                { status: 400 }
            );
        }

        let parsedRecipients: unknown;

        try {
            parsedRecipients = JSON.parse(
                typeof recipientsValue === "string"
                    ? recipientsValue
                    : "null"
            );
        } catch {
            return NextResponse.json(
                { error: "Invalid recipient list" },
                { status: 400 }
            );
        }

        if (
            !Array.isArray(parsedRecipients) ||
            parsedRecipients.length === 0 ||
            parsedRecipients.length > 50 ||
            parsedRecipients.some(
                (email) =>
                    typeof email !== "string" ||
                    !/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(email)
            )
        ) {
            return NextResponse.json(
                {
                    error: "Select between 1 and 50 valid email addresses",
                },
                { status: 400 }
            );
        }

        const recipients = [
            ...new Set(
                (parsedRecipients as string[]).map((email) =>
                    email.toLowerCase()
                )
            ),
        ];

        const pdfBuffer = Buffer.from(await pdf.arrayBuffer());

        if (pdfBuffer.subarray(0, 5).toString() !== "%PDF-") {
            return NextResponse.json(
                { error: "The attachment is not a valid PDF file" },
                { status: 400 }
            );
        }

        const auth = getGoogleOAuthClient();
        auth.setCredentials(tokens);

        const gmail = google.gmail({
            version: "v1",
            auth,
        });

        const mail = new MailComposer({
            to: recipients,
            subject: "Driver Statement",
            text: [
                "Hello,",
                "",
                "Please find the driver statement attached.",
                "",
                "Thank you.",
            ].join("\n"),
            attachments: [
                {
                    filename: "driver-statement.pdf",
                    content: pdfBuffer,
                    contentType: "application/pdf",
                },
            ],
        });

        const message = await mail.compile().build();

        const result = await gmail.users.messages.send(
            {
                userId: "me",
                requestBody: {
                    raw: message.toString("base64url"),
                },
            },
            { retry: false }
        );

        return NextResponse.json({
            success: true,
            messageId: result.data.id,
        });
    } catch (error) {
        console.error(
            "Gmail send failed:",
            error instanceof Error ? error.message : "Unknown error"
        );

        return NextResponse.json(
            {
                error:
                    "Could not confirm sending. Check Gmail Sent before retrying.",
            },
            { status: 500 }
        );
    }
}
