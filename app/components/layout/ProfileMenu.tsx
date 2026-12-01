
"use client";

import { useState, MouseEvent } from "react";
import { useRouter } from "next/navigation";
import {
    Avatar,
    IconButton,
    Menu,
    MenuItem,
    ListItemIcon,
    ListItemText,
    Divider,
} from "@mui/material";
import LoginIcon from "@mui/icons-material/Login";
import LogoutIcon from "@mui/icons-material/Logout";
import SettingsIcon from "@mui/icons-material/Settings";

export default function ProfileMenu() {
    const router = useRouter();
    const [anchorEl, setAnchorEl] =
        useState<HTMLElement | null>(null);

    const open = Boolean(anchorEl);

    const handleOpen = (event: MouseEvent<HTMLElement>) => {
        setAnchorEl(event.currentTarget);
    };

    const handleClose = () => {
        setAnchorEl(null);
    };

    const handleLogin = () => {
        handleClose();
        router.push("/login");
    };

    return (
        <>
            <IconButton onClick={handleOpen} size="small">
                <Avatar sx={{ bgcolor: "#168F95" }}>
                    M
                </Avatar>
            </IconButton>

            <Menu
                anchorEl={anchorEl}
                open={open}
                onClose={handleClose}
            >
                <MenuItem onClick={handleLogin}>
                    <ListItemIcon>
                        <LoginIcon fontSize="small" />
                    </ListItemIcon>
                    <ListItemText>Sign in with Google</ListItemText>
                </MenuItem>

                <Divider />

                <MenuItem disabled>
                    <ListItemIcon>
                        <SettingsIcon fontSize="small" />
                    </ListItemIcon>
                    <ListItemText>Account Settings</ListItemText>
                </MenuItem>

                <MenuItem disabled>
                    <ListItemIcon>
                        <LogoutIcon fontSize="small" />
                    </ListItemIcon>
                    <ListItemText>Log out</ListItemText>
                </MenuItem>
            </Menu>
        </>
    );
}
