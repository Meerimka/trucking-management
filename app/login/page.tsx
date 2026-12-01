
"use client";

import {
    Box,
    Button,
    Container,
    Paper,
    Typography,
} from "@mui/material";
import LocalShippingOutlinedIcon from "@mui/icons-material/LocalShippingOutlined";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";

export default function LoginPage() {
    const handleGoogleLogin = () => {
        window.location.href = "/api/google/login";
    };

    return (
        <Box
            sx={{
                minHeight: "100vh",
                bgcolor: "#F3F5F8",
            }}
        >
            <Box
                sx={{
                    bgcolor: "#172535",
                    color: "white",
                    px: 4,
                    py: 2,
                    display: "flex",
                    alignItems: "center",
                    gap: 1.5,
                }}
            >
                <LocalShippingOutlinedIcon />
                <Typography
                    sx={{
                        fontWeight: 700,
                        color: "#FFFFFF",
                    }}
                >
                    Trucking Management
                </Typography>
            </Box>

            <Container
                maxWidth="sm"
                sx={{
                    minHeight: "calc(100vh - 65px)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    py: 4,
                }}
            >
                <Paper
                    elevation={0}
                    sx={{
                        width: "100%",
                        maxWidth: 420,
                        p: { xs: 3, sm: 5 },
                        borderRadius: 3,
                        border: "1px solid #DFE4EB",
                        textAlign: "center",
                    }}
                >
                    <LocalShippingOutlinedIcon
                        sx={{
                            fontSize: 48,
                            color: "#2269B2",
                            mb: 2,
                        }}
                    />

                    <Typography
                        variant="h5"
                        sx={{
                            fontWeight: 700,
                            color: "#172535",
                        }}
                    >
                        Welcome back
                    </Typography>

                    <Typography
                        sx={{
                            color: "#66758A",
                            mt: 1,
                            mb: 4,
                        }}
                    >
                        Sign in to manage drivers,
                        statements, and reports.
                    </Typography>

                    <Button
                        fullWidth
                        variant="outlined"
                        size="large"
                        onClick={handleGoogleLogin}
                        startIcon={
                            <Box
                                component="span"
                                sx={{
                                    fontWeight: 800,
                                    color: "#4285F4",
                                    fontSize: 22,
                                }}
                            >
                                G
                            </Box>
                        }
                        sx={{
                            py: 1.5,
                            borderColor: "#D8DEE8",
                            color: "#263547",
                            textTransform: "none",
                            fontWeight: 600,
                            "&:hover": {
                                bgcolor: "#F4F7FB",
                                borderColor: "#2269B2",
                            },
                        }}
                    >
                        Continue with Google
                    </Button>

                    <Typography
                        variant="body2"
                        sx={{ color: "#758295", mt: 3 }}
                    >
                        Connect your Google account securely
                        to access authorized Drive files.
                    </Typography>

                    <Box
                        sx={{
                            mt: 4,
                            display: "flex",
                            justifyContent: "center",
                            alignItems: "center",
                            gap: 1,
                            color: "#758295",
                        }}
                    >
                        <LockOutlinedIcon fontSize="small" />
                        <Typography variant="caption">
                            Secure Google OAuth 2.0 authentication
                        </Typography>
                    </Box>
                </Paper>
            </Container>
        </Box>
    );
}
