import type { Metadata } from "next";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { LogoutButton } from "@/components/logout-button";
import "./globals.css";

export const metadata: Metadata = {
  title: "Logistics Delivery Management",
  description: "ADBMS project using Next.js and PostgreSQL"
};

export default async function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await getCurrentUser();

  return (
    <html lang="en">
      <body>
        <header className="topbar">
          <Link className="brand" href="/">
            LDM
          </Link>
          <nav>
            <Link href="/dashboard">Dashboard</Link>
            <Link href="/shipments">Shipments</Link>
            <Link href="/shipments/new">Create</Link>
            <Link href="/assignments">Assign</Link>
            <Link href="/reports">Reports</Link>
            <Link href="/db">ADBMS</Link>
          </nav>
          <div className="auth-area">
            {user ? (
              <>
                <span>{user.fullName}</span>
                <LogoutButton />
              </>
            ) : (
              <>
                <Link href="/login">Login</Link>
                <Link href="/register">Register</Link>
              </>
            )}
          </div>
        </header>
        <main className="page-shell">{children}</main>
      </body>
    </html>
  );
}
