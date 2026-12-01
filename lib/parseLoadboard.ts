export interface LoadboardLoad {
    driverName: string;
    pickupDate: string;
    deliveryDate: string;
    from: string;
    to: string;
    loadId: string;
    gross: number;
    company: string;
    miles: number | null;
    week: string;
}

function clean(value: unknown): string {
    return String(value ?? "").trim();
}

function normalizeHeader(value: unknown): string {
    return clean(value)
        .toUpperCase()
        .replace(/\s+/g, " ");
}

function parseNumber(value: unknown): number | null {
    const text = clean(value)
        .replace(/[$,\s]/g, "");

    if (!text) return null;

    const number = Number(text);

    return Number.isFinite(number) ? number : null;
}

function isDate(value: string): boolean {
    return /^\d{1,2}[./-]\d{1,2}[./-]\d{2,4}$/.test(value)
        || /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export function parseLoadboard(
    rows: unknown[][],
    week: string
): LoadboardLoad[] {
    const loads: LoadboardLoad[] = [];

    let columns: Record<string, number> | null = null;

    for (const row of rows) {
        const headers = row.map(normalizeHeader);

        const driverIndex = headers.indexOf("DRIVER");
        const pickupIndex = headers.indexOf("PU DATE");
        const deliveryIndex = headers.indexOf("DEL DATE");
        const fromIndex = headers.indexOf("FROM");
        const toIndex = headers.indexOf("TO");
        const loadIdIndex = headers.indexOf("LOAD ID");
        const grossIndex = headers.indexOf("OWNER GROSS");

        const companyIndex = headers.findIndex(
            (header) =>
                header.includes("COMPANY") &&
                header.includes("MILE")
        );

        // Detect repeated driver table headers
        if (
            driverIndex >= 0 &&
            pickupIndex >= 0 &&
            deliveryIndex >= 0 &&
            fromIndex >= 0 &&
            toIndex >= 0 &&
            loadIdIndex >= 0 &&
            grossIndex >= 0 &&
            companyIndex >= 0
        ) {
            columns = {
                driver: driverIndex,
                pickup: pickupIndex,
                delivery: deliveryIndex,
                from: fromIndex,
                to: toIndex,
                loadId: loadIdIndex,
                gross: grossIndex,
                company: companyIndex,
            };

            continue;
        }

        if (!columns) continue;

        const driverName = clean(row[columns.driver]);
        const pickupDate = clean(row[columns.pickup]);
        const deliveryDate = clean(row[columns.delivery]);
        const loadId = clean(row[columns.loadId]);

        const gross = parseNumber(row[columns.gross]);

        const companyMiles = clean(
            row[columns.company]
        );

        // Ignore empty rows and subtotal rows
        if (
            !loadId ||
            !isDate(pickupDate) ||
            gross === null
        ) {
            continue;
        }

        // Example: KINGS /298
        const separator = companyMiles.lastIndexOf("/");

        const company = (
            separator >= 0
                ? companyMiles.slice(0, separator)
                : companyMiles
        ).trim().replace(/\s+/g, " ").toUpperCase();

        const miles = separator >= 0
            ? parseNumber(companyMiles.slice(separator + 1))
            : null;

        loads.push({
            driverName,
            pickupDate,
            deliveryDate,
            from: clean(row[columns.from]),
            to: clean(row[columns.to]),
            loadId,
            gross,
            company: company || "UNKNOWN",
            miles: miles !== null && miles >= 0
                ? miles
                : null,
            week,
        });
    }

    return loads;
}


export function extractAllDrivers(
    rows: unknown[][]
): string[] {
    const drivers = new Set<string>();

    let driverColumn = -1;

    for (const row of rows) {
        const headers = row.map(normalizeHeader);

        const driverIndex = headers.indexOf("DRIVER");

        // Detect repeated table headers
        if (
            driverIndex >= 0 &&
            headers.includes("PU DATE") &&
            headers.includes("LOAD ID") &&
            headers.includes("OWNER GROSS")
        ) {
            driverColumn = driverIndex;
            continue;
        }

        if (driverColumn < 0) continue;

        const driverName = clean(row[driverColumn])
            .replace(/\s+/g, " ")
            .toUpperCase();

        // Ignore empty cells and summary labels
        if (
            !driverName ||
            /^(DRIVER|DRIVERS|TOTAL|SUBTOTAL|GRAND TOTAL|SUMMARY)\b/.test(driverName)
        ) {
            continue;
        }

        drivers.add(driverName);
    }

    return [...drivers].sort();
}
