# ScrubDoc — Client-Side Document PII Sanitizer

> **Live Demo URL:** `[PASTE_PUBLISHED_LIVE_DEMO_URL_HERE]`
> *(Replace the placeholder above with your published ScrubDoc deployment URL.)*

---

## Overview & Privacy Guarantee

**ScrubDoc** is a 100% browser-based Personally Identifiable Information (PII) detection, redaction, and audit platform built for plain-text (`.txt`) and structured spreadsheet (`.csv`) documents.

ScrubDoc enforces strict local-first privacy by architecture:

- **Zero Backend Servers:** All parsing, detection, checksum validation, redaction, and audit report synthesis execute inside the user's active browser tab.
- **Zero External API Calls:** No remote LLMs, cloud classifiers, telemetry endpoints, or external HTTP requests (`fetch`, `XMLHttpRequest`, `WebSocket`, or beacons) are invoked during document processing.
- **Zero Network Egress:** Uploaded files are read locally via `FileReader`, sanitized in browser memory, and exported locally via client-side Blob downloads.
- **Zero Raw Data Persistence:** Original sensitive values and pseudonym mapping tables live strictly in transient React/JavaScript memory—nothing is written to `localStorage`, `sessionStorage`, `IndexedDB`, or cookies, and pseudonym counters reset cleanly whenever a new document is loaded or cleared.

---

## Supported PII Categories & Validation

All detection, live diff highlighting, category counts, and audit exports derive from a **single shared client-side engine** (`src/engine/piiEngine.ts` and `src/engine/validators.ts`) with deterministic priority-first overlap resolution so character offsets never collide or drift.

| Category | Detection Scope | Validation & Anti-False-Positive Guardrails |
| :--- | :--- | :--- |
| **Email Address** | RFC-5322 compatible addresses | Boundary-checked local/domain matching; case-insensitive canonical normalization |
| **Indian Phone Numbers** | `+91`, `91`, leading `0`, or 10-digit numbers (`[6-9]` start) with optional spaces/hyphens | TRAI `[6-9]` prefix check, 10-digit normalization, rejection of alphanumeric order IDs (`ORD-9876543210`), foreign `+44` prefixes, and longer digit chains |
| **IPv4 / IPv6** | Dotted-quad IPv4 and full, compressed (`::1`), or IPv4-mapped IPv6 | Strict `0–255` octet bounds (rejects leading-zero octets & `999.10.2.1`) and RFC-4291 IPv6 validation (rejects timestamps like `12:34:56`) |
| **Indian PAN** | 10-character `[A-Z]{5}[0-9]{4}[A-Z]` | Case-insensitive detection, uppercase normalization, and 4th-character Income Tax entity code check (`P, C, H, A, B, G, J, L, F, T`) |
| **12-Digit Aadhaar / ID** | 12-digit numbers (`2–9` start) with optional spaces or hyphens | **Verhoeff Dihedral D5 checksum** validation; rejects `0`/`1`-prefixed 12-digit numbers and guards against slicing longer 16-digit sequences |
| **Credit Cards** | 13–19 digit card numbers with optional spaces or hyphens | **Luhn Mod-10 checksum** validation; rejects random 16-digit numbers, identical-digit strings, and alphanumeric reference IDs |

---

## Redaction Modes & Exports

### Three Redaction Strategies
Replacements are assigned left-to-right in reading order and spliced **right-to-left** (`applyReplacementsRightToLeft`) using original start/end character offsets so earlier offsets stay intact and all surrounding whitespace, punctuation, and line breaks (`\n`, `\r\n`) are preserved.

1. **Full Mask (`FULL_MASK`)**
   - Replaces every validated PII entity with `[REDACTED]`.
2. **Partial Mask (`PARTIAL_MASK`)**
   - Retains limited non-sensitive verification context per category with bounds safety for short/malformed strings:
     - Email: `a***@finvault.in` (or `***@domain` / `****` on short inputs)
     - Indian Phone: `+91 ******3210` / `******3210`
     - IPv4 / IPv6: `192.168.***.***` / `2001:db8:****:****` / `::****`
     - PAN: `AB*****34F`
     - Aadhaar: `XXXX-XXXX-4321`
     - Credit Card: `****-****-****-0366`
3. **Consistent Pseudonymization (`PSEUDONYMIZATION`)**
   - Maps repeated normalized values (e.g., case-insensitive emails, `+91`/`0` phone variants, spaced/hyphenated cards, uppercase/lowercase PANs) to stable, per-category counters (`USER_01`, `PHONE_01`, `IP_01`, `PAN_01`, `AADHAAR_01`, `CARD_01`) that reset cleanly per document.

### Live Diff View & 1-Click Local Exports
- **Live Side-by-Side Comparison:** Synchronized original vs. sanitized view with category-coded highlights, live total occurrence counts, unique canonical value counts, and instant recalculation when toggling categories or switching modes.
- **Plain Text Export (`.txt`):** Downloads sanitized text locally as `scrubdoc-sanitized-<name>.txt`.
- **Cell-Preserving CSV Export (`.csv`):** Parses and sanitizes `.csv` files cell-by-cell (`src/engine/csv.ts`) so headers, logical row counts, quoted commas, escaped quotes (`""`), and multi-line quoted cells remain intact—exported as `scrubdoc-sanitized-<name>.csv`.
- **Zero-PII JSON Audit Report (`.json`):** Exports `scrubdoc-audit-<name>.json` containing `categoryDistribution`, `configuration.redactionMode`, `timestamps`, `processingStatus: "COMPLETED"`, `outboundNetworkRequests: 0`, and span offsets—guaranteed to never contain raw sensitive values.

---

## Local Setup & Testing

### Prerequisites
- Node.js 18+ and npm

### Commands

```bash
# 1. Install dependencies
npm install

# 2. Start the local development server (http://localhost:3000)
npm run dev

# 3. Run the deterministic PII detection, redaction, CSV & audit test suite
npx tsx src/engine/runTests.ts

# 4. Run TypeScript type checks
npm run lint

# 5. Create an optimized production bundle
npm run build
```

---

## Project Architecture

```text
src/
├── App.tsx                        # Client-side state, live memoized sanitization, local Blob exports
├── engine/
│   ├── types.ts                   # Shared categories, matches, audit schema, and engine settings
│   ├── validators.ts              # Luhn Mod-10, Verhoeff D5, IPv4/IPv6, PAN, and phone validators
│   ├── csv.ts                     # RFC-4180 cell-by-cell CSV parser & serializer with raw offset maps
│   ├── piiEngine.ts               # Candidate detection, overlap resolution, RTL redaction & audit builder
│   ├── exports.ts                 # Pure TXT, CSV, and zero-PII JSON audit artifact builders
│   ├── samples.ts                 # Built-in synthetic TXT and CSV test datasets
│   ├── testSuite.ts               # 17 deterministic verification tests
│   └── runTests.ts                # CLI test runner
└── components/
    ├── LandingPage.tsx            # Editorial product overview & live interactive preview
    ├── ScrubDocLogo.tsx           # Brand mark & wordmark
    └── workspace/                 # Dashboard, Sanitizer Workspace, Audit Analytics, Tests & Settings
```
