import Link from "next/link";
import { getCurrentUser, type UserRole } from "@/lib/auth";
import { DashboardClient } from "@/components/dashboard-client";

type QuickAction = { href: string; title: string; desc: string };

const ROLE_META: Record<UserRole, { subtitle: string; actions: QuickAction[] }> = {
  admin: {
    subtitle: "Full operational overview across every hub, driver, and shipment.",
    actions: [
      { href: "/shipments/new", title: "Create shipment", desc: "Book a new parcel into the network." },
      { href: "/assignments", title: "Assign driver", desc: "Dispatch with row-locked assignment." },
      { href: "/reports", title: "Reports", desc: "Operational & financial analytics." },
      { href: "/db", title: "ADBMS demos", desc: "Triggers, transactions, indexing, locks." }
    ]
  },
  staff: {
    subtitle: "Manage bookings, dispatch drivers, and monitor delivery flow.",
    actions: [
      { href: "/shipments/new", title: "Create shipment", desc: "Book a new parcel into the network." },
      { href: "/assignments", title: "Assign driver", desc: "Dispatch with row-locked assignment." },
      { href: "/shipments", title: "All shipments", desc: "Search and update status." },
      { href: "/reports", title: "Reports", desc: "Operational & financial analytics." }
    ]
  },
  driver: {
    subtitle: "Your assigned deliveries and their current progress.",
    actions: [
      { href: "/shipments", title: "My deliveries", desc: "Shipments assigned to you." },
      { href: "/reports", title: "Reports", desc: "Delivery performance." }
    ]
  },
  customer: {
    subtitle: "Track your parcels from booking to doorstep.",
    actions: [
      { href: "/shipments/new", title: "Book shipment", desc: "Send a new parcel." },
      { href: "/shipments", title: "My shipments", desc: "Status & tracking history." }
    ]
  }
};

export default async function DashboardPage() {
  const user = await getCurrentUser();
  const role = user?.role ?? "customer";
  const meta = ROLE_META[role];
  const showCharts = role === "admin" || role === "staff";
  const firstName = user?.fullName?.split(" ")[0] ?? "there";

  return (
    <>
      <section className="dash-header">
        <div>
          <span className={`role-badge role-${role}`}>{role}</span>
          <h1>Hi {firstName} 👋</h1>
          <p className="muted">{meta.subtitle}</p>
        </div>
      </section>

      <section className="quick-actions">
        {meta.actions.map((a) => (
          <Link key={a.href} href={a.href} className="card quick-action">
            <h3>{a.title}</h3>
            <p className="muted">{a.desc}</p>
            <span className="quick-arrow">Open →</span>
          </Link>
        ))}
      </section>

      <DashboardClient showCharts={showCharts} />
    </>
  );
}
