
import "server-only";

import { promises as fs } from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import {
    encryptToken,
    decryptToken,
} from "./tokenEncryption";

const TOKEN_DIRECTORY = path.join(
    process.cwd(),
    ".google-tokens"
);

// Create a safe filename from Google's unique user ID
function getTokenFile(userId: string): string {
    const hashedId = createHash("sha256")
        .update(userId)
        .digest("hex");

    return path.join(
        TOKEN_DIRECTORY,
        `${hashedId}.enc`
    );
}

// Save tokens for a specific Google user
export async function saveGoogleTokens(
    userId: string,
    tokens: object
): Promise<void> {
    await fs.mkdir(TOKEN_DIRECTORY, {
        recursive: true,
        mode: 0o700,
    });

    const encrypted = encryptToken(
        JSON.stringify(tokens)
    );

    await fs.writeFile(
        getTokenFile(userId),
        encrypted,
        {
            encoding: "utf8",
            mode: 0o600,
        }
    );
}

// Load tokens for a specific Google user
export async function loadGoogleTokens<T>(
    userId: string
): Promise<T | null> {
    try {
        const encrypted = await fs.readFile(
            getTokenFile(userId),
            "utf8"
        );

        return JSON.parse(
            decryptToken(encrypted)
        ) as T;
    } catch (error) {
        if (
            error instanceof Error &&
            "code" in error &&
            error.code === "ENOENT"
        ) {
            return null;
        }

        throw error;
    }
}
