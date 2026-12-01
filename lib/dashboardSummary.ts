
import {
    isValidDriverStatement,
    parseStatement,
} from "./parseStatement";

export type DashboardTotals = {
    totalGross: number;
    totalExpenses: number;
    totalNetPay: number;
    statementCount: number;
    driverNames: string[];
};

export function calculateDashboardTotals(
    statements: string[][][]
): DashboardTotals {
    let totalGross = 0;
    let totalExpenses = 0;
    let totalNetPay = 0;
    let statementCount = 0;

    const driverNames = new Set<string>();

    for (const rows of statements) {
        // Ignore unrelated Google Sheets
        if (!isValidDriverStatement(rows)) {
            continue;
        }

        const statement = parseStatement(rows);

        totalGross += statement.totalGross;
        totalExpenses += statement.totalExpenses;
        totalNetPay += statement.netPay;

        statementCount++;

        if (statement.driverName.trim()) {
            driverNames.add(statement.driverName.trim());
        }
    }

    const roundMoney = (value: number) =>
        Math.round(value * 100) / 100;

    return {
        totalGross: roundMoney(totalGross),
        totalExpenses: roundMoney(totalExpenses),
        totalNetPay: roundMoney(totalNetPay),
        statementCount,
        driverNames: [...driverNames],
    };
}
