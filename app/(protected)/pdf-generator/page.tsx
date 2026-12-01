
"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import dynamic from "next/dynamic";
import { Checkbox, CircularProgress, Typography } from "@mui/material";

import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import GroupsOutlinedIcon from "@mui/icons-material/GroupsOutlined";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import PersonOutlineIcon from "@mui/icons-material/PersonOutlined";
import LocalShippingOutlinedIcon from "@mui/icons-material/LocalShippingOutlined";
import LayersOutlinedIcon from "@mui/icons-material/LayersOutlined";
import AccountBalanceWalletOutlinedIcon from "@mui/icons-material/AccountBalanceWalletOutlined";
import PaymentsOutlinedIcon from "@mui/icons-material/PaymentsOutlined";
import MailOutlineIcon from "@mui/icons-material/MailOutlined";
import SendOutlinedIcon from "@mui/icons-material/SendOutlined";
import PictureAsPdfOutlinedIcon from "@mui/icons-material/PictureAsPdfOutlined";
import DownloadOutlinedIcon from "@mui/icons-material/DownloadOutlined";

import StatementPDF from "../../components/pdf/StatementPDF";
import styles from "./PDFGenerator.module.scss";

const PDFDownloadLink = dynamic(
    () =>
        import("@react-pdf/renderer").then(
            (module) => module.PDFDownloadLink
        ),
    { ssr: false }
);

const PDFViewer = dynamic(
    () =>
        import("@react-pdf/renderer").then(
            (module) => module.PDFViewer
        ),
    { ssr: false }
);

type Recipient = {
    email: string;
    name: string;
    type: string;
    role: string;
};

type StatementLoad = {
    pickupDate: string;
    deliveryDate: string;
    from: string;
    to: string;
    loadId: string;
    gross: number;
    companyMiles: string;
    tripNumber: string;
};

type ParsedStatement = {
    driverName: string;
    truckNumber: string;
    totalGross: number;
    grossAfterDeduction: number;
    totalExpenses: number;
    netPay: number;
    loads: StatementLoad[];
    expenses: any[];
};

export default function PDFGeneratorPage() {
    return (
        <Suspense fallback={<Typography>Loading statement...</Typography>}>
            <PDFGeneratorContent />
        </Suspense>
    );
}

function PDFGeneratorContent() {
    const searchParams = useSearchParams();
    const spreadsheetId = searchParams.get("spreadsheetId") ?? "";
    const sheetId = searchParams.get("sheetId") ?? "";

    const [googleStatement, setGoogleStatement] =
        useState<ParsedStatement | null>(null);
    const [googleLoading, setGoogleLoading] = useState(true);
    const [statementError, setStatementError] = useState("");

    const [recipients, setRecipients] = useState<Recipient[]>([]);
    const [selectedEmails, setSelectedEmails] = useState<string[]>([]);
    const [recipientsLoading, setRecipientsLoading] = useState(false);
    const [recipientsError, setRecipientsError] = useState("");

    const [sending, setSending] = useState(false);
    const [sendError, setSendError] = useState("");
    const [sendSuccess, setSendSuccess] = useState("");

    useEffect(() => {
        setSendSuccess("");
        setSendError("");
        setSelectedEmails([]);
    }, [spreadsheetId, sheetId]);

    // Load email recipients
    useEffect(() => {
        const controller = new AbortController();

        setRecipients([]);
        setSelectedEmails([]);
        setRecipientsError("");

        if (!spreadsheetId) {
            setRecipientsLoading(false);
            return;
        }

        const loadRecipients = async () => {
            setRecipientsLoading(true);

            try {
                const response = await fetch(
                    `/api/google/recipients?spreadsheetId=${encodeURIComponent(spreadsheetId)}`,
                    { signal: controller.signal }
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(
                        data.error || "Failed to load sharing emails"
                    );
                }

                if (!controller.signal.aborted) {
                    setRecipients(data.recipients ?? []);
                }
            } catch (error) {
                if (!controller.signal.aborted) {
                    setRecipientsError(
                        error instanceof Error
                            ? error.message
                            : "Failed to load sharing emails"
                    );
                }
            } finally {
                if (!controller.signal.aborted) {
                    setRecipientsLoading(false);
                }
            }
        };

        loadRecipients();

        return () => controller.abort();
    }, [spreadsheetId]);

    // Load selected weekly statement
    useEffect(() => {
        const controller = new AbortController();

        const loadStatement = async () => {
            setGoogleStatement(null);
            setStatementError("");

            if (!spreadsheetId || !sheetId) {
                setGoogleLoading(false);
                setStatementError("Missing spreadsheet or statement ID.");
                return;
            }

            setGoogleLoading(true);

            try {
                const params = new URLSearchParams({
                    spreadsheetId,
                    sheetId,
                });

                const response = await fetch(
                    `/api/google/sheets?${params.toString()}`,
                    { signal: controller.signal }
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(
                        data.error ||
                        `Google Sheets request failed (${response.status})`
                    );
                }

                if (!controller.signal.aborted) {
                    setGoogleStatement(data.parsedStatement);
                }
            } catch (error) {
                if (!controller.signal.aborted) {
                    setStatementError(
                        error instanceof Error
                            ? error.message
                            : "Failed to load Google Sheets data."
                    );
                }
            } finally {
                if (!controller.signal.aborted) {
                    setGoogleLoading(false);
                }
            }
        };

        loadStatement();

        return () => controller.abort();
    }, [spreadsheetId, sheetId]);

    const formatCurrency = (value: number) =>
        new Intl.NumberFormat("en-US", {
            style: "currency",
            currency: "USD",
        }).format(value);

    // Shared PDF document used by download, preview, and email
    const pdfDocument = googleStatement ? (
        <StatementPDF
            driverName={googleStatement.driverName}
            truckNumber={googleStatement.truckNumber}
            companyName="MAKO MANAGEMENT LLC"
            gross={googleStatement.totalGross}
            grossAfterDeduction={googleStatement.grossAfterDeduction}
            totalExpenses={googleStatement.totalExpenses}
            netPay={googleStatement.netPay}
            loads={googleStatement.loads.map((load) => ({
                ...load,
                ownerGross: load.gross,
            }))}
            expenses={googleStatement.expenses}
        />
    ) : null;

    const sendStatement = async () => {
        if (!pdfDocument || selectedEmails.length === 0 || sending) {
            return;
        }

        setSending(true);
        setSendError("");
        setSendSuccess("");

        try {
            const { pdf } = await import("@react-pdf/renderer");
            const blob = await pdf(pdfDocument).toBlob();

            const formData = new FormData();
            formData.append("pdf", blob, "driver-statement.pdf");
            formData.append(
                "recipients",
                JSON.stringify(selectedEmails)
            );

            const response = await fetch("/api/email/send", {
                method: "POST",
                body: formData,
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.error || "Failed to send statement"
                );
            }

            setSendSuccess(
                `Statement sent to ${selectedEmails.length} recipient(s).`
            );
            setSelectedEmails([]);
        } catch (error) {
            setSendError(
                error instanceof Error
                    ? error.message
                    : "Could not confirm sending. Check Gmail Sent before retrying."
            );
        } finally {
            setSending(false);
        }
    };

    return (
        <div className={styles.pdfGeneratorPage}>
            {/* Page header */}
            <div className={styles.pageHeader}>
                <Link
                    href={
                        spreadsheetId
                            ? `/statements?spreadsheetId=${encodeURIComponent(spreadsheetId)}`
                            : "/drivers"
                    }
                    className={styles.backButton}
                    aria-label="Go back"
                >
                    <ArrowBackIcon />
                </Link>

                <div>
                    <h1 className={styles.pageTitle}>
                        PDF Generator
                    </h1>
                    <p className={styles.pageSubtitle}>
                        Review, download, and send driver statements.
                    </p>
                </div>
            </div>

            {/* Navigation */}
            <div className={styles.navigation}>
                <Link
                    href="/drivers"
                    className={styles.navigationButton}
                >
                    <GroupsOutlinedIcon fontSize="small" />
                    Back to Drivers
                </Link>

                {spreadsheetId && (
                    <Link
                        href={`/statements?spreadsheetId=${encodeURIComponent(spreadsheetId)}`}
                        className={styles.navigationButton}
                    >
                        <ArrowBackIcon fontSize="small" />
                        Back to Statements
                    </Link>
                )}
            </div>

            <div className={styles.topGrid}>
                {/* Statement overview */}
                <section className={styles.card}>
                    <div className={styles.cardHeader}>
                        <div className={styles.cardIcon}>
                            <DescriptionOutlinedIcon />
                        </div>
                        <div>
                            <h2 className={styles.cardTitle}>
                                Statement Overview
                            </h2>
                        </div>
                    </div>


                    {googleLoading ? (
                        <div
                            className={styles.skeletonDetails}
                            role="status"
                            aria-label="Loading driver statement"
                            aria-busy="true"
                        >
                            <div className={styles.skeletonLine} />

                            <div className={styles.skeletonTitle} />

                            <div
                                className={styles.skeletonLine}
                                style={{ width: "40%" }}
                            />

                            <div
                                className={styles.skeletonTitle}
                                style={{ width: "30%" }}
                            />

                            <div
                                className={styles.skeletonLine}
                                style={{ width: "25%" }}
                            />

                            <div className={styles.skeletonPayments}>
                                <div className={styles.skeletonPayment} />
                                <div className={styles.skeletonPayment} />
                            </div>

                            <span className="sr-only">
            Loading driver statement...
        </span>
                        </div>
                    ) : statementError ? (
                        <p className={styles.errorMessage} role="alert">
                            {statementError}
                        </p>
                    ) : googleStatement ? (
                        <>
                            <div className={styles.driverDetails}>
                                <div className={styles.detailRow}>
                                    <PersonOutlineIcon
                                        className={styles.detailIcon}
                                    />
                                    <div>
                                        <div className={styles.detailLabel}>
                                            Driver
                                        </div>
                                        <div className={styles.detailValue}>
                                            {googleStatement.driverName}
                                        </div>
                                    </div>
                                </div>

                                <div className={styles.detailRow}>
                                    <LocalShippingOutlinedIcon
                                        className={styles.detailIcon}
                                    />
                                    <div>
                                        <div className={styles.detailLabel}>
                                            Truck
                                        </div>
                                        <div className={styles.detailValue}>
                                            {googleStatement.truckNumber}
                                        </div>
                                    </div>
                                </div>

                                <div className={styles.detailRow}>
                                    <LayersOutlinedIcon
                                        className={styles.detailIcon}
                                    />
                                    <div>
                                        <div className={styles.detailLabel}>
                                            Loads
                                        </div>
                                        <div className={styles.detailValue}>
                                            {googleStatement.loads.length}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className={styles.paymentSummary}>
                                <div className={styles.paymentCard}>
                                    <AccountBalanceWalletOutlinedIcon
                                        className={styles.paymentIcon}
                                    />
                                    <div>
                                        <div className={styles.paymentLabel}>
                                            Total Gross
                                        </div>
                                        <div className={styles.paymentValue}>
                                            {formatCurrency(
                                                googleStatement.totalGross
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div
                                    className={`${styles.paymentCard} ${styles.netPayCard}`}
                                >
                                    <PaymentsOutlinedIcon
                                        className={styles.paymentIcon}
                                    />
                                    <div>
                                        <div className={styles.paymentLabel}>
                                            Net Pay
                                        </div>
                                        <div className={styles.paymentValue}>
                                            {formatCurrency(
                                                googleStatement.netPay
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </>
                    ) : (
                        <p className={styles.errorMessage}>
                            Failed to load Google Sheets data.
                        </p>
                    )}
                </section>

                {/* Email recipients */}
                <section className={styles.card}>
                    <div className={styles.cardHeader}>
                        <div className={styles.cardIcon}>
                            <MailOutlineIcon />
                        </div>
                        <div>
                            <h2 className={styles.cardTitle}>
                                Email Recipients
                            </h2>
                            <p className={styles.cardSubtitle}>
                                Select recipients to send this statement.
                            </p>
                        </div>
                    </div>


                    {recipientsLoading ? (
                        <div
                            className={styles.recipientSkeletonList}
                            role="status"
                            aria-label="Loading email recipients"
                            aria-busy="true"
                        >
                            {[1, 2, 3].map((item) => (
                                <div
                                    key={item}
                                    className={styles.recipientSkeletonRow}
                                    aria-hidden="true"
                                >
                                    <div className={styles.skeletonCheckbox} />

                                    <div className={styles.recipientSkeletonInfo}>
                                        <div className={styles.skeletonEmail} />
                                        <div className={styles.skeletonRole} />
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : recipientsError ? (
                        <p className={styles.errorMessage} role="alert">
                            {recipientsError}
                        </p>
                    ) : recipients.length === 0 ? (
                        <p className={styles.statusMessage}>
                            No sharing email addresses available.
                        </p>
                    ) : (
                        <div className={styles.recipientList}>
                            {recipients.map((recipient) => {
                                const isSelected =
                                    selectedEmails.includes(recipient.email);

                                return (
                                    <label
                                        key={recipient.email}
                                        className={[
                                            styles.recipientRow,
                                            isSelected
                                                ? styles.selectedRecipient
                                                : "",
                                        ].join(" ")}
                                    >
                                        <Checkbox
                                            checked={isSelected}
                                            disabled={sending}
                                            onChange={(event) => {
                                                const checked =
                                                    event.target.checked;

                                                setSelectedEmails((previous) =>
                                                    checked
                                                        ? [
                                                            ...previous,
                                                            recipient.email,
                                                        ]
                                                        : previous.filter(
                                                            (email) =>
                                                                email !==
                                                                recipient.email
                                                        )
                                                );
                                            }}
                                            sx={{
                                                color: "#64748b",
                                                "&.Mui-checked": {
                                                    color: "#125bb8",
                                                },
                                            }}
                                        />

                                        <div className={styles.recipientInfo}>
                                            <div
                                                className={styles.recipientEmail}
                                            >
                                                {recipient.email}
                                            </div>
                                            <div
                                                className={styles.recipientRole}
                                            >
                                                {recipient.role === "owner"
                                                    ? "Owner"
                                                    : recipient.type === "group"
                                                        ? "Group"
                                                        : recipient.name ||
                                                        recipient.role ||
                                                        "Recipient"}
                                            </div>
                                        </div>
                                    </label>
                                );
                            })}
                        </div>
                    )}

                    <div className={styles.recipientActions}>
                        <span className={styles.recipientCount}>
                            Selected recipients: {selectedEmails.length}
                        </span>

                        <button
                            type="button"
                            className={styles.primaryButton}
                            onClick={sendStatement}
                            disabled={
                                sending ||
                                googleLoading ||
                                recipientsLoading ||
                                !!recipientsError ||
                                !googleStatement ||
                                selectedEmails.length === 0
                            }
                        >
                            {sending ? (
                                <>
                                    <span className={styles.buttonSpinner} aria-hidden="true" />
                                    Sending Statement...
                                </>
                            ) : (
                                <>
                                    <SendOutlinedIcon fontSize="small" />
                                    Send Statement
                                </>
                            )}
                        </button>
                    </div>

                    {sendError && (
                        <p className={styles.errorMessage} role="alert">
                            {sendError}
                        </p>
                    )}

                    {sendSuccess && (
                        <p className={styles.successMessage} role="status">
                            {sendSuccess}
                        </p>
                    )}
                </section>
            </div>

            {/* PDF Preview */}
            <section className={styles.previewCard}>
                <div className={styles.previewHeader}>
                    <div className={styles.previewTitleGroup}>
                        <div className={styles.cardIcon}>
                            <PictureAsPdfOutlinedIcon />
                        </div>
                        <h2 className={styles.cardTitle}>
                            PDF Preview
                        </h2>
                    </div>

                    {pdfDocument && (
                        <PDFDownloadLink
                            document={pdfDocument}
                            fileName="driver-statement.pdf"
                            className={styles.primaryButton}
                        >
                            {({ loading }) => (
                                <>
                                    <DownloadOutlinedIcon fontSize="small" />
                                    {loading
                                        ? "Generating PDF..."
                                        : "Download PDF"}
                                </>
                            )}
                        </PDFDownloadLink>
                    )}
                </div>

                {pdfDocument ? (
                    <div className={styles.pdfViewer}>
                        <PDFViewer width="100%" height="100%">
                            {pdfDocument}
                        </PDFViewer>
                    </div>
                ) : (
                    <p className={styles.statusMessage}>
                        {googleLoading
                            ? "Preparing PDF preview..."
                            : "PDF preview is unavailable."}
                    </p>
                )}
            </section>
        </div>
    );
}
