
"use client";

import { useEffect, useState, type MouseEvent } from "react";
import {
    AppBar,
    Toolbar,
    Typography,
    Box,
    IconButton,
    Avatar,
    Menu,
    MenuItem,
    ListItemIcon,
    ListItemText,
    Divider,
    CircularProgress,
} from "@mui/material";

import NotificationsNoneIcon from "@mui/icons-material/NotificationsNone";
import LoginIcon from "@mui/icons-material/Login";
import LogoutIcon from "@mui/icons-material/Logout";
import SettingsIcon from "@mui/icons-material/Settings";

import { usePathname, useRouter } from "next/navigation";

type GoogleUser = {
    id: string;
    name: string;
    email: string;
    picture: string;
};

const pageTitles: Record<string, string> = {
    "/": "Dashboard",
    "/drivers": "Drivers",
    "/statements": "Statements",
    "/pdf-generator": "PDF Generator",
    "/email-history": "Email History",
    "/settings": "Settings",
    "/login": "Login",
};

export default function Header() {
    const pathname = usePathname();
    const router = useRouter();

    const title = pageTitles[pathname] || "Trucking Manager";

    const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
    const [user, setUser] = useState<GoogleUser | null>(null);
    const [loading, setLoading] = useState(true);

    const open = Boolean(anchorEl);

    useEffect(() => {
        const controller = new AbortController();

        async function loadProfile() {
            setLoading(true);

            try {
                const response = await fetch("/api/google/profile", {
                    cache: "no-store",
                    signal: controller.signal,
                });

                if (!response.ok) {
                    setUser(null);
                    return;
                }

                const data = await response.json();

                setUser(
                    data.authenticated && data.user
                        ? data.user
                        : null
                );
            } catch (error) {
                if (!controller.signal.aborted) {
                    console.error("Failed to load profile:", error);
                    setUser(null);
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }

        loadProfile();

        return () => controller.abort();
    }, [pathname]);

    const handleMenuOpen = (event: MouseEvent<HTMLElement>) => {
        setAnchorEl(event.currentTarget);
    };

    const handleMenuClose = () => {
        setAnchorEl(null);
    };

    const handleLogin = () => {
        handleMenuClose();
        router.push("/login");
    };


    const [loggingOut, setLoggingOut] = useState(false);

    const handleLogout = async () => {
        handleMenuClose();
        setLoggingOut(true);

        try {
            const response = await fetch("/api/google/logout", {
                method: "POST",
                credentials: "same-origin",
            });

            if (!response.ok) {
                throw new Error("Logout failed");
            }

            setUser(null);
            router.replace("/login");
            router.refresh();
        } catch (error) {
            console.error("Logout failed:", error);
            alert("Could not log out. Please try again.");
        } finally {
            setLoggingOut(false);
        }
    };


    return (
        <AppBar
            position="static"
            elevation={0}
            sx={{
                bgcolor: "#FFFFFF",
                color: "#172B45",
                borderBottom: "1px solid #E2E8F0",
            }}
        >
            <Toolbar sx={{ minHeight: 72 }}>
                <Typography
                    variant="h6"
                    sx={{ fontWeight: 600 }}
                >
                    {title}
                </Typography>

                <Box sx={{ flexGrow: 1 }} />

                <IconButton
                    color="inherit"
                    aria-label="Notifications"
                >
                    <NotificationsNoneIcon />
                </IconButton>

                <IconButton
                    onClick={handleMenuOpen}
                    aria-label="Open account menu"
                    aria-haspopup="true"
                    aria-expanded={open}
                    sx={{ ml: 2, p: 0 }}
                >
                    <Avatar
                        src={user?.picture || undefined}
                        alt={user?.name || "Account"}
                        sx={{
                            bgcolor: "#168F91",
                            width: 36,
                            height: 36,
                            fontSize: 14,
                        }}
                    >
                        {user?.name?.charAt(0).toUpperCase() || "M"}
                    </Avatar>
                </IconButton>

                <Menu
                    anchorEl={anchorEl}
                    open={open}
                    onClose={handleMenuClose}
                    anchorOrigin={{
                        vertical: "bottom",
                        horizontal: "right",
                    }}
                    transformOrigin={{
                        vertical: "top",
                        horizontal: "right",
                    }}
                    slotProps={{
                        paper: {
                            sx: {
                                mt: 1,
                                minWidth: 250,
                                borderRadius: 2,
                            },
                        },
                    }}
                >
                    {loading ? (
                        <MenuItem disabled>
                            <CircularProgress size={18} sx={{ mr: 2 }} />
                            Loading account...
                        </MenuItem>
                    ) : user ? (
                        [
                            <Box
                                key="profile"
                                sx={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 1.5,
                                    px: 2,
                                    py: 1.5,
                                }}
                            >
                                <Avatar
                                    src={user.picture || undefined}
                                    alt={user.name}
                                >
                                    {user.name.charAt(0)}
                                </Avatar>

                                <Box sx={{ minWidth: 0 }}>
                                    <Typography
                                        variant="body2"
                                        sx={{ fontWeight: 600 }}
                                    >
                                        {user.name}
                                    </Typography>

                                    <Typography
                                        variant="caption"
                                        color="text.secondary"
                                        sx={{
                                            display: "block",
                                            overflowWrap: "anywhere",
                                        }}
                                    >
                                        {user.email}
                                    </Typography>
                                </Box>
                            </Box>,

                            <Divider key="divider" />,

                            <MenuItem key="settings" disabled>
                                <ListItemIcon>
                                    <SettingsIcon fontSize="small" />
                                </ListItemIcon>
                                <ListItemText>
                                    Account Settings
                                </ListItemText>
                            </MenuItem>,

                            <MenuItem
                                key="logout"
                                onClick={handleLogout}
                                disabled={loggingOut}
                            >
                                <ListItemIcon>
                                    <LogoutIcon fontSize="small" />
                                </ListItemIcon>
                                <ListItemText>
                                    {loggingOut ? "Logging out..." : "Log out"}
                                </ListItemText>
                            </MenuItem>,
                        ]
                    ) : (
                        <MenuItem onClick={handleLogin}>
                            <ListItemIcon>
                                <LoginIcon fontSize="small" />
                            </ListItemIcon>
                            <ListItemText>
                                Sign in with Google
                            </ListItemText>
                        </MenuItem>
                    )}
                </Menu>
            </Toolbar>
        </AppBar>
    );
}
