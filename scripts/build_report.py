# -*- coding: utf-8 -*-
"""Generate the ADBMS project report as a .docx with screenshot placeholders."""
from docx import Document
from docx.shared import Pt, RGBColor, Inches
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

ACCENT = RGBColor(0x0F, 0x7A, 0x6F)
ACCENT_DARK = RGBColor(0x07, 0x5F, 0x57)
INK = RGBColor(0x17, 0x20, 0x26)
MUTED = RGBColor(0x5F, 0x6B, 0x74)
LIGHT = "EAF4F1"
GREY = "F4F6F8"

doc = Document()

# ---- base style ----
normal = doc.styles["Normal"]
normal.font.name = "Calibri"
normal.font.size = Pt(11)
normal.font.color.rgb = INK
normal.paragraph_format.space_after = Pt(6)
normal.paragraph_format.line_spacing = 1.15

for lvl, sz in [("Heading 1", 17), ("Heading 2", 13.5), ("Heading 3", 11.5)]:
    st = doc.styles[lvl]
    st.font.name = "Calibri"
    st.font.size = Pt(sz)
    st.font.bold = True
    st.font.color.rgb = ACCENT_DARK if lvl == "Heading 1" else ACCENT


def shade(cell, hex_color):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:fill"), hex_color)
    tcPr.append(shd)


def set_cell_border(cell, color="DCE3E8", sz=4):
    tcPr = cell._tc.get_or_add_tcPr()
    borders = OxmlElement("w:tcBorders")
    for edge in ("top", "left", "bottom", "right"):
        el = OxmlElement(f"w:{edge}")
        el.set(qn("w:val"), "single")
        el.set(qn("w:sz"), str(sz))
        el.set(qn("w:color"), color)
        borders.append(el)
    tcPr.append(borders)


def p(text="", size=11, color=INK, bold=False, italic=False, align=None, after=6, before=0):
    par = doc.add_paragraph()
    if align:
        par.alignment = align
    par.paragraph_format.space_after = Pt(after)
    par.paragraph_format.space_before = Pt(before)
    run = par.add_run(text)
    run.font.size = Pt(size)
    run.font.color.rgb = color
    run.font.bold = bold
    run.font.italic = italic
    return par


def bullets(items):
    for it in items:
        par = doc.add_paragraph(style="List Bullet")
        par.paragraph_format.space_after = Pt(3)
        if isinstance(it, tuple):
            r = par.add_run(it[0] + ": ")
            r.bold = True
            par.add_run(it[1])
        else:
            par.add_run(it)


def table(headers, rows, widths=None):
    t = doc.add_table(rows=1, cols=len(headers))
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    t.autofit = True
    hdr = t.rows[0].cells
    for i, h in enumerate(headers):
        shade(hdr[i], ACCENT_DARK and "0F7A6F")
        para = hdr[i].paragraphs[0]
        run = para.add_run(h)
        run.bold = True
        run.font.size = Pt(10)
        run.font.color.rgb = RGBColor(0xFF, 0xFF, 0xFF)
        set_cell_border(hdr[i])
    for r_i, row in enumerate(rows):
        cells = t.add_row().cells
        for i, val in enumerate(row):
            if r_i % 2 == 1:
                shade(cells[i], GREY)
            para = cells[i].paragraphs[0]
            run = para.add_run(str(val))
            run.font.size = Pt(9.5)
            set_cell_border(cells[i])
    doc.add_paragraph().paragraph_format.space_after = Pt(2)
    return t


FIG = {"n": 0}


def figure(caption, height_cm=8.0):
    """Insert a screenshot placeholder box + figure caption."""
    FIG["n"] += 1
    t = doc.add_table(rows=1, cols=1)
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    cell = t.rows[0].cells[0]
    shade(cell, GREY)
    set_cell_border(cell, color="B9C6CE", sz=8)
    cell.width = Inches(6.2)
    # vertical padding via empty lines
    cell.paragraphs[0].alignment = WD_ALIGN_PARAGRAPH.CENTER
    pad = int(height_cm / 0.55)
    for k in range(pad):
        para = cell.add_paragraph() if k else cell.paragraphs[0]
        para.alignment = WD_ALIGN_PARAGRAPH.CENTER
        if k == pad // 2:
            run = para.add_run("[  Paste screenshot here  ]")
            run.font.color.rgb = MUTED
            run.font.size = Pt(10)
            run.italic = True
    cap = doc.add_paragraph()
    cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
    cap.paragraph_format.space_before = Pt(2)
    r1 = cap.add_run(f"Figure {FIG['n']}. ")
    r1.bold = True
    r1.font.size = Pt(9.5)
    r1.font.color.rgb = ACCENT_DARK
    r2 = cap.add_run(caption)
    r2.font.size = Pt(9.5)
    r2.font.color.rgb = MUTED
    doc.add_paragraph().paragraph_format.space_after = Pt(2)


def page_number_footer():
    footer = doc.sections[0].footer
    par = footer.paragraphs[0]
    par.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = par.add_run()
    fld= OxmlElement('w:fldSimple')
    fldchar1 = OxmlElement('w:r')
    instr = OxmlElement('w:instrText')
    instr.set(qn('xml:space'), 'preserve')
    instr.text = 'PAGE'
    run._r.append(OxmlElement('w:fldChar'))
    run._r[-1].set(qn('w:fldCharType'), 'begin')
    run._r.append(instr)
    end = OxmlElement('w:fldChar'); end.set(qn('w:fldCharType'), 'end')
    run._r.append(end)
    par.runs[0].font.size = Pt(9)
    par.runs[0].font.color.rgb = MUTED


# =====================================================================
# COVER
# =====================================================================
doc.add_paragraph().paragraph_format.space_after = Pt(60)
p("ADVANCED DATABASE MANAGEMENT SYSTEMS", 13, MUTED, bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, after=2)
p("PROJECT REPORT", 13, MUTED, bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, after=40)
p("Logistics & Delivery", 40, ACCENT_DARK, bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, after=0)
p("Management System", 40, ACCENT_DARK, bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, after=14)
p("A database-first platform for shipment booking, dispatch, live tracking, and operational analytics.",
  12.5, MUTED, italic=True, align=WD_ALIGN_PARAGRAPH.CENTER, after=50)

info = doc.add_table(rows=0, cols=2)
info.alignment = WD_TABLE_ALIGNMENT.CENTER
for label, val in [
    ("Course", "Advanced Database Management Systems (ADBMS)"),
    ("Submitted to", "[ Instructor Name ]"),
    ("Group Members", "[ Name 1 – Reg # ]   ·   [ Name 2 – Reg # ]"),
    ("Class / Semester", "[ Class ]  ·  Spring 2026"),
    ("Date", "4 June 2026"),
]:
    cells = info.add_row().cells
    rl = cells[0].paragraphs[0].add_run(label)
    rl.bold = True; rl.font.size = Pt(10.5); rl.font.color.rgb = ACCENT_DARK
    rv = cells[1].paragraphs[0].add_run(val)
    rv.font.size = Pt(10.5)
doc.add_page_break()

page_number_footer()

# =====================================================================
# TABLE OF CONTENTS (manual)
# =====================================================================
doc.add_heading("Table of Contents", level=1)
toc = [
    "1. Introduction",
    "2. System Architecture",
    "3. Database Design",
    "4. Advanced Database Features",
    "5. Status State Machine (Database-Enforced)",
    "6. Concurrency Control & Isolation",
    "7. Query Optimization & EXPLAIN Analysis",
    "8. Storage, Vacuum & Maintenance",
    "9. Application Features & Role-Based Access",
    "10. Core Business Workflows",
    "11. Analytics & Reporting",
    "12. Live Shipment Tracking",
    "13. API Design",
    "14. Security",
    "15. Testing & Verification",
    "16. Setup & Deployment",
    "17. Limitations & Future Work",
    "18. Conclusion",
    "Appendix A — SQL Object Catalogue",
    "References",
]
for item in toc:
    par = doc.add_paragraph()
    par.paragraph_format.space_after = Pt(4)
    run = par.add_run(item)
    run.font.size = Pt(11)
    if not item[0].isdigit() is False and item[0].isdigit():
        run.font.color.rgb = INK
doc.add_page_break()

# =====================================================================
# 1. INTRODUCTION
# =====================================================================
doc.add_heading("1. Introduction", level=1)
doc.add_heading("1.1 Project Overview", level=2)
p("The Logistics & Delivery Management System (LDM) is a full-stack, role-based platform that manages the "
  "complete life of a shipment — from customer booking, through driver dispatch and hub-to-hub transit, to "
  "final delivery and payment settlement. It is built on Next.js 15 (App Router) with React 19 and TypeScript "
  "on the frontend, and PostgreSQL (hosted on Neon) accessed through raw, parameterized SQL using the "
  "node-postgres (pg) driver.")
p("Unlike ORM-driven projects, LDM is intentionally SQL-first: every important database operation is written "
  "as visible, parameterized SQL. This keeps advanced database behaviour — transactions, row locking, triggers, "
  "and query plans — explicit and easy to demonstrate, which is the central goal of an ADBMS project.")

doc.add_heading("1.2 Motivation", level=2)
p("Courier and logistics operations are inherently concurrent and transactional: multiple staff may dispatch "
  "drivers simultaneously, shipment status changes must be auditable, and analytical queries run over rapidly "
  "growing event and GPS data. These characteristics make logistics an ideal domain for exercising advanced "
  "PostgreSQL features such as SELECT ... FOR UPDATE locking, trigger-based auditing, partitioning of "
  "time-series data, and index-driven query optimization.")

doc.add_heading("1.3 Objectives", level=2)
bullets([
    "Model a normalized, constraint-rich relational schema for a multi-hub logistics network.",
    "Enforce business rules at the database layer using triggers and a status state machine.",
    "Guarantee atomicity of multi-step operations (booking, dispatch, status change) with explicit transactions.",
    "Demonstrate concurrency control through row-level locking and live pg_locks inspection.",
    "Optimize representative queries using composite, partial, and covering indexes, verified with EXPLAIN ANALYZE.",
    "Deliver role-based dashboards and a live tracking map over a professional, responsive UI.",
])

doc.add_heading("1.4 Scope", level=2)
p("The system covers four user roles (Admin, Staff, Driver, Customer), shipment booking and lifecycle "
  "management, driver/vehicle assignment, COD and prepaid payment handling, live GPS tracking, an operational "
  "analytics layer, and a dedicated interactive section that showcases the underlying ADBMS concepts.")

# =====================================================================
# 2. ARCHITECTURE
# =====================================================================
doc.add_heading("2. System Architecture", level=1)
doc.add_heading("2.1 Technology Stack", level=2)
table(["Layer", "Technology", "Purpose"], [
    ["Frontend", "Next.js 15 (App Router), React 19", "Server components, routing, SSR pages"],
    ["Language", "TypeScript", "Type-safe end-to-end development"],
    ["DB Access", "node-postgres (pg) + raw SQL", "Explicit, parameterized queries; no ORM abstraction"],
    ["Database", "PostgreSQL on Neon", "Serverless relational DB with advanced features"],
    ["Auth", "JWT + bcrypt (httpOnly cookie)", "Stateless, secure session handling"],
    ["Styling", "Tailwind CSS + custom design system", "Responsive, professional UI"],
    ["Charts", "Recharts", "Dashboard analytics visualizations"],
    ["Maps", "Leaflet + react-leaflet", "Live shipment tracking map"],
    ["Diagrams", "React Flow", "Interactive live schema/ER explorer"],
])
doc.add_heading("2.2 Application Architecture", level=2)
p("LDM follows Next.js App Router conventions. UI routes live under app/, and all server logic is exposed as "
  "API route handlers under app/api/. Each handler imports a small data-access helper (lib/db.ts) that provides "
  "a connection pool, a query() helper, and a withTransaction() wrapper that issues BEGIN/COMMIT and rolls back "
  "on any error. Complex multi-step logic is additionally available as PL/pgSQL functions, so the same operation "
  "can be demonstrated either from the application layer or directly in SQL.")
doc.add_heading("2.3 Directory Structure", level=2)
table(["Path", "Description"], [
    ["src/app/", "Next.js routes, role dashboards, and all API handlers"],
    ["src/app/db/", "Interactive ADBMS demo pages (schema, transactions, concurrency, indexes, storage, triggers)"],
    ["src/components/", "Client components: forms, tables, charts, stepper, tracking map"],
    ["src/lib/", "DB pool, auth, validators, status state-machine, helpers"],
    ["src/sql/", "schema.sql, seed.sql, indexes.sql, geo.sql, status_state_machine.sql, seed_demo.sql"],
    ["submission/sql/", "Numbered scripts: constraints, triggers, functions, indexes, views, partitioning"],
    ["scripts/", "run-sql.mjs SQL runner; report generator"],
])

# =====================================================================
# 3. DATABASE DESIGN
# =====================================================================
doc.add_heading("3. Database Design", level=1)
doc.add_heading("3.1 Core Entities", level=2)
table(["Entity", "Description"], [
    ["users", "All system users with role (admin/staff/driver/customer); bcrypt password hash"],
    ["hubs", "Physical distribution hubs with city, address, and geo-coordinates"],
    ["drivers", "Driver profile linked 1:1 to a user; license, phone, home hub, availability"],
    ["vehicles", "Fleet vehicles with type, capacity, current hub, availability"],
    ["shipments", "Central entity: route, parties, weight, service type, status, expected delivery"],
    ["shipment_events", "Append-only tracking timeline; one row per status/location event"],
    ["delivery_assignments", "Links a shipment to a driver + vehicle (unique per shipment)"],
    ["payments", "COD/prepaid payment per shipment with collection status"],
    ["audit_logs", "Immutable trigger-written record of shipment status changes (JSONB old/new)"],
    ["driver_locations", "GPS time-series feeding the live tracking map"],
])
doc.add_heading("3.2 Normalization", level=2)
p("The schema is normalized to Third Normal Form (3NF). Each table has a single-attribute surrogate primary "
  "key (BIGSERIAL); all non-key attributes depend on the whole key and nothing else. Repeating data is removed "
  "through foreign-key references — for example, hub identity is stored once in hubs and referenced by "
  "shipments, drivers, and vehicles rather than duplicated. Tracking history is modelled as a separate "
  "shipment_events table (1:N) rather than repeating columns on shipments.")
doc.add_heading("3.3 Constraints & Integrity", level=2)
bullets([
    ("Primary keys", "BIGSERIAL surrogate key on every table."),
    ("Foreign keys", "Enforce referential integrity with ON DELETE CASCADE/SET NULL where appropriate."),
    ("Unique constraints", "tracking_number, license_number, vehicle registration, one assignment/payment per shipment."),
    ("Check constraints", "role, status, service_type, vehicle_type, payment method/status enumerations; weight_kg > 0; origin_hub <> destination_hub."),
    ("Defaults & timestamps", "created_at/updated_at default NOW(); status defaults to 'created'."),
])
figure("Entity-Relationship Diagram of the LDM schema (live React Flow explorer at /db/schema).", 9)

# =====================================================================
# 4. ADVANCED FEATURES
# =====================================================================
doc.add_heading("4. Advanced Database Features", level=1)
doc.add_heading("4.1 Triggers", level=2)
table(["Trigger", "Event", "Purpose"], [
    ["trg_*_updated_at", "BEFORE UPDATE (6 tables)", "set_updated_at() refreshes updated_at on every row modification."],
    ["trg_shipments_audit_status", "AFTER UPDATE on shipments", "log_shipment_status_change() writes a JSONB before/after row into audit_logs whenever status changes."],
    ["trg_shipments_status_transition", "BEFORE UPDATE OF status", "enforce_shipment_status_transition() rejects illegal status jumps (see Section 5)."],
])
doc.add_heading("4.2 Stored Functions & Procedures", level=2)
table(["Function", "Description"], [
    ["create_logistics_shipment(...)", "Inserts shipment, payment, and the initial 'created' event in one atomic transaction."],
    ["assign_driver_with_lock(...)", "Locks the driver row with SELECT ... FOR UPDATE, verifies availability, then writes the assignment and flips the shipment to 'assigned'."],
    ["update_shipment_status_db(...)", "Validates and applies a status change, appends a tracking event, and settles COD payment on delivery."],
])
doc.add_heading("4.3 Views & Materialized Views", level=2)
bullets([
    ("mv_hub_workload_summary", "Materialized view pre-aggregating active shipment counts and load per hub; backed by a unique index so it can be refreshed CONCURRENTLY."),
    ("Reporting queries", "Aggregate JOINs (status distribution, active-by-hub, driver performance, payment summary) power the analytics dashboard and Reports page."),
])
doc.add_heading("4.4 Indexing Strategy", level=2)
table(["Index", "Type", "Purpose"], [
    ["idx_shipments_tracking_number", "Unique B-Tree", "O(log n) tracking-number lookups."],
    ["idx_shipments_status", "B-Tree", "Filter shipments by status."],
    ["idx_shipments_status_created_at", "Composite B-Tree", "Status + recency ordering for lists."],
    ["idx_shipments_destination_status", "Composite B-Tree", "Active-by-hub analytics."],
    ["idx_shipments_active", "Partial B-Tree", "Indexes only in-flight shipments (WHERE status NOT IN delivered/cancelled)."],
    ["idx_shipment_events_shipment_time", "Composite B-Tree", "Ordered timeline retrieval per shipment."],
    ["idx_assignments_driver_date", "Composite B-Tree", "Driver performance / workload queries."],
    ["idx_payments_method_status", "Composite B-Tree", "Payment summary aggregation."],
])
doc.add_heading("4.5 Table Partitioning", level=2)
p("Driver GPS history grows quickly. driver_location_history_partitioned is RANGE-partitioned by recorded_at "
  "into monthly partitions (e.g. 2026_05, 2026_06) plus a default partition. PostgreSQL prunes irrelevant "
  "partitions at plan time, so date-bounded tracking queries scan only the months they need.")
doc.add_heading("4.6 ACID Transactions", level=2)
p("All core operations run inside explicit BEGIN/COMMIT blocks; any error triggers an automatic ROLLBACK, so "
  "the database never reaches a partially updated state.")
bullets([
    "Booking: shipment + payment + initial event inserted atomically.",
    "Dispatch: driver lock + assignment insert + shipment status update in one transaction.",
    "Status update: shipment update + tracking event + COD settlement committed together.",
])
figure("Interactive ACID demo at /db/transactions — BEGIN → INSERT ×3 → COMMIT, with a forced-ROLLBACK option.", 7.5)

# =====================================================================
# 5. STATE MACHINE
# =====================================================================
doc.add_heading("5. Status State Machine (Database-Enforced)", level=1)
p("Shipment status follows a strict lifecycle. Rather than trusting the application, LDM enforces legal "
  "transitions inside the database with a BEFORE UPDATE OF status trigger "
  "(enforce_shipment_status_transition). Any illegal jump — for example created → delivered — raises a "
  "check_violation exception and aborts the transaction, regardless of how the UPDATE was issued.")
table(["Current status", "Allowed next states"], [
    ["created", "assigned, cancelled"],
    ["assigned", "picked_up, cancelled"],
    ["picked_up", "in_transit, delayed, cancelled"],
    ["in_transit", "arrived_at_hub, delayed, cancelled"],
    ["arrived_at_hub", "out_for_delivery, in_transit, delayed, cancelled"],
    ["out_for_delivery", "delivered, delayed, cancelled"],
    ["delayed", "in_transit, out_for_delivery, cancelled"],
    ["delivered / cancelled", "— (terminal)"],
])
p("The same table is mirrored in TypeScript (src/lib/shipment-status.ts) so the UI only offers valid next "
  "states and the API returns a friendly message, while the trigger remains the authoritative guard. Dedicated "
  "demo routes opt out per-session via a custom GUC (SET ldm.bypass_state_machine = 'on').", italic=True)
figure("Shipment detail page: lifecycle stepper and tracking timeline; the status dropdown lists only legal next states.", 8)

# =====================================================================
# 6. CONCURRENCY
# =====================================================================
doc.add_heading("6. Concurrency Control & Isolation", level=1)
p("Driver dispatch is a classic race condition: two staff members could assign the same driver at the same "
  "instant. LDM prevents this with pessimistic row locking. The assignment transaction issues "
  "SELECT id, status FROM shipments WHERE id = $1 FOR UPDATE (and locks the driver row), so a second concurrent "
  "transaction blocks until the first commits, then re-evaluates against the updated row.")
bullets([
    ("SELECT ... FOR UPDATE", "Row-level lock held until COMMIT/ROLLBACK."),
    ("lock_timeout", "Demo sessions set lock_timeout so a blocked session fails fast instead of hanging."),
    ("pg_locks", "The demo reads pg_locks live to show the granted vs waiting lock."),
])
figure("Two-session concurrency demo at /db/concurrency: Session B blocks on Session A's row lock; pg_locks shows the wait.", 8.5)

# =====================================================================
# 7. QUERY OPTIMIZATION
# =====================================================================
doc.add_heading("7. Query Optimization & EXPLAIN Analysis", level=1)
p("The Reports and /db/indexes pages run EXPLAIN (ANALYZE, BUFFERS) on representative queries before and after "
  "creating indexes. Dropping idx_shipments_status_created_at forces a sequential scan with an expensive sort; "
  "recreating it lets the planner use an index scan, cutting estimated cost and execution time on the seeded "
  "dataset. The query-plan page renders the JSON plan as a cost-coloured tree.")
table(["Scenario", "Plan", "Observation"], [
    ["Before index", "Seq Scan + Sort", "Full table scan; cost grows with row count."],
    ["After index", "Index Scan", "Planner uses the composite index; lower cost and latency."],
])
figure("EXPLAIN ANALYZE comparison before vs after index creation (/db/indexes).", 7.5)
figure("Query plan visualizer rendering EXPLAIN (FORMAT JSON) as a cost-coloured tree (/db/query-plan).", 7.5)

# =====================================================================
# 8. STORAGE
# =====================================================================
doc.add_heading("8. Storage, Vacuum & Maintenance", level=1)
p("The /db/storage page surfaces heap sizes, live vs dead tuple counts, and last-vacuum timestamps from "
  "PostgreSQL's statistics views. Triggering VACUUM ANALYZE reclaims dead tuples produced by updates and "
  "refreshes planner statistics, demonstrating MVCC bloat and its remedy.")
figure("Storage & maintenance dashboard: heap size, dead tuples, and VACUUM ANALYZE (/db/storage).", 7)

# =====================================================================
# 9. APPLICATION FEATURES / RBAC
# =====================================================================
doc.add_heading("9. Application Features & Role-Based Access", level=1)
p("Authentication issues a JWT on login, stored in an httpOnly cookie and verified on every protected route. "
  "The navigation bar, dashboard, and data queries are all role-aware.")
table(["Role", "Capabilities", "Primary screens"], [
    ["Admin", "Full operational + ADBMS access", "Dashboard, Shipments, Create, Assign, Reports, ADBMS demos"],
    ["Staff", "Booking, dispatch, monitoring", "Dashboard, Shipments, Create, Assign, Reports"],
    ["Driver", "Own assigned deliveries", "Dashboard (scoped), My Deliveries"],
    ["Customer", "Own shipments + booking", "Dashboard (scoped), Book Shipment, My Shipments"],
])
p("Dashboard statistics are scoped server-side: drivers see only shipments assigned to them and customers only "
  "their own, while staff and admins see the whole operation.", italic=True)
figure("Branded login screen with one-click demo accounts.", 7.5)
figure("Admin dashboard: role header, quick actions, KPI cards, and analytics charts.", 8.5)
figure("Driver dashboard with delivery-scoped statistics.", 7)
figure("Customer dashboard scoped to the customer's own parcels.", 7)

# =====================================================================
# 10. WORKFLOWS
# =====================================================================
doc.add_heading("10. Core Business Workflows", level=1)
doc.add_heading("10.1 Shipment Booking", level=2)
bullets([
    "Customer/staff submits sender, receiver, route, weight, and service type.",
    "A single transaction inserts the shipment, its payment row, and the initial 'created' tracking event.",
    "A unique tracking number is generated for the parcel.",
])
figure("Create-shipment form (/shipments/new).", 6.5)
doc.add_heading("10.2 Driver Assignment (Concurrency-Safe)", level=2)
bullets([
    "Staff selects a 'created' shipment, an available driver, and a vehicle.",
    "The transaction locks the rows with SELECT ... FOR UPDATE, writes the assignment, and sets status to 'assigned'.",
])
figure("Driver assignment screen — dispatch backed by row-level locking.", 6.5)
doc.add_heading("10.3 Status Updates & Tracking", level=2)
bullets([
    "Staff/driver advances status; only legal next states are offered.",
    "The status change and a new tracking event commit in one transaction; the audit trigger logs the change.",
    "On 'delivered', any COD payment is automatically settled.",
])

# =====================================================================
# 11. ANALYTICS
# =====================================================================
doc.add_heading("11. Analytics & Reporting", level=1)
p("The dashboard renders Recharts visualizations over aggregate SQL, and the Reports page presents operational "
  "and financial tables alongside a live EXPLAIN ANALYZE plan.")
bullets([
    "Shipments by status — donut chart (GROUP BY status).",
    "Active shipments by hub — bar chart (JOIN shipments → hubs).",
    "Driver performance — assigned vs delivered per driver.",
    "Payment summary — totals by method and collection status.",
    "Delayed shipments — active parcels past expected delivery date.",
])
figure("Reports page: operational and financial tables with concept labels.", 8)

# =====================================================================
# 12. TRACKING
# =====================================================================
doc.add_heading("12. Live Shipment Tracking", level=1)
p("Each shipment exposes a live map (Leaflet) that plots origin and destination hubs, the receiver location, "
  "and an animated driver marker driven by the driver_locations GPS time-series. The client polls every few "
  "seconds so the marker advances along the seeded path.")
figure("Live tracking map with hub markers, route polyline, and animated driver position (/track/[trackingNumber]).", 9)

# =====================================================================
# 13. API
# =====================================================================
doc.add_heading("13. API Design", level=1)
table(["Route group", "Responsibility"], [
    ["/api/auth/*", "Login, logout, registration, current-user."],
    ["/api/dashboard", "Role-scoped KPI counts."],
    ["/api/shipments", "List (role-scoped) and create shipments."],
    ["/api/shipments/[id]/status", "Validated status update + tracking event (transaction)."],
    ["/api/assignments", "Driver assignment with row locking."],
    ["/api/reference", "Available drivers/vehicles for assignment forms."],
    ["/api/reports, /api/reports/explain", "Aggregate reports and EXPLAIN output."],
    ["/api/track, /api/tracking/[no]", "Shipment + events + GPS path for the map."],
    ["/api/db/*", "ADBMS demo endpoints: schema, transactions, concurrency, indexes, explain, storage, triggers, version."],
])

# =====================================================================
# 14. SECURITY
# =====================================================================
doc.add_heading("14. Security", level=1)
bullets([
    ("Password hashing", "bcrypt with per-user salt; plaintext passwords are never stored."),
    ("Stateless auth", "Signed JWT in an httpOnly, SameSite cookie; verified on protected routes."),
    ("SQL injection", "All queries are parameterized ($1, $2, …); no string concatenation of user input."),
    ("Least exposure", "Role scoping restricts data visibility at the query level, not just the UI."),
])

# =====================================================================
# 15. TESTING
# =====================================================================
doc.add_heading("15. Testing & Verification", level=1)
bullets([
    "Type safety: the whole codebase passes tsc --noEmit and a production next build.",
    "State machine: verified that created → delivered is rejected while created → assigned succeeds.",
    "Concurrency: verified a second session blocks on the first session's FOR UPDATE lock.",
    "Index impact: verified plan change from Seq Scan to Index Scan via EXPLAIN ANALYZE.",
    "Seed dataset: 40+ shipments across all nine statuses with payments, events, assignments, and GPS paths.",
])

# =====================================================================
# 16. SETUP
# =====================================================================
doc.add_heading("16. Setup & Deployment", level=1)
doc.add_heading("16.1 Prerequisites", level=2)
bullets(["Node.js 20+ and npm", "A PostgreSQL database (Neon recommended)"])
doc.add_heading("16.2 Installation", level=2)
steps = [
    "Install dependencies: npm install",
    "Create .env.local with DATABASE_URL and JWT_SECRET",
    "Apply schema: npm run db:schema",
    "Seed base data: npm run db:seed",
    "Create indexes: npm run db:indexes",
    "Add geo + GPS data: npm run db:geo",
    "Apply status state machine: npm run db:state-machine",
    "Load rich demo data: npm run db:demo",
    "Start the app: npm run dev",
]
for i, s in enumerate(steps, 1):
    par = doc.add_paragraph(style="List Number")
    par.add_run(s)
doc.add_heading("16.3 Demo Accounts", level=2)
p("All seeded accounts use the password 'password': admin@ldm.test, staff@ldm.test, ali@ldm.test (driver), "
  "customer@ldm.test.")

# =====================================================================
# 17. LIMITATIONS
# =====================================================================
doc.add_heading("17. Limitations & Future Work", level=1)
bullets([
    "GPS paths are synthetically seeded; a production system would ingest real device telemetry.",
    "Real-time updates use polling; WebSockets/Server-Sent Events would push live positions.",
    "Add route optimization and ETA prediction over historical transit times.",
    "Introduce read replicas and partition-wise aggregation for very large event volumes.",
    "Add automated integration tests around the transactional functions.",
])

# =====================================================================
# 18. CONCLUSION
# =====================================================================
doc.add_heading("18. Conclusion", level=1)
p("LDM demonstrates how a logistics domain can be implemented database-first, pushing integrity and business "
  "rules down into PostgreSQL. Triggers enforce auditing and a legal status lifecycle; explicit transactions "
  "and row locking keep concurrent dispatch correct; indexing, partitioning, and EXPLAIN-driven tuning keep "
  "queries fast as data grows. The role-based application and live tracking map present these capabilities "
  "through a professional, responsive interface — making the advanced database concepts both usable and easy "
  "to demonstrate.")

# =====================================================================
# APPENDIX
# =====================================================================
doc.add_heading("Appendix A — SQL Object Catalogue", level=1)
table(["Object", "Type", "Defined in"], [
    ["10 base tables + partitioned history", "Tables", "schema.sql, 07_partitioning.sql"],
    ["set_updated_at, log_shipment_status_change, enforce_shipment_status_transition", "Trigger functions", "schema.sql, status_state_machine.sql"],
    ["create_logistics_shipment, assign_driver_with_lock, update_shipment_status_db", "Functions", "04_functions_procedures.sql"],
    ["mv_hub_workload_summary", "Materialized view", "06_views_materialized_views.sql"],
    ["8 indexes (unique, composite, partial)", "Indexes", "indexes.sql"],
    ["driver_location_history_partitioned", "RANGE partitioned table", "07_partitioning.sql"],
])

# =====================================================================
# REFERENCES
# =====================================================================
doc.add_heading("References", level=1)
refs = [
    "Next.js Documentation — https://nextjs.org/docs",
    "PostgreSQL 16 Documentation — https://www.postgresql.org/docs/16/",
    "Neon Serverless PostgreSQL — https://neon.tech/docs",
    "node-postgres (pg) — https://node-postgres.com",
    "React 19 Documentation — https://react.dev",
    "Recharts — https://recharts.org",
    "Leaflet — https://leafletjs.com",
    "PostgreSQL Triggers — https://www.postgresql.org/docs/16/plpgsql-trigger.html",
    "PostgreSQL Explicit Locking — https://www.postgresql.org/docs/16/explicit-locking.html",
    "PostgreSQL Partitioning — https://www.postgresql.org/docs/16/ddl-partitioning.html",
    "JSON Web Tokens (RFC 7519) — https://tools.ietf.org/html/rfc7519",
]
for i, r in enumerate(refs, 1):
    par = doc.add_paragraph()
    par.paragraph_format.space_after = Pt(3)
    run = par.add_run(f"{i}.  {r}")
    run.font.size = Pt(10)

doc.save("docs/Logistics_ADBMS_Report.docx")
print("Saved docs/Logistics_ADBMS_Report.docx  | figures:", FIG["n"])
