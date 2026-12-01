
export type StatementLoad = {
    pickupDate: string;
    deliveryDate: string;
    from: string;
    to: string;
    loadId: string;
    gross: number;
    companyMiles: string;
    tripNumber: string;
};

export type ParsedStatement = {
    driverName: string;
    truckNumber: string;
    loads: StatementLoad[];
    expenses: StatementExpense[];
    totalGross: number;
    grossAfterDeduction: number;
    totalExpenses: number;
    netPay: number;
};

export type StatementExpense = {
    name: string;
    amount: number;
};

function parseMoney(value: string): number {
    const number = Number(value.replace(/[$,\s]/g, ""));
    return Number.isFinite(number) ? number : 0;
}

export function parseStatement(
    rows: string[][]
): ParsedStatement {
    const driverName = rows[1]?.[0]?.trim() ?? "";
    const truckNumber = rows[1]?.[2]?.trim() ?? "";

    const loads = rows
        .filter((row) => {
            return /^\d{1,2}\/\d{1,2}\/\d{4}$/.test(
                row[0]?.trim() ?? ""
            );
        })
        .map((row) => ({
            pickupDate: row[0] ?? "",
            deliveryDate: row[1] ?? "",
            from: row[2] ?? "",
            to: row[3] ?? "",
            loadId: row[4] ?? "",
            gross: parseMoney(row[5] ?? ""),
            companyMiles: row[6] ?? "",
            tripNumber: row[7] ?? "",
        }));

    const findAmount = (label: string): number => {
        for (const row of rows) {
            const index = row.findIndex(
                (cell) => cell.trim().toLowerCase() === label.toLowerCase()
            );

            if (index !== -1) {
                return parseMoney(row[index + 1] ?? "");
            }
        }

        return 0;
    };

    const totalGross = findAmount("total gross");
    const expenses: StatementExpense[] = [];
    const expenseHeaderRow = rows.findIndex((row) =>
        row.some(
            (cell) =>
                cell.trim().toLowerCase().replace(/\s+/g, " ") ===
                "expenses paid back to the company"
        )
    );
    if (expenseHeaderRow !== -1) {
        const nameColumn = rows[expenseHeaderRow].findIndex(
            (cell) =>
                cell.trim().toLowerCase().replace(/\s+/g, " ") ===
                "expenses paid back to the company"
        );

        const amountColumn = nameColumn + 1;
        for (let i = expenseHeaderRow + 1; i < rows.length; i++) {
            const name = rows[i][nameColumn]?.trim() ?? "";
            const rawAmount = rows[i][amountColumn]?.trim() ?? "";

            if (name.toLowerCase() === "total") {
                break;
            }

            if (!name || !rawAmount) {
                continue;
            }

            const amount = Number(rawAmount.replace(/[$,\s]/g, ""));

            if (!Number.isFinite(amount)) {
                continue;
            }

            expenses.push({ name, amount });
        }
    }
    const grossAfterDeduction = findAmount("after %/TAX");
    const totalExpenses = Math.round(
        expenses.reduce((sum, expense) => sum + expense.amount, 0) * 100
    ) / 100;
    const netPay = findAmount("grand total");

    return {
        driverName,
        truckNumber,
        loads,
        expenses,
        totalGross,
        grossAfterDeduction,
        totalExpenses,
        netPay,
    };
}

export function isValidDriverStatement(
    rows: string[][]
): boolean {
    if (rows.length < 3) {
        return false;
    }

    const driverName = rows[1]?.[0]?.trim() ?? "";

    if (!driverName) {
        return false;
    }

    const normalizedCells = rows.flat().map((cell) =>
        String(cell ?? "")
            .trim()
            .toLowerCase()
            .replace(/\s+/g, " ")
    );

    const hasTotalGross = normalizedCells.includes("total gross");
    const hasGrandTotal = normalizedCells.includes("grand total");

    const hasLoad = rows.some((row) =>
        /^\d{1,2}\/\d{1,2}\/\d{4}$/.test(
            String(row[0] ?? "").trim()
        )
    );

    return hasTotalGross && hasGrandTotal && hasLoad;
}

