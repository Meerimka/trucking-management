
"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CircularProgress, Typography } from "@mui/material";

import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import CalendarMonthOutlinedIcon from "@mui/icons-material/CalendarMonthOutlined";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import RadioButtonUncheckedIcon from "@mui/icons-material/RadioButtonUnchecked";
import RadioButtonCheckedIcon from "@mui/icons-material/RadioButtonChecked";
import PictureAsPdfOutlinedIcon from "@mui/icons-material/PictureAsPdfOutlined";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";

import Link from "next/link";
import styles from "./Statements.module.scss";

type StatementTab = {
    id: string;
    name: string;
};

export default function StatementsPage() {
    return (
        <Suspense fallback={<Typography>Loading statements...</Typography>}>
            <StatementsContent />
        </Suspense>
    );
}

function StatementsContent() {
    const searchParams = useSearchParams();
    const spreadsheetId = searchParams.get("spreadsheetId") ?? "";

    const [selected, setSelected] = useState("");
    const [statements, setStatements] = useState<StatementTab[]>([]);
    const [spreadsheetTitle, setSpreadsheetTitle] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        const controller = new AbortController();

        setSelected("");
        setStatements([]);
        setSpreadsheetTitle("");
        setError("");

        if (!spreadsheetId) {
            setLoading(false);
            return;
        }

        const loadTabs = async () => {
            setLoading(true);

            try {
                const response = await fetch(
                    `/api/google/tabs?spreadsheetId=${encodeURIComponent(spreadsheetId)}`,
                    { signal: controller.signal }
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(
                        data.error || "Failed to load statement tabs"
                    );
                }

                if (!controller.signal.aborted) {
                    setStatements(data.tabs ?? []);
                    setSpreadsheetTitle(data.spreadsheet ?? "");
                }
            } catch (error) {
                if (!controller.signal.aborted) {
                    setError(
                        error instanceof Error
                            ? error.message
                            : "Failed to load statement tabs"
                    );
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        };

        loadTabs();

        return () => controller.abort();
    }, [spreadsheetId]);

    const canGenerate =
        !!selected && !!spreadsheetId && !loading && !error;

    const pdfUrl = canGenerate
        ? `/pdf-generator?${new URLSearchParams({
            spreadsheetId,
            sheetId: selected,
        }).toString()}`
        : "#";

    return (
        <div className={styles.statementsPage}>
            {/* Page header */}
            <div className={styles.pageHeader}>
                <Link
                    href="/drivers"
                    className={styles.backButton}
                    aria-label="Back to Drivers"
                >
                    <ArrowBackIcon />
                </Link>

                <div>
                    <h1 className={styles.pageTitle}>Statements</h1>
                    <p className={styles.pageSubtitle}>
                        Select a driver's statement to generate a PDF.
                    </p>
                </div>
            </div>

            <div className={styles.statementsCard}>
                {/* Monthly spreadsheet information */}
                {spreadsheetTitle && (
                    <div className={styles.monthInfo}>
                        <div className={styles.monthIcon}>
                            <CalendarMonthOutlinedIcon />
                        </div>

                        <div>
                            <div className={styles.monthTitle}>
                                {spreadsheetTitle}
                            </div>
                            <div className={styles.monthSubtitle}>
                                Monthly spreadsheet
                            </div>
                        </div>
                    </div>
                )}

                <h2 className={styles.sectionTitle}>
                    Available Statements
                </h2>

                {/* Weekly statements */}
                <div
                    className={styles.statementsList}
                    role="radiogroup"
                    aria-label="Weekly statements"
                >
                    {statements.map((statement) => {
                        const isSelected = selected === statement.id;

                        return (
                            <div
                                key={statement.id}
                                role="radio"
                                aria-checked={isSelected}
                                tabIndex={
                                    isSelected ||
                                    (!selected &&
                                        statement.id === statements[0]?.id)
                                        ? 0
                                        : -1
                                }
                                className={[
                                    styles.statementRow,
                                    isSelected
                                        ? styles.selectedStatement
                                        : "",
                                ].join(" ")}
                                onClick={() => setSelected(statement.id)}
                                onKeyDown={(event) => {
                                    if (
                                        event.key === "Enter" ||
                                        event.key === " "
                                    ) {
                                        event.preventDefault();
                                        setSelected(statement.id);
                                    }

                                    if (
                                        event.key === "ArrowDown" ||
                                        event.key === "ArrowRight" ||
                                        event.key === "ArrowUp" ||
                                        event.key === "ArrowLeft"
                                    ) {
                                        event.preventDefault();

                                        const index = statements.findIndex(
                                            (item) => item.id === statement.id
                                        );

                                        const direction =
                                            event.key === "ArrowDown" ||
                                            event.key === "ArrowRight"
                                                ? 1
                                                : -1;

                                        const nextIndex =
                                            (index +
                                                direction +
                                                statements.length) %
                                            statements.length;

                                        const next = statements[nextIndex];

                                        if (next) {
                                            setSelected(next.id);

                                            const radios =
                                                event.currentTarget.parentElement
                                                    ?.querySelectorAll<HTMLElement>(
                                                        '[role="radio"]'
                                                    );

                                            radios?.[nextIndex]?.focus();
                                        }
                                    }
                                }}
                            >
                                {isSelected ? (
                                    <RadioButtonCheckedIcon
                                        className={styles.radioIcon}
                                    />
                                ) : (
                                    <RadioButtonUncheckedIcon
                                        className={styles.radioIcon}
                                    />
                                )}

                                <DescriptionOutlinedIcon
                                    className={styles.fileIcon}
                                />

                                <div className={styles.statementInfo}>
                                    <span className={styles.statementName}>
                                        {statement.name}
                                    </span>
                                    <span className={styles.statementSubtitle}>
                                        Google Sheets tab
                                    </span>
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* Status messages */}
                {!spreadsheetId && (
                    <p className={styles.statusMessage}>
                        Select a monthly spreadsheet from the Drivers page first.
                    </p>
                )}

                {loading && (
                    <div className={styles.statusMessage}>
                        <CircularProgress size={20} sx={{ mr: 1.5 }} />
                        Loading weekly statements...
                    </div>
                )}

                {error && (
                    <p className={styles.errorMessage} role="alert">
                        {error}
                    </p>
                )}

                {spreadsheetId &&
                    !loading &&
                    !error &&
                    statements.length === 0 && (
                        <p className={styles.statusMessage}>
                            No tabs found in this spreadsheet.
                        </p>
                    )}

                {/* Generate PDF */}
                <div className={styles.actions}>
                    {canGenerate ? (
                        <Link
                            href={pdfUrl}
                            className={styles.generateButton}
                        >
                            <PictureAsPdfOutlinedIcon fontSize="small" />
                            Generate PDF
                            <ArrowForwardIcon fontSize="small" />
                        </Link>
                    ) : (
                        <button
                            type="button"
                            className={styles.generateButton}
                            disabled
                        >
                            <PictureAsPdfOutlinedIcon fontSize="small" />
                            Generate PDF
                            <ArrowForwardIcon fontSize="small" />
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
