
"use client";

import { Box, List, ListItemButton, ListItemIcon, ListItemText, Typography } from "@mui/material";
import DashboardIcon from "@mui/icons-material/Dashboard";
import PeopleIcon from "@mui/icons-material/People";
import DescriptionIcon from "@mui/icons-material/Description";
import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdf";
import EmailIcon from "@mui/icons-material/Email";
import SettingsIcon from "@mui/icons-material/Settings";
import LocalShippingIcon from "@mui/icons-material/LocalShipping";
import Link from "next/link";
import { usePathname } from "next/navigation";

const menuItems = [
    { title: "Dashboard", path: "/", icon: <DashboardIcon /> },
    { title: "Drivers", path: "/drivers", icon: <PeopleIcon /> },
    // { title: "Statements", path: "/statements", icon: <DescriptionIcon /> },
    // { title: "PDF Generator", path: "/pdf-generator", icon: <PictureAsPdfIcon /> },
    // { title: "Email History", path: "/email-history", icon: <EmailIcon /> },
    { title: "Settings", path: "/settings", icon: <SettingsIcon /> },
];

export default function Sidebar() {
    const pathname = usePathname();

    return (
        <Box
            sx={{
                width: 250,
                minHeight: "100vh",
                bgcolor: "#172B45",
                color: "white",
                p: 2,
            }}
        >
            <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 4 }}>
                <LocalShippingIcon sx={{ color: "#53C5C1", fontSize: 30 }} />
                <Typography variant="h6" sx={{ fontWeight: 700 }}>
                    Trucking Manager
                </Typography>
            </Box>

            <List>
                {menuItems.map((item) => (
                    <ListItemButton
                        key={item.path}
                        component={Link}
                        href={item.path}
                        selected={pathname === item.path}
                        sx={{
                            borderRadius: 2,
                            mb: 1,
                            color: "white",
                            "& .MuiListItemIcon-root": { color: "#B8C7D9" },
                            "&.Mui-selected": {
                                bgcolor: "#294766",
                                "& .MuiListItemIcon-root": { color: "#53C5C1" },
                            },
                            "&.Mui-selected:hover": { bgcolor: "#355575" },
                            "&:hover": { bgcolor: "#294766" },
                        }}
                    >
                        <ListItemIcon>{item.icon}</ListItemIcon>
                        <ListItemText primary={item.title} />
                    </ListItemButton>
                ))}
            </List>
        </Box>
    );
}
