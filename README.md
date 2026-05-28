# Logistics & Delivery Management System

ADBMS project using Next.js and Neon PostgreSQL. The application is intentionally SQL-first: API routes use `pg` and raw parameterized SQL so database concepts are visible and easy to explain.

## Setup

1. Install dependencies:

```bash
npm.cmd install
```

2. Copy `.env.local.example` to `.env.local` and set:

```env
DATABASE_URL="your Neon PostgreSQL connection string"
JWT_SECRET="a long random secret"
```

3. Run database scripts:

```bash
npm.cmd run db:schema
npm.cmd run db:seed
npm.cmd run db:indexes
```

4. Start the app:

```bash
npm.cmd run dev
```

## Demo Accounts

After seeding, use these emails:

- `admin@ldm.test`
- `staff@ldm.test`
- `customer@ldm.test`

Seed password: `password`

## ADBMS Highlights

- Raw SQL using `pg`
- Normalized PostgreSQL schema
- Foreign keys, unique constraints, check constraints
- Triggers for `updated_at` and shipment status audit logging
- Atomic shipment creation transaction
- Driver assignment transaction using `SELECT ... FOR UPDATE`
- Indexing strategy in `src/sql/indexes.sql`
- Report and optimization queries in `src/sql/report_queries.sql`
