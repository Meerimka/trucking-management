
"use client";

import { useEffect, useState } from "react";
import {
    Box,
    Typography,
    Paper,
    Grid,
    CircularProgress,
    Button,
    Alert,
} from "@mui/material";

import PeopleOutlineIcon from "@mui/icons-material/PeopleOutlineOutlined";
import AttachMoneyIcon from "@mui/icons-material/AttachMoney";
import ReceiptLongOutlinedIcon from "@mui/icons-material/ReceiptLongOutlined";
import AccountBalanceWalletOutlinedIcon from "@mui/icons-material/AccountBalanceWalletOutlined";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";

import { useRouter } from "next/navigation";
import LoadboardAnalytics from "../components/loadboard/LoadboardAnalytics";


type DashboardCardProps = {
    title: string;
    value: string;
    icon: React.ReactNode;
};

function DashboardCard({
                           title,
                           value,
                           icon,
                       }: DashboardCardProps) {
    return (
        <Paper
            elevation={0}
            sx={{
                p: 3,
                borderRadius: 3,
                border: "1px solid #E2E8F0",
                height: "100%",
            }}
        >
            <Box
                sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                }}
            >
                <Box>
                    <Typography
                        variant="body2"
                        color="text.secondary"
                        sx={{ mb: 1 }}
                    >
                        {title}
                    </Typography>

                    <Typography
                        variant="h4"
                        sx={{
                            fontWeight: 700,
                            color: "#172B45",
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

export default function DashboardPage() {
    const router = useRouter();

    const [driverCount, setDriverCount] = useState<number | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const controller = new AbortController();

        async function loadDrivers() {
            try {
                setLoading(true);
                setError("");

                const response = await fetch("/api/dashboard/summary", {
                    cache: "no-store",
                    signal: controller.signal,
                });

                if (!response.ok) {
                    throw new Error("Failed to load drivers");
                }

                const data = await response.json();

                // Expected response: { drivers: [...] }
                if (typeof data.candidateDriverFolders !== "number")  {
                    throw new Error("Unexpected drivers API response");
                }

                setDriverCount(data.candidateDriverFolders);
            } catch (err) {
                if (!controller.signal.aborted) {
                    setError(
                        err instanceof Error
                            ? err.message
                            : "Failed to load dashboard"
                    );
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }

        loadDrivers();

        return () => controller.abort();
    }, []);

    return (
        <Box>
            {/*<Box sx={{ mb: 4 }}>*/}
            {/*    /!*<Typography*!/*/}
            {/*    /!*    variant="h4"*!/*/}
            {/*    /!*    sx={{*!/*/}
            {/*    /!*        fontWeight: 700,*!/*/}
            {/*    /!*        color: "#172B45",*!/*/}
            {/*    /!*        mb: 1,*!/*/}
            {/*    /!*    }}*!/*/}
            {/*    /!*>*!/*/}
            {/*    /!*    Dashboard*!/*/}
            {/*    /!*</Typography>*!/*/}

            {/*    <Typography color="text.secondary">*/}
            {/*        Overview of your trucking operations*/}
            {/*    </Typography>*/}
            {/*</Box>*/}

            {/*{error && (*/}
            {/*    <Alert severity="error" sx={{ mb: 3 }}>*/}
            {/*        {error}*/}
            {/*    </Alert>*/}
            {/*)}*/}

            {/*<Grid container spacing={3}>*/}
            {/*    <Grid size={{ xs: 12, sm: 6, lg: 3 }}>*/}
            {/*        <DashboardCard*/}
            {/*            title="Folders with Sheets"*/}
            {/*            value={*/}
            {/*                loading*/}
            {/*                    ? "Loading..."*/}
            {/*                    : driverCount?.toString() ?? "—"*/}
            {/*            }*/}
            {/*            icon={<PeopleOutlineIcon />}*/}
            {/*        />*/}
            {/*    </Grid>*/}

            {/*    <Grid size={{ xs: 12, sm: 6, lg: 3 }}>*/}
            {/*        <DashboardCard*/}
            {/*            title="Total Gross"*/}
            {/*            value="—"*/}
            {/*            icon={<AttachMoneyIcon />}*/}
            {/*        />*/}
            {/*    </Grid>*/}

            {/*    <Grid size={{ xs: 12, sm: 6, lg: 3 }}>*/}
            {/*        <DashboardCard*/}
            {/*            title="Total Expenses"*/}
            {/*            value="—"*/}
            {/*            icon={<ReceiptLongOutlinedIcon />}*/}
            {/*        />*/}
            {/*    </Grid>*/}

            {/*    <Grid size={{ xs: 12, sm: 6, lg: 3 }}>*/}
            {/*        <DashboardCard*/}
            {/*            title="Total Net Pay"*/}
            {/*            value="—"*/}
            {/*            icon={<AccountBalanceWalletOutlinedIcon />}*/}
            {/*        />*/}
            {/*    </Grid>*/}
            {/*</Grid>*/}

            {/*<Paper*/}
            {/*    elevation={0}*/}
            {/*    sx={{*/}
            {/*        mt: 4,*/}
            {/*        p: 3,*/}
            {/*        borderRadius: 3,*/}
            {/*        border: "1px solid #E2E8F0",*/}
            {/*    }}*/}
            {/*>*/}
            {/*    <Typography*/}
            {/*        variant="h6"*/}
            {/*        sx={{ fontWeight: 600, mb: 1 }}*/}
            {/*    >*/}
            {/*        Quick Actions*/}
            {/*    </Typography>*/}

            {/*    <Typography*/}
            {/*        variant="body2"*/}
            {/*        color="text.secondary"*/}
            {/*        sx={{ mb: 3 }}*/}
            {/*    >*/}
            {/*        Manage drivers and generate weekly statements.*/}
            {/*    </Typography>*/}

            {/*    <Button*/}
            {/*        variant="contained"*/}
            {/*        endIcon={<ArrowForwardIcon />}*/}
            {/*        onClick={() => router.push("/drivers")}*/}
            {/*        sx={{*/}
            {/*            bgcolor: "#168F91",*/}
            {/*            textTransform: "none",*/}
            {/*            "&:hover": {*/}
            {/*                bgcolor: "#117779",*/}
            {/*            },*/}
            {/*        }}*/}
            {/*    >*/}
            {/*        View Drivers*/}
            {/*    </Button>*/}
            {/*</Paper>*/}

            <LoadboardAnalytics />

        </Box>
    );
}
