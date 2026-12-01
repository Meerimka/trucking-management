
"use client";

import {
    Box,
    Grid,
    Paper,
    Typography,
    Skeleton,
} from "@mui/material";

import PeopleOutlineIcon from "@mui/icons-material/PeopleOutlineOutlined";
import PersonOutlineIcon from "@mui/icons-material/PersonOutlineOutlined";
import LocalShippingOutlinedIcon from "@mui/icons-material/LocalShippingOutlined";

type DriverOverviewProps = {
    activeDrivers: number | null;
    weeklyLoads: number | null;
    totalDrivers: number | null;
    loading?: boolean;
    totalDriversLoading?: boolean;
};

export default function DriverOverview({
                                           activeDrivers,
                                           weeklyLoads,
                                           totalDrivers,
                                           loading = false,
                                           totalDriversLoading = false,
                                       }: DriverOverviewProps) {
    const cards = [
        {
            title: "Active Drivers",
            value: activeDrivers,
            description: "Drivers with loads in selected week",
            icon: <PersonOutlineIcon />,
            loading,
        },
        {
            title: "Weekly Loads",
            value: weeklyLoads,
            description: "Loads in selected week",
            icon: <LocalShippingOutlinedIcon />,
            loading,
        },
        {
            title: "Total Drivers",
            value: totalDrivers,
            description: "All listed drivers in selected week",
            icon: <PeopleOutlineIcon />,
            loading: totalDriversLoading,
        },
    ];

    return (
        <Grid container spacing={2} sx={{ mb: 3 }}>
            {cards.map((card) => (
                <Grid
                    key={card.title}
                    size={{ xs: 12, sm: 6, md: 4 }}
                >
                    <Paper
                        elevation={0}
                        sx={{
                            p: 3,
                            height: "100%",
                            boxSizing: "border-box",
                            borderRadius: 3,
                            border: "1px solid #E2E8F0",
                        }}
                    >
                        <Box
                            sx={{
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "space-between",
                                mb: 2,
                            }}
                        >
                            <Typography
                                sx={{
                                    fontWeight: 500,
                                    color: "#64748B",
                                    fontSize: 14,
                                }}
                            >
                                {card.title}
                            </Typography>

                            <Box
                                sx={{
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    width: 42,
                                    height: 42,
                                    borderRadius: 2,
                                    backgroundColor: "#E8F5F5",
                                    color: "#168F91",
                                }}
                            >
                                {card.icon}
                            </Box>
                        </Box>

                        <Typography
                            variant="h4"
                            sx={{
                                fontWeight: 700,
                                color: "#172B45",
                                mb: 1,
                            }}
                        >
                            {card.loading ? (
                                <Skeleton width={80} />
                            ) : (
                                card.value?.toLocaleString() ?? "—"
                            )}
                        </Typography>

                        <Typography
                            variant="body2"
                            color="text.secondary"
                        >
                            {card.description}
                        </Typography>
                    </Paper>
                </Grid>
            ))}
        </Grid>
    );
}
