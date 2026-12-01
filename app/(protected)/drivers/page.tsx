
"use client";

import { useState } from "react";
import {
    Box,
    Typography,
    Paper,
    TextField,
    Button,
    Stack,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import Link from "next/link";
import styles from "./Drivers.module.scss";
import PersonOutlineIcon from "@mui/icons-material/PersonOutlined";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import CalendarMonthOutlinedIcon from "@mui/icons-material/CalendarMonthOutlined";
import InputAdornment from "@mui/material/InputAdornment";
import IconButton from "@mui/material/IconButton";
import CloseIcon from "@mui/icons-material/Close";
import DriverPerformance from "../../components/drivers/DriverPerformance";

export default function DriversPage() {
    const [driverName, setDriverName] = useState("");
    const [drivers, setDrivers] = useState<
        { id: string; name: string }[]
    >([]);
    const [loading, setLoading] = useState(false);
    const [statementsLoading, setStatementsLoading] = useState(false);
    const [error, setError] = useState("");
    const [searched, setSearched] = useState(false);
    const [selectedDriver, setSelectedDriver] = useState<{
        id: string;
        name: string;
    } | null>(null);
    const [monthlyFiles, setMonthlyFiles] = useState<
        { id: string; name: string }[]
    >([]);

    const searchDrivers = async () => {
        setLoading(true);
        setError("");
        setDrivers([]);
        setSearched(false);

        try {
            const response = await fetch(
                `/api/google/drivers?name=${encodeURIComponent(driverName.trim())}`
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Failed to search drivers");
            }

            setDrivers(data.drivers);
            setSearched(true);
        } catch (error) {
            setError(
                error instanceof Error
                    ? error.message
                    : "Something went wrong"
            );
        } finally {
            setLoading(false);
        }
    };

    const selectDriver = async (driver: {
        id: string;
        name: string;
    }) => {
        // Close the selected driver when clicked again
        if (selectedDriver?.id === driver.id) {
            setSelectedDriver(null);
            setMonthlyFiles([]);
            return;
        }

        setSelectedDriver(driver);
        setMonthlyFiles([]);
        setError("");
        setStatementsLoading(true);

        try {
            const response = await fetch(
                `/api/google/files?folderId=${encodeURIComponent(driver.id)}`
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.error || "Failed to load monthly files"
                );
            }

            setMonthlyFiles(data.files);
        } catch (error) {
            setError(
                error instanceof Error
                    ? error.message
                    : "Something went wrong"
            );
        } finally {
            setStatementsLoading(false);        }
    };

    const clearSearch = () => {
        setDriverName("");
        setDrivers([]);
        setSelectedDriver(null);
        setMonthlyFiles([]);
        setError("");
        setSearched(false);
    };

    return (
        <Box className={styles.driversPage}>
            <Typography
                variant="h4"
                sx={{ fontWeight: 700, mb: 1 }}
            >
                Drivers
            </Typography>

            <Typography
                color="text.secondary"
                sx={{ mb: 4 }}
            >
                Search for a driver and access their
                Google Drive statements.
            </Typography>

            <Paper
                elevation={0}
                sx={{
                    mb:3,
                    p: 3,
                    borderRadius: 2,
                    border: "1px solid #e0e0e0",
                }}
            >
                <Typography
                    variant="h6"
                    sx={{ mb: 3 }}
                >
                    Find Driver
                </Typography>

                <Stack direction="row" spacing={2}>

                    <TextField
                        fullWidth
                        label="Driver Name"
                        placeholder="Enter driver's name"
                        value={driverName}
                        onChange={(e) => setDriverName(e.target.value)}
                        onKeyDown={(event) => {
                            if (
                                event.key === "Enter" &&
                                !event.nativeEvent.isComposing &&
                                driverName.trim() &&
                                !loading
                            ) {
                                event.preventDefault();
                                searchDrivers();
                            }
                        }}
                        slotProps={{
                            input: {
                                endAdornment: driverName ? (
                                    <InputAdornment position="end">
                                        <IconButton
                                            onClick={clearSearch}
                                            edge="end"
                                            aria-label="Clear search"
                                            size="small"
                                        >
                                            <CloseIcon fontSize="small" />
                                        </IconButton>
                                    </InputAdornment>
                                ) : null,
                            },
                        }}
                    />


                    <Button
                        variant="contained"
                        startIcon={<SearchIcon />}
                        disabled={!driverName.trim() || loading}
                        sx={{ px: 4 }}
                        onClick={searchDrivers}
                    >
                        {loading ? "Searching..." : "Search"}
                    </Button>
                </Stack>
                {error && (
                    <Typography color="error" sx={{ mt: 2 }}>
                        {error}
                    </Typography>
                )}

                {searched && drivers.length === 0 && (
                    <Typography sx={{ mt: 2 }} color="text.secondary">
                        No driver folders found.
                    </Typography>
                )}



                {drivers.map((driver) => (
                    <Box key={driver.id}>
                        <Box
                            className={`${styles.driverRow} ${
                                selectedDriver?.id === driver.id
                                    ? styles.selectedDriver
                                    : ""
                            }`}
                            onClick={() => {
                                if (!loading && !statementsLoading) selectDriver(driver);
                            }}
                            role="button"
                            tabIndex={loading || statementsLoading ? -1 : 0}
                            aria-disabled={loading || statementsLoading}
                            aria-expanded={selectedDriver?.id === driver.id}
                            onKeyDown={(event) => {
                                if (
                                    !loading && !statementsLoading &&
                                    (event.key === "Enter" || event.key === " ")
                                ) {
                                    event.preventDefault();
                                    selectDriver(driver);
                                }
                            }}
                        >
                            <Box className={styles.driverInfo}>
                                <Box className={styles.driverIcon}>
                                    <PersonOutlineIcon />
                                </Box>

                                <Box>
                                    <Typography className={styles.driverName}>
                                        {driver.name}
                                    </Typography>

                                    <Typography className={styles.driverSubtitle}>
                                        Google Drive folder
                                    </Typography>
                                </Box>
                            </Box>

                            <ChevronRightIcon
                                className={styles.arrowIcon}
                                sx={{
                                    transform:
                                        selectedDriver?.id === driver.id
                                            ? "rotate(90deg)"
                                            : "rotate(0deg)",
                                    transition: "transform 0.2s ease",
                                }}
                            />
                        </Box>

                        {selectedDriver?.id === driver.id && (
                            <Box className={styles.expandedContent}>
                                {statementsLoading ? (
                                    <Typography>Loading monthly files...</Typography>
                                ) : monthlyFiles.length === 0 ? (
                                    <Typography color="text.secondary">
                                        No monthly spreadsheets found.
                                    </Typography>
                                ) : (
                                    monthlyFiles.map((file) => (
                                        <Box
                                            key={file.id}
                                            component={Link}
                                            href={`/statements?spreadsheetId=${encodeURIComponent(file.id)}`}
                                            className={styles.monthRow}
                                        >
                                            <CalendarMonthOutlinedIcon />

                                            <Typography>{file.name}</Typography>

                                            <ChevronRightIcon />
                                        </Box>
                                    ))
                                )}
                            </Box>
                        )}
                    </Box>
                ))}
            </Paper>

            <DriverPerformance />

        </Box>
    );
}
