# January 2027 Subject Crash Courses — Design

Date: 2026-12-01
Status: approved by Emmanuel 2026-12-01
Approach: B (one dynamic route driven by a course registry)

## 1. Intent and why

Simple Tuition's bottleneck is lead flow, not conversion: under 5 enquiries a
month, of which 75%+ become paying families. An open-ended hourly-rate offer
gives a parent no reason to act today. A dated product does.

This builds four purchasable landing pages for January 2027 head-start crash
courses, one per subject, so the business has something specific to advertise
in January, which is also when education click-through peaks for the school
year. It follows the pattern already proven by the October 2026 Medicine &
Dentistry Interview Intensive ($399, paid on the page via Stripe Checkout).

## 2. Goals

1. Four landing pages, one per subject: Maths Methods, Chemistry, Biology,
   Physics. All Stage 2, aimed at students entering Year 12 in 2027.
2. Each page sells on its own with a card payment. No email round trip between
   wanting it and buying it.
3. Pages ship now, before course details are confirmed, in an honest waitlist
   state. Each flips to purchasable by editing one data file, with no code
   change and no deploy of new logic.
4. Adding a fifth subject, or the whole 2028 cohort, is a data edit.
5. English and Chinese copy, matching the rest of the site.

## 3. Non-goals

- The evergreen `/subjects/*` tutoring pages planned in `Todo.md` Phase 2.
  Explicitly deferred, so there is no keyword overlap to manage yet.
- Seat caps or inventory tracking. Emmanuel closes classes manually.
- Stage 1 / Year 11 courses.
- Online or hybrid delivery.
- Any change to what the `/interview` page does, beyond what generalising the
  shared checkout requires.
- Publishing prices for 1:1 tutoring, which stays "enquire for a quote".

## 4. Anti-goals

Things that would make this a failure even if it technically works.

1. **A page going live with an invented price, date, tutor name or claim.**
   The standing rule for this business is no guarantees or outcome claims
   until Emmanuel has approved both the exact offer and the ability to deliver
   it. Placeholders must read as placeholders, never as facts.
2. **Breaking the live `/interview` checkout, or the paid `courseEnrollments`
   rows already in production.** Those represent real money collected.
3. **Taking a card without refund terms stated on the page.**
4. **Listing a tutor on a subject page who is not teaching that class.** The
   site roster and the tutors Emmanuel actually assigns have diverged before.
5. Advertising the school trial paper library as included course material.
   The SACE Board treats non-school use of its material as commercial, and
   school trial papers are licensed to that school's students.

## 5. Constraints

- **Delivery:** in person in Adelaide. A venue line is required on a page
  before it can go on sale.
- **URLs:** `/programs/classes/<subject>-2027`, e.g.
  `/programs/classes/maths-methods-2027`. Hyphen before the year, not glued.
  This is a dated URL by choice: each year starts a fresh page rather than
  compounding SEO history on one evergreen URL.
- **Refund terms:** spot transferable to another student, no cash refund once
  the course starts, page links to `/terms`.
- **Languages:** `i18n/en.json` and `i18n/zh.json`, both populated.
- **Stack, already in place:** Next.js App Router, Convex, Stripe Checkout,
  Tailwind, i18n JSON with `LanguageContext`.
- **Existing production data:** `courseEnrollments` rows exist with no `course`
  field and with `program` / `interviewDate` columns that only make sense for
  the interview course.
- **Capacity:** no cap enforced in software.

## 6. Approaches considered

**A. Four separate pages cloned from `/interview`.**
Four route folders, four copies of the roughly 700-line client component, the
Stripe wiring duplicated four times. Maximum per-subject freedom. Rejected:
every bug needs fixing in four places, and the payment path is the last thing
that should exist in four copies.

**B. One dynamic route plus a course registry. (Chosen.)**
`app/programs/classes/[course]/page.tsx` with `generateStaticParams` producing
the four URLs, driven by a `data/crash-courses.ts` registry. The registry is
also exactly what the Stripe generalisation needs, so both halves of the work
share one source of truth. Adding a subject or a year is a data edit. The
trade-off is one layout for all four subjects.

**C. Shared component with four thin route files.**
Each subject gets a four-line `page.tsx` passing its course key into a shared
component. Same URLs, slightly more boilerplate, but one subject can diverge
visually without touching the others.

**Chosen: B**, on Emmanuel's pick. If a subject later needs its own layout,
moving from B to C is cheap because the registry and the shared component
already exist.

## 7. The design

### 7.1 Course registry

A new `data/crash-courses.ts`, typed, the single source of truth for every
course. One entry per course, keyed by its slug.

Each entry carries:

| Field | Purpose |
|---|---|
| `slug` | URL segment, e.g. `maths-methods-2027` |
| `courseKey` | Stable id written to Stripe metadata and the enrolment row, e.g. `methods_headstart_2027` |
| `subject` | Display name, e.g. "Maths Methods" |
| `stage` | "Stage 2" |
| `year` | 2027 |
| `status` | `waitlist` \| `on_sale` \| `closed` |
| `priceLabel` | Display price, e.g. "$399". Absent while on waitlist |
| `stripePriceId` | Env var name holding the Stripe Price id. Absent while on waitlist |
| `amountCents` | Used for Meta Purchase value and the enrolment row |
| `dates` | Human-readable session dates, plus a start date for copy |
| `venue` | Suburb or address line |
| `tutorSlugs` | Which tutors to show, pulled from `data/tutors.json` |
| `sessions` | Per-session breakdown, mirroring `interview.coversSessions` |

**Invariant enforced in code:** a course cannot be `on_sale` unless
`stripePriceId`, `amountCents`, `priceLabel`, `dates`, `venue` and at least
one tutor are all present. A TypeScript discriminated union on `status` makes
an incomplete on-sale course a build error rather than a runtime surprise.
This is the mechanism that makes anti-goal 1 structurally hard to violate.

### 7.2 Route and metadata

- `app/programs/classes/[course]/page.tsx`, a server component.
- `generateStaticParams` returns the four slugs, so all four are statically
  rendered. The existing static `/programs/classes` page is unaffected.
- `generateMetadata` builds title, description, canonical and OpenGraph per
  course from the registry.
- An unknown slug returns `notFound()`.
- JSON-LD per course: `Course` plus `BreadcrumbList`, and `Offer` only when the
  course is `on_sale` with a real price. No price in structured data while on
  waitlist.

### 7.3 The three page states

**`waitlist`.** Hero, the case for the course, tutors, session outline, FAQs,
and an email capture instead of a Buy button. Dates shown as "January 2027,
dates announced soon". No price anywhere on the page. Excluded from
`app/sitemap.ts`.

**`on_sale`.** Full page with real dates, price, venue and named tutors, a
details form, and a Buy button that redirects to Stripe Checkout. Refund terms
stated above the button. Included in the sitemap.

**`closed`.** Page stays up for SEO, button replaced by a line pointing at the
next cohort or `/enquire`.

### 7.4 Page structure

Follows `/interview`, which is the house pattern for a paid course page:

1. Hero: eyebrow ("Maths Methods Head Start 2027"), headline, subhead with
   format, dates and venue.
2. The stakes: why the Year 11 to Stage 2 jump costs students marks.
3. How the course helps.
4. Tutors: `TutorCard` components filtered by `tutorSlugs`.
5. Course content: the session table.
6. Pricing, with what is included and the refund terms.
7. FAQs, with `FAQPage` JSON-LD.
8. Form plus Buy button, or waitlist capture.
9. Contact line for parents who want to ask first.

### 7.5 Copy

Per-course copy lives in `i18n/en.json` and `i18n/zh.json` under a
`crashCourse.<slug>` namespace, with shared strings (form labels, errors,
Stripe notice, refund wording) under `crashCourse.common` so they are written
once. Missing `zh` keys fall back to English rather than rendering a key.

### 7.6 Backend changes

Four changes, each small, all needed before any course can go on sale.

1. **`convex/schema.ts`:** add `course: v.optional(v.string())` to
   `courseEnrollments`. Optional, so existing production rows stay valid; a row
   without it is the interview course. Make `program` and `interviewDate`
   optional, since they are interview-specific.
2. **`convex/courseCheckout.ts`:** `getPriceId()` currently reads the single
   hardcoded `STRIPE_INTERVIEW_COURSE_PRICE_ID`. It becomes a lookup of the
   course's own env var via the registry. `getPaidAmountCents` currently
   rejects anything whose `metadata.course` is not `interview_intensive`; it
   accepts any key the registry knows.
3. **`convex/courseWebhook.ts`:** same widening, from one literal course key to
   any registry key. Per-course Meta Conversions API value comes from the
   session, as it already does.
4. **Success page:** `/interview/success` is interview-specific. Add
   `/programs/classes/[course]/success`, reusing the existing success component
   with per-course copy. `/interview/success` keeps working unchanged.

The registry needs to be importable from both Next.js and Convex, so it lives
in `data/` as plain TypeScript with no framework imports.

### 7.7 Tracking

Mirrors `/interview`: Meta `InitiateCheckout` on form submit with the course's
`amountCents`, `Purchase` on the success page with the amount Stripe actually
collected, and `metaFbp` / `metaFbc` / user agent captured in the browser and
replayed server-side by the webhook. Each course reports its own
`content_name` so campaigns can be read per subject.

### 7.8 Sitemap

`app/sitemap.ts` gains all four crash course pages from the start, whatever
their status, and no page sets `noindex`. **Revised 2026-12-02** from the
original "exclude waitlist pages": January is weeks away and ranking takes
longer than that to earn, so the pages need crawling now. A waitlist page with
real subject content and an email capture is a real page. Priority 0.8 on
waitlist, 0.9 on sale.

## 8. Decisions made for Emmanuel, flagged for review

These were not answered in the conversation. Each is my call, each is cheap to
reverse, and each is called out here so it can be checked rather than
discovered.

1. **No session recordings.** His refund answer was "same as the interview
   course", but that course's flexibility promise was "every session is
   recorded, and your spot is transferable". An in-person Adelaide class has no
   recordings unless he commits to filming. The page will say the spot is
   transferable and that notes from a missed session are sent, and will not
   mention recordings. Reversible in one copy string if he decides to film.
2. **The Stripe generalisation ships in this pass**, not a later one, even
   though all four courses launch on waitlist and so do not need it on day one.
   Doing it now is what makes "flip to on sale by editing a data file" true. If
   he would rather have the pages sooner, section 7.6 is cleanly separable.
3. **Biology ships with a single tutor.** Decided by Emmanuel on 2026-12-01:
   keep the Biology page, and expect only one tutor on it. Only Nemindu
   Athukorala and Lachie Wang are active with Biology in `data/tutors.json`,
   against six or more for each other subject. The page therefore must read
   well with exactly one `TutorCard`, not only with a grid of several: the
   tutor section needs a one-tutor layout that looks deliberate rather than
   half-empty.
4. **No price shown while on waitlist**, rather than an indicative range. A
   price that later moves is worse than no price.

## 9. What is left to the builder

- Component decomposition inside the shared page, and how much of
  `InterviewClient` is worth extracting versus copying once and sharing later.
- Exact Tailwind classes, spacing and responsive behaviour. Match the existing
  site, do not invent a new look.
- Whether the waitlist capture writes to `enquiries` with a type, or to its own
  table. Either is fine; reuse `enquiries` if it fits cleanly.
- Test coverage shape, following the existing `tests/` patterns.
- Placeholder wording, as long as it cannot be mistaken for a confirmed fact.

## 10. Found by the design review, 2026-12-01

A fresh engineer read this document and raised seven questions. How each was
settled, so the record is in one place.

1. **The post-payment path was missing from section 7.6.** The confirmation
   email template, the Discord alert and the Google Sheets row are all
   hardcoded interview copy, including "Format: Online on Google Meet". So
   decision 2 above was not true as written: flipping a course to `on_sale`
   would have charged a card and then emailed the buyer about an online
   interview course. **Fixed:** the plan gains a task making all three
   course-aware, with a generic in-person email template. The sheet's header
   needs one manual widening, which is in the going-on-sale checklist.
2. **`/terms` contradicts the stated refund policy.** Settled: I draft a new generic section, Emmanuel approves it before launch. Task 10.
3. **Payer versus student.** The interview form collected one name. A Stage 2
   crash course is bought by a parent for a student. **My call:** add
   `studentName` to `courseEnrollments` now, in the same migration, since the
   table holds real paid rows. Nothing else is chosen at purchase.
4. **Reachability.** The plan links all four from `/programs/classes`, and
   settled below: all four are in the sitemap and indexable from day one.
5. **Who checks the Chinese.** Emmanuel asked for both languages, so both get
   written. **Flagged:** I cannot verify that translated sales copy sells, and
   `zh.json` is already incomplete for `/interview` with English fallback. A
   native read before any course goes on sale would be worth it.
6. **What the waitlist promises.** **My call:** the plain version, "we'll email
   you when dates and pricing are confirmed". Anything stronger, like first
   access or early-bird pricing, is a commitment only Emmanuel can make.
7. **Does going on sale need a redeploy?** Yes: a commit and a build, because
   the registry is a TypeScript module. **Confirmed as intended.** Moving the
   registry into Convex data would make it a runtime switch but would destroy
   the compile-time union that protects anti-goal 1. Not worth the trade.

The reviewer also noted there is currently no test coverage at all over the
payment path. The plan's tests are the first.

## 11. Open questions for Emmanuel

**Blocking a course going on sale, not blocking the build:**

1. **The `/terms` wording.** The existing "Interview Crash Course" section says
   sessions "run online on the advertised dates" and that "all sales are
   final". Both are wrong for these courses, and anti-goal 3 is specifically
   about refund terms. A parent sent to terms describing a different product is
   worse than no link. Needs either a second, generically worded section
   covering dated in-person courses, or a rewrite. Separately worth his checking
   with someone qualified: a flat "all sales are final" is a known risk under
   Australian Consumer Law for a consumer service, since some rights cannot be
   excluded. That is a flag, not advice, and not something to draft here.

**Settled 2026-12-02:**

2. **Indexing waitlist pages: all four go in the sitemap from the start**, and
   none gets `noindex`. Reverses section 7.8 as originally written. Emmanuel's
   call, on my recommendation.
3. **The `/terms` section: I draft it, he approves before launch.** Task 10 of
   the plan. The existing "Interview Crash Course" section stays untouched,
   since it describes a course people have already bought under those terms.

**Still needed per course before it goes on sale:** price, session dates and
times, venue, assigned tutors, what is included, and the confirmation email
facts.
