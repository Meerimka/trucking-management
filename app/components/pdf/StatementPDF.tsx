
import {
    Document,
    Page,
    Text,
    View,
    StyleSheet,
} from "@react-pdf/renderer";

const styles = StyleSheet.create({
    page: {
        padding: 30,
        fontSize: 10,
        fontFamily: "Helvetica",
        color: "#243247",
        backgroundColor: "#FFFFFF",
    },
    header: {
        borderBottomWidth: 2,
        borderBottomColor: "#168C91",
        paddingBottom: 15,
        marginBottom: 20,
    },
    title: {
        fontSize: 22,
        fontWeight: "bold",
        color: "#172B4D",
    },
    subtitle: {
        marginTop: 6,
        color: "#667085",
    },
    section: {
        marginBottom: 18,
    },
    sectionTitle: {
        fontSize: 13,
        fontWeight: "bold",
        marginBottom: 10,
        color: "#172B4D",
    },
    row: {
        flexDirection: "row",
        justifyContent: "space-between",
        paddingVertical: 7,
        borderBottomWidth: 1,
        borderBottomColor: "#E9EDF2",
    },
    total: {
        backgroundColor: "#E7F5F4",
        padding: 14,
        marginTop: 12,
        borderRadius: 5,
    },
    totalText: {
        fontSize: 16,
        fontWeight: "bold",
        color: "#087F80",
    },
});

type StatementPDFProps = {
    driverName: string;
    truckNumber: string;
    companyName: string;
    gross: number;
    grossAfterDeduction: number;
    totalExpenses: number;
    netPay: number;
    loads: Load[];
    expenses: {
        name: string;
        amount: number;
    }[];
};


type Load = {
    pickupDate: string;
    deliveryDate: string;
    from: string;
    to: string;
    loadId: string;
    ownerGross: number;
    companyMiles: string;
    tripNumber: string;
};


export default function StatementPDF({
                                         driverName,
                                         truckNumber,
                                         companyName,
                                         gross,
                                         grossAfterDeduction,
                                         totalExpenses,
                                         netPay,
                                         loads,
                                         expenses,
                                     }: StatementPDFProps) {

    const money = (value: number) =>
        `$${value.toFixed(2)}`;

    return (
        <Document>
            <Page size="A4" orientation="landscape" style={styles.page}>
                <View style={styles.header}>
                    <Text style={styles.title}>
                        DRIVER STATEMENT
                    </Text>
                    <Text style={styles.subtitle}>
                        {companyName}
                    </Text>
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>
                        Driver Information
                    </Text>
                    <Text>Driver: {driverName}</Text>
                    <Text style={{ marginTop: 5 }}>
                        Truck: {truckNumber}
                    </Text>
                </View>


                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Loads</Text>

                    <View style={{ flexDirection: "row", backgroundColor: "#E7F5F4", padding: 8 }}>
                        {[
                            "PU date",
                            "DEL date",
                            "FROM",
                            "TO",
                            "load ID",
                            "OWNER GROSS",
                            "company/ miles",
                            "Trip#",
                        ].map((heading) => (
                            <Text
                                key={heading}
                                style={{ flex: 1, fontSize: 8, fontWeight: "bold" }}
                            >
                                {heading}
                            </Text>
                        ))}
                    </View>

                    {loads.map((load, index) => (
                        <View
                            key={index}
                            style={{
                                flexDirection: "row",
                                padding: 8,
                                borderBottomWidth: 1,
                                borderBottomColor: "#E9EDF2",
                            }}
                        >
                            {[
                                load.pickupDate,
                                load.deliveryDate,
                                load.from,
                                load.to,
                                load.loadId,
                                `$${load.ownerGross.toFixed(2)}`,
                                load.companyMiles,
                                load.tripNumber,
                            ].map((value, columnIndex) => (
                                <Text
                                    key={columnIndex}
                                    style={{ flex: 1, fontSize: 8 }}
                                >
                                    {value}
                                </Text>
                            ))}
                        </View>
                    ))}
                </View>


                <View style={styles.section} wrap={false}>
                    <Text style={styles.sectionTitle}>
                        Financial Summary
                    </Text>

                    <View style={styles.row}>
                        <Text>Total Gross</Text>
                        <Text>{money(gross)}</Text>
                    </View>

                    <View style={styles.row}>
                        <Text>Gross After %</Text>
                        <Text>{money(grossAfterDeduction)}</Text>
                    </View>

                    <View style={styles.row}>
                        <Text>Total Expenses</Text>
                        <Text>{money(totalExpenses)}</Text>
                    </View>
                    <View style={styles.row}>
                        <Text>Grand total:</Text>
                        <Text> {money(netPay)}</Text>
                    </View>


                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>
                        Expenses
                    </Text>

                    {expenses.map((expense, index) => (
                        <View key={index} style={styles.row}>
                            <Text>{expense.name}</Text>
                            <Text>{money(expense.amount)}</Text>
                        </View>
                    ))}
                </View>

                <View style={styles.total}>
                    <Text style={styles.totalText}>
                        Net Pay: {money(netPay)}
                    </Text>
                </View>
            </Page>
        </Document>
    );
}
