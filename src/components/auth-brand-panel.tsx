const FEATURES = [
  "Real-time shipment tracking with live GPS maps",
  "Role-based workspaces for staff, drivers & customers",
  "ACID transactions, row-locking & audit trails",
  "Operational analytics on a normalized PostgreSQL schema"
];

export function AuthBrandPanel() {
  return (
    <aside className="auth-brand">
      <div className="auth-brand-top">
        <span className="brand-mark auth-brand-mark">LDM</span>
        <span className="auth-brand-name">Logistics &amp; Delivery Management</span>
      </div>
      <div className="auth-brand-body">
        <h2>Move every parcel with confidence.</h2>
        <p>
          A database-first logistics platform that tracks shipments from booking to delivery -
          backed by advanced PostgreSQL features.
        </p>
        <ul className="auth-feature-list">
          {FEATURES.map((f) => (
            <li key={f}>
              <span className="auth-feature-tick">OK</span>
              {f}
            </li>
          ))}
        </ul>
      </div>
      <p className="auth-brand-foot">ADBMS Project - Next.js - PostgreSQL on Neon</p>
    </aside>
  );
}
