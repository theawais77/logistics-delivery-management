import type { Metadata } from "next";
import { Inter } from "next/font/google";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { LogoutButton } from "@/components/logout-button";
import { MainNav } from "@/components/main-nav";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], display: "swap", variable: "--font-sans" });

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
    <html lang="en" className={inter.variable}>
      <body>
        <header className="topbar">
          <Link className="brand" href="/">
            <span className="brand-mark">LDM</span>
            <span className="brand-text">Logistics</span>
          </Link>
          <MainNav role={user?.role ?? null} />
          <div className="auth-area">
            {user ? (
              <>
                <span className="user-chip">
                  <span className="user-name">{user.fullName}</span>
                  <span className={`role-badge role-${user.role}`}>{user.role}</span>
                </span>
                <LogoutButton />
              </>
            ) : (
              <>
                <Link className="nav-link" href="/login">
                  Login
                </Link>
                <Link className="button" href="/register">
                  Register
                </Link>
              </>
            )}
          </div>
        </header>
        <main className="page-shell">{children}</main>
      </body>
    </html>
  );
}
