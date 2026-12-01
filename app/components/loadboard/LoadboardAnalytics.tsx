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
} from "@mui/material";

import AttachMoneyIcon from "@mui/icons-material/AttachMoney";
import LocalShippingOutlinedIcon from "@mui/icons-material/LocalShippingOutlined";
import PeopleOutlineIcon from "@mui/icons-material/PeopleOutlineOutlined";
import RouteOutlinedIcon from "@mui/icons-material/RouteOutlined";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import AccountBalanceWalletOutlinedIcon from "@mui/icons-material/AccountBalanceWalletOutlined";

import {
    ResponsiveContainer,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    PieChart,
    Pie,
    Cell,
    Legend,
    LineChart,
    Line,
} from "recharts";

import type { LoadboardLoad } from "../../../lib/parseLoadboard";

// Types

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

interface WeeklyData {
    week: string;
    loads: LoadboardLoad[];
}

// Design

const COLORS = [
    "#168F91",
    "#172B45",
    "#56B5B7",
    "#7493B5",
    "#E8B76C",
    "#94A3B8",
    "#8B5CF6",
];

const ALL_WEEKS = "__all_weeks__";
const ALL_COMPANIES = "__all_companies__";

const paperStyle = {
    p: 3,
    borderRadius: 3,
    border: "1px solid #E2E8F0",
    height: "100%",
};

const formatMoney = (value: number) =>
    value.toLocaleString("en-US", {
        style: "currency",
        currency: "USD",
    });

const formatNumber = (value: number) =>
    value.toLocaleString("en-US");

const formatCompact = (value: number) =>
    new Intl.NumberFormat("en-US", {
        notation: "compact",
        maximumFractionDigits: 1,
    }).format(value);

// Calculate statistics

function calculateSummary(loads: LoadboardLoad[]) {
    const totalGross =
        loads.reduce(
            (sum, load) => sum + Math.round(load.gross * 100),
            0
        ) / 100;

    const validMileageLoads = loads.filter(
        (load) => load.miles !== null && load.miles > 0
    );

    const totalMiles = validMileageLoads.reduce(
        (sum, load) => sum + (load.miles ?? 0),
        0
    );

    const grossWithMiles = validMileageLoads.reduce(
        (sum, load) => sum + load.gross,
        0
    );

    const totalDrivers = new Set(
        loads
            .map((load) => load.driverName.trim().toUpperCase())
            .filter(Boolean)
    ).size;

    return {
        totalGross,
        totalLoads: loads.length,
        totalMiles,
        totalDrivers,

        revenuePerMile:
            totalMiles > 0
                ? grossWithMiles / totalMiles
                : null,

        averageLoadRevenue:
            loads.length > 0
                ? totalGross / loads.length
                : 0,

        missingMileageLoads:
            loads.length - validMileageLoads.length,
    };
}

// Fetch helper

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
            body?.error || "Failed to retrieve Loadboard data"
        );
    }

    return response.json();
}

// KPI card

function AnalyticsCard({
                           title,
                           value,
                           icon,
                       }: {
    title: string;
    value: string;
    icon: React.ReactNode;
}) {
    return (
        <Paper elevation={0} sx={paperStyle}>
            <Box
                sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    gap: 1,
                }}
            >
                <Box sx={{ minWidth: 0 }}>
                    <Typography
                        variant="body2"
                        color="text.secondary"
                        sx={{ mb: 1 }}
                    >
                        {title}
                    </Typography>

                    <Typography
                        sx={{
                            fontSize: {
                                xs: "1.4rem",
                                md: "1.65rem",
                            },
                            fontWeight: 700,
                            color: "#172B45",
                            overflowWrap: "anywhere",
                        }}
                    >
                        {value}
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
                    {icon}
                </Box>
            </Box>
        </Paper>
    );
}

// Main component

export default function LoadboardAnalytics() {
    const [loadboards, setLoadboards] =
        useState<Loadboard[]>([]);

    const [weeks, setWeeks] = useState<Week[]>([]);

    const [selectedMonth, setSelectedMonth] =
        useState("");

    const [selectedWeek, setSelectedWeek] =
        useState("");

    const [selectedCompany, setSelectedCompany] =
        useState(ALL_COMPANIES);

    const [weeklyData, setWeeklyData] =
        useState<WeeklyData[]>([]);

    const [loadingMonths, setLoadingMonths] =
        useState(true);

    const [loadingWeeks, setLoadingWeeks] =
        useState(false);

    const [loadingData, setLoadingData] =
        useState(false);

    const [monthError, setMonthError] = useState("");
    const [weekError, setWeekError] = useState("");
    const [dataError, setDataError] = useState("");

    const error = monthError || weekError || dataError;

    // 1. Retrieve available months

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

    // 2. Retrieve weeks for selected month

    useEffect(() => {
        if (!selectedMonth) return;

        const month = loadboards.find(
            (item) => item.id === selectedMonth
        );

        if (!month) return;

        const controller = new AbortController();

        async function loadWeeks() {
            try {
                setLoadingWeeks(true);
                setWeekError("");
                setDataError("");
                setWeeks([]);
                setSelectedWeek("");
                setWeeklyData([]);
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

                setSelectedWeek(
                    data.latestCompletedWeek?.title ||
                    data.weeks[0]?.title ||
                    ""
                );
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

    // 3. Retrieve selected weekly or monthly data

    useEffect(() => {
        if (
            !selectedMonth ||
            !selectedWeek ||
            loadingWeeks ||
            weeks.length === 0
        ) return;

        const controller = new AbortController();

        async function loadAnalytics() {
            try {
                setLoadingData(true);
                setDataError("");
                setWeeklyData([]);
                setSelectedCompany(ALL_COMPANIES);

                const targetWeeks =
                    selectedWeek === ALL_WEEKS
                        ? [...weeks].reverse()
                        : weeks.filter(
                            (week) => week.title === selectedWeek
                        );

                const results = await Promise.all(
                    targetWeeks.map(async (week) => {
                        const params = new URLSearchParams({
                            spreadsheetId: selectedMonth,
                            week: week.title,
                        });

                        const data = await fetchData<WeeklyData>(
                            `/api/google/parse-loadboard?${params}`,
                            controller.signal
                        );

                        return {
                            week: week.title,
                            loads: data.loads,
                        };
                    })
                );

                if (!controller.signal.aborted) {
                    setWeeklyData(results);
                }
            } catch (err) {
                if (!controller.signal.aborted) {
                    setDataError(
                        err instanceof Error
                            ? err.message
                            : "Failed to load analytics"
                    );
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoadingData(false);
                }
            }
        }

        loadAnalytics();

        return () => controller.abort();
    }, [selectedMonth, selectedWeek, weeks, loadingWeeks]);

    // 4. Combine all selected weekly records

    const allLoads = useMemo(
        () => weeklyData.flatMap((item) => item.loads),
        [weeklyData]
    );

    // 5. Dynamic company options

    const companies = useMemo(
        () =>
            [...new Set(
                allLoads.map((load) => load.company)
            )].sort(),
        [allLoads]
    );

    // 6. Apply company filter

    const filteredLoads = useMemo(
        () =>
            selectedCompany === ALL_COMPANIES
                ? allLoads
                : allLoads.filter(
                    (load) => load.company === selectedCompany
                ),
        [allLoads, selectedCompany]
    );

    // 7. Calculate KPI values

    const summary = useMemo(
        () => calculateSummary(filteredLoads),
        [filteredLoads]
    );

    // 8. Company comparison

    const companyStats = useMemo(() => {
        const names = [
            ...new Set(
                filteredLoads.map((load) => load.company)
            ),
        ];

        return names
            .map((company) => ({
                company,
                ...calculateSummary(
                    filteredLoads.filter(
                        (load) => load.company === company
                    )
                ),
            }))
            .sort((a, b) => b.totalGross - a.totalGross);
    }, [filteredLoads]);

    // 9. Weekly revenue trends

    const weeklyTrend = useMemo(
        () =>
            weeklyData.map((item) => {
                const loads =
                    selectedCompany === ALL_COMPANIES
                        ? item.loads
                        : item.loads.filter(
                            (load) =>
                                load.company === selectedCompany
                        );

                return {
                    week: item.week,
                    ...calculateSummary(loads),
                };
            }),
        [weeklyData, selectedCompany]
    );

    // 10. Duplicate ID detection

    const duplicateCount = useMemo(() => {
        const counts = new Map<string, number>();

        filteredLoads.forEach((load) => {
            const id = load.loadId.trim().toUpperCase();

            counts.set(id, (counts.get(id) ?? 0) + 1);
        });

        return [...counts.values()].filter(
            (count) => count > 1
        ).length;
    }, [filteredLoads]);

    const loading =
        loadingMonths || loadingWeeks || loadingData;

    const hasData =
        !loading && !error && filteredLoads.length > 0;

    // UI

    return (
        <Box sx={{ mt: 4 }}>

            {/* Section heading */}

            <Typography
                variant="h5"
                sx={{
                    fontWeight: 700,
                    color: "#172B45",
                    mb: 1,
                }}
            >
                Loadboard Analytics
            </Typography>

            <Typography
                color="text.secondary"
                sx={{ mb: 3 }}
            >
                Monitor revenue, transportation activity
                and company performance.
            </Typography>

            {/* Filters */}

            <Paper
                elevation={0}
                sx={{ ...paperStyle, mb: 3 }}
            >
                <Grid container spacing={2}>

                    <Grid size={{ xs: 12, md: 4 }}>
                        <TextField
                            select
                            fullWidth
                            size="small"
                            label="Month"
                            value={selectedMonth}
                            disabled={loadingMonths}
                            onChange={(event) => {
                                setSelectedWeek("");
                                setWeeks([]);
                                setWeeklyData([]);
                                setSelectedCompany(ALL_COMPANIES);
                                setSelectedMonth(event.target.value);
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
                                setWeeklyData([]);
                                setSelectedCompany(ALL_COMPANIES);
                                setSelectedWeek(event.target.value);
                            }}
                        >
                            <MenuItem value={ALL_WEEKS}>
                                Entire Month
                            </MenuItem>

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
                            disabled={loading || companies.length === 0}
                            onChange={(event) =>
                                setSelectedCompany(event.target.value)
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
            </Paper>

            {/* Error state */}

            {error && (
                <Alert severity="error" sx={{ mb: 3 }}>
                    {error}
                </Alert>
            )}

            {/* Loading state */}

            {loading && (
                <Box
                    sx={{
                        py: 8,
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        gap: 2,
                    }}
                >
                    <CircularProgress
                        sx={{ color: "#168F91" }}
                    />

                    <Typography color="text.secondary">
                        Loading Loadboard analytics...
                    </Typography>
                </Box>
            )}

            {/* Empty state */}

            {!loading && !error && !hasData && (
                <Alert severity="info">
                    No Loadboard records found for this period.
                </Alert>
            )}

            {hasData && (
                <>
                    {/* KPI cards */}

                    <Grid container spacing={3} sx={{ mb: 3 }}>

                        <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
                            <AnalyticsCard
                                title="Gross Revenue"
                                value={formatMoney(summary.totalGross)}
                                icon={<AttachMoneyIcon />}
                            />
                        </Grid>

                        <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
                            <AnalyticsCard
                                title="Total Load Records"
                                value={formatNumber(summary.totalLoads)}
                                icon={<LocalShippingOutlinedIcon />}
                            />
                        </Grid>

                        <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
                            <AnalyticsCard
                                title="Active Driver Names"
                                value={formatNumber(summary.totalDrivers)}
                                icon={<PeopleOutlineIcon />}
                            />
                        </Grid>

                        <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
                            <AnalyticsCard
                                title="Recorded Miles"
                                value={formatNumber(summary.totalMiles)}
                                icon={<RouteOutlinedIcon />}
                            />
                        </Grid>

                        <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
                            <AnalyticsCard
                                title="Revenue per Mile"
                                value={
                                    summary.revenuePerMile === null
                                        ? "N/A"
                                        : formatMoney(summary.revenuePerMile)
                                }
                                icon={<TrendingUpIcon />}
                            />
                        </Grid>

                        <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
                            <AnalyticsCard
                                title="Average Load Revenue"
                                value={formatMoney(
                                    summary.averageLoadRevenue
                                )}
                                icon={<AccountBalanceWalletOutlinedIcon />}
                            />
                        </Grid>

                    </Grid>

                    {/* Charts */}

                    <Grid container spacing={3} sx={{ mb: 3 }}>

                        {/* Gross revenue chart */}

                        <Grid size={{ xs: 12, lg: 7 }}>
                            <Paper elevation={0} sx={paperStyle}>
                                <Typography
                                    variant="h6"
                                    sx={{ fontWeight: 600, mb: 3 }}
                                >
                                    Gross Revenue by Company
                                </Typography>

                                <Box sx={{ width: "100%", height: 320 }}>
                                    <ResponsiveContainer
                                        width="100%"
                                        height="100%"
                                    >
                                        <BarChart
                                            data={companyStats}
                                            layout="vertical"
                                            margin={{
                                                top: 10,
                                                right: 20,
                                                left: 15,
                                                bottom: 10,
                                            }}
                                        >
                                            <CartesianGrid
                                                strokeDasharray="3 3"
                                                horizontal={false}
                                                stroke="#E2E8F0"
                                            />

                                            <XAxis
                                                type="number"
                                                tickFormatter={(value) =>
                                                    `$${formatCompact(value)}`
                                                }
                                                tick={{ fontSize: 12 }}
                                            />

                                            <YAxis
                                                type="category"
                                                dataKey="company"
                                                width={125}
                                                tick={{ fontSize: 11 }}
                                            />

                                            <Tooltip
                                                formatter={(value) =>
                                                    formatMoney(Number(value))
                                                }
                                            />

                                            <Bar
                                                dataKey="totalGross"
                                                name="Gross Revenue"
                                                fill="#168F91"
                                                radius={[0, 5, 5, 0]}
                                                barSize={26}
                                            />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </Box>
                            </Paper>
                        </Grid>

                        {/* Load distribution */}

                        <Grid size={{ xs: 12, lg: 5 }}>
                            <Paper elevation={0} sx={paperStyle}>
                                <Typography
                                    variant="h6"
                                    sx={{ fontWeight: 600, mb: 3 }}
                                >
                                    Load Distribution
                                </Typography>

                                <Box sx={{ width: "100%", height: 320 }}>
                                    <ResponsiveContainer
                                        width="100%"
                                        height="100%"
                                    >
                                        <PieChart>
                                            <Pie
                                                data={companyStats}
                                                dataKey="totalLoads"
                                                nameKey="company"
                                                cx="50%"
                                                cy="45%"
                                                innerRadius={60}
                                                outerRadius={95}
                                                paddingAngle={3}
                                            >
                                                {companyStats.map(
                                                    (item, index) => (
                                                        <Cell
                                                            key={item.company}
                                                            fill={
                                                                COLORS[
                                                                index %
                                                                COLORS.length
                                                                    ]
                                                            }
                                                        />
                                                    )
                                                )}
                                            </Pie>

                                            <Tooltip />

                                            <Legend
                                                wrapperStyle={{
                                                    fontSize: 11,
                                                }}
                                            />
                                        </PieChart>
                                    </ResponsiveContainer>
                                </Box>
                            </Paper>
                        </Grid>

                    </Grid>

                    {/* Weekly revenue trend */}

                    {weeklyTrend.length > 1 && (
                        <Paper
                            elevation={0}
                            sx={{ ...paperStyle, mb: 3 }}
                        >
                            <Typography
                                variant="h6"
                                sx={{ fontWeight: 600, mb: 3 }}
                            >
                                Weekly Revenue Trend
                            </Typography>

                            <Box sx={{ width: "100%", height: 300 }}>
                                <ResponsiveContainer
                                    width="100%"
                                    height="100%"
                                >
                                    <LineChart
                                        data={weeklyTrend}
                                        margin={{
                                            top: 10,
                                            right: 25,
                                            left: 10,
                                            bottom: 10,
                                        }}
                                    >
                                        <CartesianGrid
                                            strokeDasharray="3 3"
                                            stroke="#E2E8F0"
                                        />

                                        <XAxis dataKey="week" />

                                        <YAxis
                                            tickFormatter={(value) =>
                                                `$${formatCompact(value)}`
                                            }
                                        />

                                        <Tooltip
                                            formatter={(value) =>
                                                formatMoney(Number(value))
                                            }
                                        />

                                        <Line
                                            type="linear"
                                            dataKey="totalGross"
                                            name="Gross Revenue"
                                            stroke="#168F91"
                                            strokeWidth={3}
                                            dot={{ r: 5 }}
                                            activeDot={{ r: 7 }}
                                        />
                                    </LineChart>
                                </ResponsiveContainer>
                            </Box>
                        </Paper>
                    )}

                    {/* Company performance table */}

                    <Paper
                        elevation={0}
                        sx={{ ...paperStyle, mb: 3 }}
                    >
                        <Typography
                            variant="h6"
                            sx={{ fontWeight: 600, mb: 3 }}
                        >
                            Company Performance
                        </Typography>

                        <TableContainer>
                            <Table
                                size="small"
                                sx={{ minWidth: 750 }}
                            >
                                <TableHead>
                                    <TableRow
                                        sx={{ bgcolor: "#F8FAFC" }}
                                    >
                                        <TableCell>Company</TableCell>
                                        <TableCell align="right">
                                            Loads
                                        </TableCell>
                                        <TableCell align="right">
                                            Drivers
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
                                        <TableCell align="right">
                                            Avg. Load
                                        </TableCell>
                                    </TableRow>
                                </TableHead>

                                <TableBody>
                                    {companyStats.map((item) => (
                                        <TableRow
                                            key={item.company}
                                            hover
                                        >
                                            <TableCell
                                                sx={{ fontWeight: 600 }}
                                            >
                                                {item.company}
                                            </TableCell>

                                            <TableCell align="right">
                                                {item.totalLoads}
                                            </TableCell>

                                            <TableCell align="right">
                                                {item.totalDrivers}
                                            </TableCell>

                                            <TableCell align="right">
                                                {formatMoney(item.totalGross)}
                                            </TableCell>

                                            <TableCell align="right">
                                                {formatNumber(item.totalMiles)}
                                            </TableCell>

                                            <TableCell align="right">
                                                {item.revenuePerMile === null
                                                    ? "N/A"
                                                    : formatMoney(
                                                        item.revenuePerMile
                                                    )}
                                            </TableCell>

                                            <TableCell align="right">
                                                {formatMoney(
                                                    item.averageLoadRevenue
                                                )}
                                            </TableCell>
                                        </TableRow>
                                    ))}

                                    <TableRow
                                        sx={{
                                            bgcolor: "#E8F5F5",
                                            "& td": {
                                                fontWeight: 700,
                                                color: "#172B45",
                                            },
                                        }}
                                    >
                                        <TableCell>Total</TableCell>

                                        <TableCell align="right">
                                            {summary.totalLoads}
                                        </TableCell>

                                        <TableCell align="right">
                                            {summary.totalDrivers}
                                        </TableCell>

                                        <TableCell align="right">
                                            {formatMoney(summary.totalGross)}
                                        </TableCell>

                                        <TableCell align="right">
                                            {formatNumber(summary.totalMiles)}
                                        </TableCell>

                                        <TableCell align="right">
                                            {summary.revenuePerMile === null
                                                ? "N/A"
                                                : formatMoney(
                                                    summary.revenuePerMile
                                                )}
                                        </TableCell>

                                        <TableCell align="right">
                                            {formatMoney(
                                                summary.averageLoadRevenue
                                            )}
                                        </TableCell>
                                    </TableRow>
                                </TableBody>
                            </Table>
                        </TableContainer>
                    </Paper>

                    {/* Data quality information */}

                    {(summary.missingMileageLoads > 0 ||
                        duplicateCount > 0) && (
                        <Alert severity="info" sx={{ mb: 3 }}>
                            <Typography
                                variant="body2"
                                sx={{ fontWeight: 600 }}
                            >
                                Data Quality Information
                            </Typography>

                            {summary.missingMileageLoads > 0 && (
                                <Typography variant="body2">
                                    {summary.missingMileageLoads} load
                                    records have missing or zero mileage.
                                    Their revenue is excluded from RPM
                                    calculations.
                                </Typography>
                            )}

                            {duplicateCount > 0 && (
                                <Typography variant="body2">
                                    {duplicateCount} repeated load IDs
                                    detected. Original records have been
                                    preserved for review.
                                </Typography>
                            )}
                        </Alert>
                    )}
                </>
            )}
        </Box>
    );
}