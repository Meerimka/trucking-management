
"use client";

import { useState } from "react";
import {
    Box,
    Typography,
    Paper,
    Button,
    Radio,
    RadioGroup,
    FormControlLabel,
} from "@mui/material";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";

const demoStatements = [
    { id: "1", name: "statement 1" },
    { id: "2", name: "statement-2" },
    { id: "3", name: "statement 3" },
];

export default function StatementsPage() {
    const [selected, setSelected] = useState("");

    return (
        <Box>
            <Typography
                variant="h4"
                sx={{ fontWeight: 700, mb: 1 }}
            >
                Statements
            </Typography>

            <Typography color="text.secondary" sx={{ mb: 4 }}>
                Select a driver's statement to generate a PDF.
            </Typography>

            <Paper
                elevation={0}
                sx={{
                    p: 3,
                    borderRadius: 2,
                    border: "1px solid #e0e0e0",
                }}
            >
                <Typography variant="h6" sx={{ mb: 2 }}>
                    Available Statements
                </Typography>

                <RadioGroup
                    value={selected}
                    onChange={(e) => setSelected(e.target.value)}
                >
                    {demoStatements.map((statement) => (
                        <FormControlLabel
                            key={statement.id}
                            value={statement.id}
                            control={<Radio />}
                            label={
                                <Box
                                    sx={{
                                        display: "flex",
                                        alignItems: "center",
                                        gap: 1,
                                    }}
                                >
                                    <DescriptionOutlinedIcon color="action" />
                                    <Typography>{statement.name}</Typography>
                                </Box>
                            }
                        />
                    ))}
                </RadioGroup>

                <Button
                    variant="contained"
                    disabled={!selected}
                    sx={{ mt: 3 }}
                    onClick={() =>
                        alert("PDF generation will be connected later.")
                    }
                >
                    Generate PDF
                </Button>
            </Paper>
        </Box>
    );
}
