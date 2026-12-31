# Civic Reading Room — Library Management System

**Make library borrowing predictable, from discovering a book to returning it.**

[Live demo](https://library-management-eight-amber.vercel.app/) · [Browse catalogue](https://library-management-eight-amber.vercel.app/catalogue)

## The problem

A traditional library may have a catalogue of titles, but a reader still needs to know whether a specific physical copy is available. Manual requests, membership checks and due dates can create unnecessary visits and extra work for librarians.

Civic Reading Room is a full-stack application designed for lending libraries. Readers can discover and reserve available books, while staff can handle membership, circulation and physical-copy inventory in one place. The goal is to make borrowing more transparent and reduce staff coordination around holds and returns.

## Product experience

| Area | Functionality |
| --- | --- |
| Public catalogue | Search by title, author or ISBN; filter categories and view physical-copy availability |
| Membership | Apply for membership, review applications, issue digital member cards |
| Borrowing | Submit requests, approve and allocate a physical copy, cancel or expire holds |
| Circulation | Track loans, due dates, returns and damaged/lost copies |
| Administration | Manage catalogue, inventory, users, fines, staff roles, settings and audit history |
| Notifications | In-app notifications, due-date reminders and scheduled maintenance logic |

## How it works

~~~mermaid
flowchart LR
    A[Browse catalogue] --> B[Approved member requests book]
    B --> C[Librarian reviews request]
    C --> D[Allocate available copy and create hold]
    D --> E[Collect book and start loan]
    E --> F[Return and update copy inventory]
    D --> G[Hold expires and copy released]
~~~

## Engineering decisions

- The database distinguishes a book title from each physical BookCopy so availability reflects individual copies.
- Server-side eligibility rules check approved membership, unpaid fines, overdue loans, duplicate requests and active borrowing limits.
- The approval service allocates a copy inside a database transaction using PostgreSQL row locking; audit records capture staff actions.
- A maintenance endpoint expires holds, marks overdue loans and creates reminders with idempotency keys.

## Technology and architecture

| Layer | Technology |
| --- | --- |
| UI | Next.js App Router, React, TypeScript, Tailwind CSS |
| Data | PostgreSQL, Prisma ORM and migrations |
| Authentication | Clerk with server-side role guards and verified Svix webhook handling |
| Validation and testing | Zod, Vitest, Testing Library, Playwright |
| Hosting | Vercel |

~~~text
src/app/        Public, member and admin routes; webhooks and maintenance API
src/features/   Catalogue, inventory, membership, borrowing, loans, fines,
                notifications, settings and administration
src/shared/     Authentication guards, database client and reusable utilities
prisma/         Schema, migrations and seed data
e2e/            Playwright browser tests
~~~

## Run locally

Requirements: Node.js (supported by Next.js 15), pnpm, PostgreSQL and a Clerk development instance.

~~~bash
git clone https://github.com/mrChetri/Library-Management.git
cd Library-Management
pnpm install
cp .env.example .env
~~~

Set DATABASE_URL, NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY and CLERK_SECRET_KEY in .env. Use your own development database and Clerk credentials. Set INITIAL_SUPER_ADMIN_CLERK_ID to your development staff account if you need to explore administration, and refer to .env.example for optional integration settings. Never commit credentials.

~~~bash
pnpm db:generate
pnpm db:migrate
pnpm db:seed
pnpm dev
~~~

Open http://localhost:3000.

## Quality checks

~~~bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
~~~

The repository also includes database integration tests (pnpm test:integration) and browser tests (pnpm test:e2e). Integration tests require a separate, migrated database configured with TEST_DATABASE_URL; never reuse the production database. Playwright may require a configured browser.

## Project status and next steps

The public homepage and catalogue are deployed with demonstration data. Member and staff workflows require an authenticated role and appropriate configuration. This is a portfolio application, not a claim of live library adoption or an independently security-audited production system.

A next step would be to pilot the borrowing workflow with a real library, measuring the time to find and reserve a copy, the number of expired holds, and librarian workload before and after adoption.

Built by [Gopal Chetri](https://github.com/mrChetri).
