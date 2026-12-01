
import { redirect } from "next/navigation";
import { getCurrentUserId } from "../../lib/session";

import Sidebar from "../components/layout/Sidebar";
import Header from "../components/layout/Header";

export const instant = false;

export default async function ProtectedLayout({
                                                  children,
                                              }: {
    children: React.ReactNode;
}) {
    const userId = await getCurrentUserId();

    if (!userId) {
        redirect("/login");
    }

    return (
        <div style={{ display: "flex", minHeight: "100vh" }}>
            <Sidebar />

            <div
                style={{
                    flex: 1,
                    minWidth: 0,
                    display: "flex",
                    flexDirection: "column",
                }}
            >
                <Header />

                <main style={{ flex: 1, padding: "24px" }}>
                    {children}
                </main>
            </div>
        </div>
    );
}
