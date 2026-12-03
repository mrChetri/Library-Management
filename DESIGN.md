# Design System — Library Management System (V1)

> **Scope:** Applies to the public catalogue, `/member` portal, and `/admin` staff dashboard defined in [docs/spec.md](./docs/spec.md), using canonical terms from [GLOSSARY.md](./GLOSSARY.md).

---

## 1. Visual Direction & Core Principles

- **Aesthetic:** **Unified Warm Editorial Bookstore** — inviting, paper-warm, and calm for public discovery, while structured and high-clarity for `/member` self-service and `/admin` daily operations.
- **Surface Mode:** **Light mode only** for V1, anchored by crisp white cards and soft blush editorial bands.
- **Core Principles:**
  1. **Editorial Warmth, Operational Clarity:** Public pages use warm blush bands and generous breathing room; `/member` and `/admin` carry the exact same Slate Navy + Terracotta + White palette into clean tables, status pills, and summary cards.
  2. **Library Truth Over Storefront Noise:** Keep the visual polish of the editorial bookstore layout without e-commerce clutter (no prices, carts, star ratings, or delivery promos).
  3. **Scannable Inventory & Status:** Availability counts (`Available (N copies)` / `On Loan`), borrowing limits (`active Loans + APPROVED holds <= 3`), and overdue/fine alerts must be unmistakable at a glance.
  4. **Accessible by Default:** WCAG AA contrast (`>= 4.5:1` for body text, `>= 3:1` for large text/UI controls), visible keyboard focus rings, SVG icons only (Lucide, no emojis), and `prefers-reduced-motion` respected.

---

## 2. Color Tokens (CSS Variables / Tailwind)

### Brand & Surface Tokens

| Token | Hex | Usage |
| --- | --- | --- |
| `--bg-canvas` | `#FFFFFF` | Main page background, card surfaces, search input |
| `--bg-blush` | `#F9EFEA` | Hero section, "How Borrowing Works" band, soft highlight panels |
| `--bg-blush-strong` | `#F2DDD6` | Framed cover-art borders, subtle dividers on blush surfaces |
| `--bg-rose-bar` | `#9B6A6E` | Public secondary navigation bar |
| `--text-primary` | `#253B49` | Deep Slate Navy — headings, primary nav, `Categories` button, sidebar |
| `--text-secondary` | `#4A5D6A` | Subheadings, body copy, metadata labels |
| `--text-muted` | `#6E7F8A` | Captions, helper text, placeholders |
| `--accent-terracotta` | `#C85A4B` | Primary CTAs (`Explore More`, `Request to Borrow`, `Approve`), top utility bar, underlined headline accents |
| `--accent-terracotta-hover` | `#B24A3C` | Hover/active state for terracotta buttons and links |
| `--border-subtle` | `#E6DADA` | Card borders, table row dividers, input outlines |
| `--border-navy` | `#253B49` | Focus rings (`2px` offset outline) |

### Pastel Category Tile Tints (Public Featured Categories)

Rotate softly across category icon tiles on white cards:
- Peach: `#FBEAE3`
- Pale Mint/Sky: `#E6F0F0`
- Soft Blush: `#F9E6E6`
- Warm Cream: `#FAF2E8`

### Semantic Status Tokens

| State | Background | Text / Border | Domain Examples |
| --- | --- | --- | --- |
| **Success / Available** | `#E7F4EC` | `#1F6B43` | `BookCopy: AVAILABLE`, `Member: APPROVED`, `Fine: PAID`, `Loan: RETURNED` |
| **Warning / Pending / Held** | `#FEF3C7` | `#92400E` | `BorrowRequest: PENDING` / `APPROVED` (2-day hold), `Member: PENDING` |
| **Danger / Overdue / Lost** | `#FDE8E8` | `#B91C1C` | `Loan: OVERDUE` / `LOST`, `Fine: UNPAID`, `BorrowRequest: REJECTED`, `Member: REJECTED` |
| **Neutral / Inactive** | `#EDF1F4` | `#475569` | `BookCopy: MAINTENANCE` / `WITHDRAWN`, `BorrowRequest: CANCELLED` / `EXPIRED`, `Member: SUSPENDED`, `Fine: WAIVED` |

---

## 3. Typography

- **Font Pairing (Google Fonts via `next/font/google`):**
  - **Headings (`--font-heading`):** `Outfit` (weights `500`, `600`, `700`) — rounded geometric warmth matching the editorial display look.
  - **Body & UI (`--font-sans`):** `Work Sans` (weights `400`, `500`, `600`) — clean readability in catalogue descriptions, forms, and dense `/admin` tables.
- **Scale & Rules:**
  - **Hero H1:** `clamp(2.25rem, 4vw, 3.25rem)`, `font-weight: 700`, `line-height: 1.12`, color `#253B49`. One key word may take `#C85A4B` with a `3px` terracotta underline (`underline-offset-4`).
  - **Section H2:** `1.75rem` (`28px`), `font-weight: 700`, `#253B49`.
  - **Page / Workspace H1 (`/member`, `/admin`):** `1.5rem` (`24px`), `font-weight: 600`, `#253B49`.
  - **Card Title:** `1rem` (`16px`), `font-weight: 600`, `#253B49`, clamped to 2 lines where needed.
  - **Body:** `0.9375rem`–`1rem` (`15–16px`), `line-height: 1.6`, `#4A5D6A`.
  - **Table / Meta / Badges:** `0.8125rem`–`0.875rem` (`13–14px`).
  - **Tabular Numbers:** Apply `tabular-nums` on `BookCopy` counts, `copyCode`, dates, and rupee fine amounts (`₹10`, `₹50`).

---

## 4. Layout, Spacing & Navigation

### A. Public Catalogue Shell (`/`, `/books/[id]`)

1. **Top Utility Strip (`#C85A4B`, white text, `36px–40px` height):**
   - Left: Library borrowing policy notice (e.g., *"Free Borrowing for Members • 2-Day Hold Window • 14-Day Loans"*).
   - Right: Quick links (e.g., Library Hours, Sign In / Member Portal icon).
2. **Main Header (`#FFFFFF`, `72px–80px` height):**
   - Left: Library Brand Mark + Wordmark (Slate Navy `#253B49` + Terracotta book emblem).
   - Center: **Pill Search Bar** (`rounded-full`, `#FFFFFF` with `#E6DADA` border) containing an inline `Categories ▾` select, `Search by title, author, or ISBN...` input, and circular `#C85A4B` search button.
   - Right: Circular icon buttons for Notifications (when signed in) and Member/Account (`UserButton` or Sign In).
3. **Secondary Navigation Bar (`#9B6A6E`, white text, `48px` height):**
   - Left: Deep Slate Navy (`#253B49`) `Categories ▾` dropdown block.
   - Center/Left Links: `Catalogue`, `Available Now`, `How Borrowing Works`, `Member Portal` (or `Staff Console` for `Librarian` / `Super Admin`).
4. **Public Homepage Sections (Top to Bottom):**
   - **Hero (`#F9EFEA` with subtle botanical line-art corner accents):** Left column with Slate Navy H1 + terracotta underlined accent word, concise value prop, and pill `#C85A4B` CTA (`Browse Catalogue` / `Apply for Membership`); right column with framed book-cover showcase (`#F2DDD6` frame).
   - **Featured Categories:** Row of clean white category cards with pastel icon tiles and `Browse All >` link.
   - **Book Grids (`Available Now` & `Newest Arrivals`):** Crisp white vertical cards (`2:3` cover ratio, fallback typographic cover when `coverImageUrl` is absent, availability pill, title, author, shelf/category) + `Browse All >`.
   - **How Borrowing Works (`#F9EFEA` band):** 3-step horizontal strip (*1. Apply for Membership → 2. Request & 2-Day Hold → 3. Collect & Borrow 14 Days*).
   - **Footer (`#253B49`, white/muted text):** Library address, opening hours, quick links, and role-appropriate portal links.

### B. Authenticated Workspaces (`/member/*`, `/admin/*`)

- **Shell:** Fixed **Left Sidebar (`240px–260px` on desktop, `#253B49` Slate Navy with `#C85A4B` active item indicator)** + **Compact Top Bar (`64px`, `#FFFFFF`, border-bottom `#E6DADA`)** showing current page title, notification bell, quick link back to `Public Catalogue`, and Clerk user menu.
- **Mobile/Tablet:** Sidebar collapses into a slide-over drawer triggered by a hamburger button in the top bar.
- **`/member` Sidebar Sections:** Overview, My Loans, Borrow Requests, Fines & Payments, Notifications, Digital Member Card (`/member/profile`).
- **`/admin` Sidebar Sections:**
  - `Librarian` & `Super Admin`: Dashboard Reports, Books & Copies, Borrow Requests, Active & Overdue Loans, Membership Applications, Members, Offline Fine Payments.
  - `Super Admin` only: Categories, Staff Roles (`/admin/staff`), Library Settings, Audit Log.

---

## 5. Key Component Patterns & Interaction States

- **Buttons:**
  - Primary CTA: `#C85A4B` fill, `#FFFFFF` text, `rounded-full` in public hero/search and `rounded-lg` in workspace forms/modals.
  - Secondary: `#253B49` fill or `#FFFFFF` with `#253B49` border & text.
  - Destructive: `#B91C1C` fill (used for `Reject`, `Suspend`, `Mark Lost`, `Archive`).
  - All interactive controls include `cursor-pointer`, `150–200ms` color/shadow transitions, and disabled loading states during Server Action / API submissions.
- **Book Card (Public & Catalogue):**
  - Clean `1px solid #E6DADA` border, `rounded-xl`, `#FFFFFF` background, subtle elevation on hover.
  - Shows: Cover (`aspect-[2/3]`), Availability badge (`Available (N)` in green or `Unavailable` in neutral/amber), Title, Author, Primary Category. **No prices, no cart icon, no star ratings.**
- **Digital Membership Card (`/member/profile`):**
  - Styled as a clean Slate Navy + Terracotta accent card displaying `membershipNumber`, `Member` full name, `APPROVED` status badge, and library desk instruction.
- **Tables (`/admin` & `/member` history):**
  - White container, `#F9EFEA` or `#F8FAFC` subtle header row, `1px` `#E6DADA` row borders, comfortable `12px–16px` cell padding, sticky action column on wide tables, and horizontal scroll wrapper on small screens.
- **Forms, Modals & Confirmations:**
  - Single-column or 2-column clean forms with clear inline Zod validation errors (`#B91C1C` text + border).
  - Irreversible or money/status actions (Approve/Reject request, Confirm handover/return, Record `FinePayment`, Waive `Fine`, Suspend `Member`) require an explicit confirmation dialog or inline form with required reason/notes where specified in [docs/spec.md](./docs/spec.md).
- **Empty, Loading & Error States:**
  - Every list/table has an intentional empty state with a clear next action (e.g., *"No books match your filters — Clear filters"*), skeleton loaders matching card/table geometry, and inline alert banners for eligibility blocks (overdue `Loan`, unpaid `Fine`, `SUSPENDED` status, or borrowing cap reached).

---

## 6. Responsive Breakpoints

- **Mobile (`375px`–`767px`):** Stacked header (logo + account row above full-width search bar), horizontal scrollable category strip or 2-column category grid, 2-column (or 1-column on narrowest screens) book grid, slide-over drawer for `/member` and `/admin` sidebars, card-stack or horizontally scrollable tables.
- **Tablet (`768px`–`1023px`):** 3-column book grid, collapsible sidebar drawer on `/member` and `/admin`.
- **Desktop (`1024px`–`1440px+`):** Max container width `1280px` (`max-w-7xl`) for public pages; 4–5 column book grid; persistent left sidebar + fluid workspace content for `/member` and `/admin`.

---

## 7. Explicit Out-of-Scope / Anti-Patterns

- **No e-commerce patterns:** Never show prices, discounts, shopping carts, wishlist hearts, checkout flows, or delivery banners.
- **No unrequested social features:** No star ratings, review carousels, or author-of-the-month marketing blocks in V1.
- **No dark mode, glassmorphism, neon gradients, or emoji icons** in UI chrome.
