
"use client";

import { useEffect, useMemo, useState } from "react";

import {
    Box,
    Typography,
    Paper,
    Grid,
    TextField,
    MenuItem,
    CircularProgress,
    Alert,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Chip,
} from "@mui/material";

import EmojiEventsOutlinedIcon from "@mui/icons-material/EmojiEventsOutlined";
import PersonOutlineIcon from "@mui/icons-material/PersonOutlineOutlined";

import DriverOverview from "./DriverOverview";

import type { LoadboardLoad } from "../../../lib/parseLoadboard";


interface Loadboard {
    id: string;
    name: string;
    year: number;
    month: number;
    label: string;
}

interface Week {
    id: number;
    title: string;
    startDate: string;
    endDate: string;
}

interface DriverStats {
    driverName: string;
    companies: string[];
    totalLoads: number;
    totalGross: number;
    totalMiles: number;
    revenuePerMile: number | null;
}

const ALL_COMPANIES = "__all_companies__";


const formatMoney = (value: number) =>
    value.toLocaleString("en-US", {
        style: "currency",
        currency: "USD",
    });

const formatNumber = (value: number) =>
    value.toLocaleString("en-US");

async function fetchData<T>(
    url: string,
    signal: AbortSignal
): Promise<T> {
    const response = await fetch(url, {
        cache: "no-store",
        signal,
    });

    if (!response.ok) {
        const body = await response.json().catch(() => null);

        throw new Error(
            body?.error || "Failed to retrieve driver data"
        );
    }

    return response.json();
}


function calculateDriverStats(
    loads: LoadboardLoad[]
): DriverStats[] {
    const grouped = new Map<string, LoadboardLoad[]>();

    loads.forEach((load) => {
        const name = load.driverName.trim().toUpperCase();

        if (!name) return;

        const existing = grouped.get(name) ?? [];

        existing.push(load);

        grouped.set(name, existing);
    });

    return [...grouped.entries()]
        .map(([driverName, driverLoads]) => {
            const totalGross =
                driverLoads.reduce(
                    (sum, load) =>
                        sum + Math.round(load.gross * 100),
                    0
                ) / 100;

            const validMileageLoads = driverLoads.filter(
                (load) =>
                    load.miles !== null && load.miles > 0
            );

            const totalMiles = validMileageLoads.reduce(
                (sum, load) => sum + (load.miles ?? 0),
                0
            );

            const grossWithMiles = validMileageLoads.reduce(
                (sum, load) => sum + load.gross,
                0
            );

            const companies = [
                ...new Set(
                    driverLoads
                        .map((load) => load.company.trim())
                        .filter(Boolean)
                ),
            ].sort();

            return {
                driverName,
                companies,
                totalLoads: driverLoads.length,
                totalGross,
                totalMiles,
                revenuePerMile:
                    totalMiles > 0
                        ? grossWithMiles / totalMiles
                        : null,
            };
        })
        .sort(
            (a, b) =>
                b.totalGross - a.totalGross ||
                a.driverName.localeCompare(b.driverName)
        );
}

// Main component

export default function DriverPerformance() {
    const [loadboards, setLoadboards] =
        useState<Loadboard[]>([]);

    const [weeks, setWeeks] = useState<Week[]>([]);

    const [loads, setLoads] =
        useState<LoadboardLoad[]>([]);

    const [selectedMonth, setSelectedMonth] =
        useState("");

    const [selectedWeek, setSelectedWeek] =
        useState("");

    const [selectedCompany, setSelectedCompany] =
        useState(ALL_COMPANIES);

    const [totalDrivers, setTotalDrivers] =
        useState<number | null>(null);

    const [loadingMonths, setLoadingMonths] =
        useState(true);

    const [loadingWeeks, setLoadingWeeks] =
        useState(false);

    const [loadingData, setLoadingData] =
        useState(false);

    const [dataReady, setDataReady] =
        useState(false);

    const [monthError, setMonthError] = useState("");
    const [weekError, setWeekError] = useState("");
    const [dataError, setDataError] = useState("");

    const error = monthError || weekError || dataError;

    // 2. Retrieve available months

    useEffect(() => {
        const controller = new AbortController();

        async function loadMonths() {
            try {
                setLoadingMonths(true);
                setMonthError("");

                const data = await fetchData<{
                    loadboards: Loadboard[];
                }>(
                    "/api/google/loadboards",
                    controller.signal
                );

                if (controller.signal.aborted) return;

                setLoadboards(data.loadboards);

                if (data.loadboards.length > 0) {
                    setSelectedMonth(data.loadboards[0].id);
                    setLoadingWeeks(true);
                }
            } catch (err) {
                if (!controller.signal.aborted) {
                    setMonthError(
                        err instanceof Error
                            ? err.message
                            : "Failed to load months"
                    );
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoadingMonths(false);
                }
            }
        }

        loadMonths();

        return () => controller.abort();
    }, []);

    // 3. Retrieve available weeks

    useEffect(() => {
        const month = loadboards.find(
            (item) => item.id === selectedMonth
        );

        if (!month) return;

        const controller = new AbortController();

        async function loadWeeks() {
            try {
                setLoadingWeeks(true);
                setLoadingData(false);
                setDataReady(false);

                setWeekError("");
                setDataError("");

                setWeeks([]);
                setSelectedWeek("");
                setLoads([]);
                setSelectedCompany(ALL_COMPANIES);

                const params = new URLSearchParams({
                    spreadsheetId: month!.id,
                    year: String(month!.year),
                    month: String(month!.month),
                });

                const data = await fetchData<{
                    weeks: Week[];
                    latestCompletedWeek: Week | null;
                }>(
                    `/api/google/loadboard-weeks?${params}`,
                    controller.signal
                );

                if (controller.signal.aborted) return;

                setWeeks(data.weeks);

                const defaultWeek =
                    data.latestCompletedWeek?.title ||
                    data.weeks[0]?.title ||
                    "";

                setSelectedWeek(defaultWeek);

                setLoadingData(Boolean(defaultWeek));
            } catch (err) {
                if (!controller.signal.aborted) {
                    setWeekError(
                        err instanceof Error
                            ? err.message
                            : "Failed to load weeks"
                    );
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoadingWeeks(false);
                }
            }
        }

        loadWeeks();

        return () => controller.abort();
    }, [selectedMonth, loadboards]);

    // 4. Retrieve weekly load records

    useEffect(() => {
        if (
            !selectedMonth ||
            !selectedWeek ||
            loadingWeeks ||
            !weeks.some(
                (week) => week.title === selectedWeek
            )
        ) return;

        const controller = new AbortController();

        async function loadDriverData() {
            try {
                setLoadingData(true);
                setDataReady(false);
                setDataError("");
                setLoads([]);

                const params = new URLSearchParams({
                    spreadsheetId: selectedMonth,
                    week: selectedWeek,
                });

                const data = await fetchData<{
                    loads: LoadboardLoad[];
                    totalListedDrivers: number;
                }>(
                    `/api/google/parse-loadboard?${params}`,
                    controller.signal
                );

                if (!controller.signal.aborted) {
                    setLoads(data.loads);
                    setTotalDrivers(data.totalListedDrivers);
                    setDataReady(true);
                }
            } catch (err) {
                if (!controller.signal.aborted) {
                    setDataError(
                        err instanceof Error
                            ? err.message
                            : "Failed to load driver statistics"
                    );
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoadingData(false);
                }
            }
        }

        loadDriverData();

        return () => controller.abort();
    }, [
        selectedMonth,
        selectedWeek,
        weeks,
        loadingWeeks,
    ]);

    // 5. Company options

    const companies = useMemo(
        () =>
            [...new Set(
                loads.map((load) => load.company)
            )].filter(Boolean).sort(),
        [loads]
    );

    // 6. Apply company filter

    const filteredLoads = useMemo(
        () =>
            selectedCompany === ALL_COMPANIES
                ? loads
                : loads.filter(
                    (load) =>
                        load.company === selectedCompany
                ),
        [loads, selectedCompany]
    );

    // 7. Driver statistics

    const driverStats = useMemo(
        () => calculateDriverStats(filteredLoads),
        [filteredLoads]
    );

    const topDrivers = driverStats.slice(0, 5);

    const activeDrivers = driverStats.length;

    const weeklyLoads = filteredLoads.length;

    const loading =
        loadingMonths || loadingWeeks || loadingData;

    const hasData =
        dataReady && !loading && !error;

    // UI

    return (
        <Box sx={{ mb: 3 }}>

            {/* KPI cards */}

            <DriverOverview
                activeDrivers={
                    hasData ? activeDrivers : null
                }
                weeklyLoads={
                    hasData ? weeklyLoads : null
                }
                totalDrivers={
                    hasData ? totalDrivers : null
                }
                loading={loading}
                totalDriversLoading={loading}
            />

            {/* Driver performance */}

            <Paper
                elevation={0}
                sx={{
                    p: 3,
                    borderRadius: 3,
                    border: "1px solid #E2E8F0",
                }}
            >
                <Box
                    sx={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        mb: 3,
                    }}
                >
                    <Box>
                        <Typography
                            variant="h6"
                            sx={{
                                fontWeight: 700,
                                color: "#172B45",
                            }}
                        >
                            Top Performing Drivers
                        </Typography>

                        <Typography
                            variant="body2"
                            color="text.secondary"
                        >
                            Top 5 drivers ranked by gross revenue
                        </Typography>
                    </Box>

                    <Box
                        sx={{
                            bgcolor: "#E8F5F5",
                            color: "#168F91",
                            p: 1.5,
                            borderRadius: 2,
                            display: "flex",
                        }}
                    >
                        <EmojiEventsOutlinedIcon />
                    </Box>
                </Box>

                {/* Filters */}

                <Grid container spacing={2} sx={{ mb: 3 }}>

                    <Grid size={{ xs: 12, md: 4 }}>
                        <TextField
                            select
                            fullWidth
                            size="small"
                            label="Month"
                            value={selectedMonth}
                            disabled={
                                loadingMonths ||
                                loadboards.length === 0
                            }
                            onChange={(event) => {
                                setWeeks([]);
                                setSelectedWeek("");
                                setLoads([]);
                                setDataReady(false);
                                setLoadingWeeks(true);
                                setSelectedCompany(
                                    ALL_COMPANIES
                                );
                                setSelectedMonth(
                                    event.target.value
                                );
                            }}
                        >
                            {loadboards.map((month) => (
                                <MenuItem
                                    key={month.id}
                                    value={month.id}
                                >
                                    {month.label}
                                </MenuItem>
                            ))}
                        </TextField>
                    </Grid>

                    <Grid size={{ xs: 12, md: 4 }}>
                        <TextField
                            select
                            fullWidth
                            size="small"
                            label="Week"
                            value={selectedWeek}
                            disabled={
                                loadingMonths ||
                                loadingWeeks ||
                                weeks.length === 0
                            }
                            onChange={(event) => {
                                setLoads([]);
                                setDataReady(false);
                                setLoadingData(true);
                                setSelectedCompany(
                                    ALL_COMPANIES
                                );
                                setSelectedWeek(
                                    event.target.value
                                );
                            }}
                        >
                            {weeks.map((week) => (
                                <MenuItem
                                    key={week.id}
                                    value={week.title}
                                >
                                    {week.title}
                                </MenuItem>
                            ))}
                        </TextField>
                    </Grid>

                    <Grid size={{ xs: 12, md: 4 }}>
                        <TextField
                            select
                            fullWidth
                            size="small"
                            label="Company"
                            value={selectedCompany}
                            disabled={
                                loading ||
                                companies.length === 0
                            }
                            onChange={(event) =>
                                setSelectedCompany(
                                    event.target.value
                                )
                            }
                        >
                            <MenuItem value={ALL_COMPANIES}>
                                All Companies
                            </MenuItem>

                            {companies.map((company) => (
                                <MenuItem
                                    key={company}
                                    value={company}
                                >
                                    {company}
                                </MenuItem>
                            ))}
                        </TextField>
                    </Grid>

                </Grid>

                {/* Error state */}

                {error && (
                    <Alert severity="error">
                        {error}
                    </Alert>
                )}

                {/* Loading state */}

                {loading && (
                    <Box
                        sx={{
                            py: 5,
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "center",
                            gap: 2,
                        }}
                    >
                        <CircularProgress
                            size={30}
                            sx={{ color: "#168F91" }}
                        />

                        <Typography color="text.secondary">
                            Loading driver statistics...
                        </Typography>
                    </Box>
                )}

                {/* Empty state */}

                {!loading &&
                    !error &&
                    topDrivers.length === 0 && (
                        <Alert severity="info">
                            No driver records found for this period.
                        </Alert>
                    )}

                {/* Driver ranking table */}

                {hasData && topDrivers.length > 0 && (
                    <TableContainer>
                        <Table
                            size="small"
                            sx={{ minWidth: 850 }}
                        >
                            <TableHead>
                                <TableRow
                                    sx={{
                                        bgcolor: "#F8FAFC",
                                        "& th": {
                                            fontWeight: 600,
                                            color: "#64748B",
                                        },
                                    }}
                                >
                                    <TableCell>Rank</TableCell>
                                    <TableCell>Driver Name</TableCell>
                                    <TableCell>Assigned Company</TableCell>
                                    <TableCell align="right">
                                        Loads
                                    </TableCell>
                                    <TableCell align="right">
                                        Gross Revenue
                                    </TableCell>
                                    <TableCell align="right">
                                        Miles
                                    </TableCell>
                                    <TableCell align="right">
                                        RPM
                                    </TableCell>
                                </TableRow>
                            </TableHead>

                            <TableBody>
                                {topDrivers.map(
                                    (driver, index) => (
                                        <TableRow
                                            key={driver.driverName}
                                            hover
                                        >
                                            <TableCell>
                                                <Box
                                                    sx={{
                                                        width: 30,
                                                        height: 30,
                                                        borderRadius: 2,
                                                        display: "flex",
                                                        alignItems: "center",
                                                        justifyContent: "center",
                                                        bgcolor:
                                                            index === 0
                                                                ? "#FFF4D6"
                                                                : "#F1F5F9",
                                                        color:
                                                            index === 0
                                                                ? "#B8860B"
                                                                : "#64748B",
                                                        fontWeight: 700,
                                                    }}
                                                >
                                                    {index + 1}
                                                </Box>
                                            </TableCell>

                                            <TableCell>
                                                <Box
                                                    sx={{
                                                        display: "flex",
                                                        alignItems: "center",
                                                        gap: 1.5,
                                                    }}
                                                >
                                                    <Box
                                                        sx={{
                                                            display: "flex",
                                                            bgcolor: "#E8F5F5",
                                                            color: "#168F91",
                                                            p: 1,
                                                            borderRadius: 2,
                                                        }}
                                                    >
                                                        <PersonOutlineIcon
                                                            fontSize="small"
                                                        />
                                                    </Box>

                                                    <Typography
                                                        variant="body2"
                                                        sx={{
                                                            fontWeight: 600,
                                                        }}
                                                    >
                                                        {driver.driverName}
                                                    </Typography>
                                                </Box>
                                            </TableCell>

                                            <TableCell>
                                                <Box
                                                    sx={{
                                                        display: "flex",
                                                        flexWrap: "wrap",
                                                        gap: 0.5,
                                                    }}
                                                >
                                                    {driver.companies.length
                                                        ? driver.companies.map(
                                                            (company) => (
                                                                <Chip
                                                                    key={company}
                                                                    label={company}
                                                                    size="small"
                                                                    sx={{
                                                                        bgcolor: "#E8F5F5",
                                                                        color: "#168F91",
                                                                        fontWeight: 500,
                                                                    }}
                                                                />
                                                            )
                                                        )
                                                        : "N/A"}
                                                </Box>
                                            </TableCell>

                                            <TableCell align="right">
                                                {driver.totalLoads}
                                            </TableCell>

                                            <TableCell
                                                align="right"
                                                sx={{
                                                    fontWeight: 700,
                                                    color: "#172B45",
                                                }}
                                            >
                                                {formatMoney(
                                                    driver.totalGross
                                                )}
                                            </TableCell>

                                            <TableCell align="right">
                                                {formatNumber(
                                                    driver.totalMiles
                                                )}
                                            </TableCell>

                                            <TableCell align="right">
                                                {driver.revenuePerMile === null
                                                    ? "N/A"
                                                    : formatMoney(
                                                        driver.revenuePerMile
                                                    )}
                                            </TableCell>
                                        </TableRow>
                                    )
                                )}
                            </TableBody>
                        </Table>
                    </TableContainer>
                )}

                <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{ display: "block", mt: 2 }}
                >
                    Companies reflect the selected Loadboard
                    records. RPM excludes loads with missing
                    or zero mileage.
                </Typography>

            </Paper>
        </Box>
    );
}
