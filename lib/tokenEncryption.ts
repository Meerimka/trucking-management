
import "server-only";
import {
    createCipheriv,
    createDecipheriv,
    randomBytes,
} from "node:crypto";

const ALGORITHM = "aes-256-gcm";

function getEncryptionKey(): Buffer {
    const key = process.env.GOOGLE_TOKEN_ENCRYPTION_KEY;

    if (!key || !/^[0-9a-fA-F]{64}$/.test(key)) {
        throw new Error("Invalid GOOGLE_TOKEN_ENCRYPTION_KEY");
    }

    return Buffer.from(key, "hex");
}

export function encryptToken(value: string): string {
    const iv = randomBytes(12);
    const cipher = createCipheriv(
        ALGORITHM,
        getEncryptionKey(),
        iv
    );

    const encrypted = Buffer.concat([
        cipher.update(value, "utf8"),
        cipher.final(),
    ]);

    const tag = cipher.getAuthTag();

    return [
        iv.toString("hex"),
        tag.toString("hex"),
        encrypted.toString("hex"),
    ].join(":");
}

export function decryptToken(value: string): string {
    const [ivHex, tagHex, encryptedHex] = value.split(":");

    if (!ivHex || !tagHex || !encryptedHex) {
        throw new Error("Invalid encrypted token");
    }

    const decipher = createDecipheriv(
        ALGORITHM,
        getEncryptionKey(),
        Buffer.from(ivHex, "hex")
    );

    decipher.setAuthTag(Buffer.from(tagHex, "hex"));

    const decrypted = Buffer.concat([
        decipher.update(Buffer.from(encryptedHex, "hex")),
        decipher.final(),
    ]);

    return decrypted.toString("utf8");
}
