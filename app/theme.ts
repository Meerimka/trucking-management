"use client";

import { createTheme } from "@mui/material/styles";

const theme = createTheme({
    palette: {
        mode: "light",
        primary: {
            main: "#172B45",
        },
        secondary: {
            main: "#168F91",
        },
        background: {
            default: "#F5F7FA",
            paper: "#FFFFFF",
        },
        text: {
            primary: "#172B45",
            secondary: "#64748B",
        },
    },
    shape: {
        borderRadius: 10,
    },
    typography: {
        fontFamily: "Arial, sans-serif",
        button: {
            textTransform: "none",
            fontWeight: 600,
        },
    },
});

export default theme;