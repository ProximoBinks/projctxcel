import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  emailCampaigns: defineTable({
    adminId: v.id("tutorAccounts"), requestId: v.string(), subject: v.string(),
    html: v.string(), text: v.string(), from: v.string(), senderName: v.string(),
    replyTo: v.string(), stream: v.string(),
    greeting: v.object({ greeting: v.string(), nameStyle: v.union(v.literal("first"), v.literal("full")), fallbackName: v.string() }),
    status: v.union(v.literal("sending"), v.literal("complete"), v.literal("cancelled")),
    total: v.number(), accepted: v.number(), failed: v.number(), uncertain: v.number(),
    isTest: v.boolean(), createdAt: v.number(),
  }).index("by_request", ["adminId", "requestId"]),
  emailDeliveries: defineTable({
    campaignId: v.id("emailCampaigns"), email: v.string(), name: v.string(),
    fields: v.record(v.string(), v.string()),
    status: v.union(v.literal("pending"), v.literal("sending"), v.literal("accepted"), v.literal("failed"), v.literal("uncertain")),
    messageId: v.optional(v.string()), error: v.optional(v.string()), updatedAt: v.number(),
  }).index("by_campaign_status", ["campaignId", "status"]),
  tutors: defineTable({
    name: v.string(),
    slug: v.string(),
    photoUrl: v.string(),
    headline: v.optional(v.string()),
    bioShort: v.string(),
    bioLong: v.optional(v.string()),
    subjects: v.array(v.string()),
    yearLevels: v.array(v.string()),
    stats: v.array(
      v.object({
        label: v.string(),
        value: v.string(),
      })
    ),
    active: v.boolean(),
    sortOrder: v.number(),
  })
    .index("by_slug", ["slug"])
    .index("by_active_and_sortOrder", ["active", "sortOrder"]),

  testimonials: defineTable({
    quote: v.string(),
    name: v.string(),
    context: v.optional(v.string()),
    active: v.boolean(),
    sortOrder: v.number(),
  }).index("by_active_and_sortOrder", ["active", "sortOrder"]),

  enquiries: defineTable({
    type: v.optional(v.string()),
    name: v.string(),
    email: v.string(),
    phone: v.optional(v.string()),
    yearLevel: v.string(),
    subjects: v.string(),
    message: v.string(),
    school: v.optional(v.string()),
    targetAtar: v.optional(v.string()),
    plannedCourse: v.optional(v.string()),
    referralSource: v.optional(v.string()),
    interests: v.optional(v.string()),
    experience: v.optional(v.string()),
    expertise: v.optional(v.string()),
    cvFileName: v.optional(v.string()),
    cvFileType: v.optional(v.string()),
    cvFileSize: v.optional(v.number()),
    consent: v.optional(v.boolean()),
    sourcePage: v.optional(v.string()),
    utm: v.optional(
      v.object({
        source: v.optional(v.string()),
        medium: v.optional(v.string()),
        campaign: v.optional(v.string()),
        term: v.optional(v.string()),
        content: v.optional(v.string()),
      })
    ),
    createdAt: v.number(),
    status: v.optional(v.string()),
  }).index("by_createdAt", ["createdAt"]).index("by_type_createdAt", ["type", "createdAt"]),

  // Paid one-off course signups (e.g. the Medicine & Dentistry Interview
  // Intensive). Separate from `enquiries` because these carry a payment
  // lifecycle rather than being a lead to follow up.
  courseEnrollments: defineTable({
    name: v.string(),
    email: v.string(),
    phone: v.string(),
    program: v.string(), // "medicine" | "dentistry" | "both"
    interviewDate: v.optional(v.string()),
    consent: v.boolean(),
    sourcePage: v.optional(v.string()),
    utm: v.optional(
      v.object({
        source: v.optional(v.string()),
        medium: v.optional(v.string()),
        campaign: v.optional(v.string()),
        term: v.optional(v.string()),
        content: v.optional(v.string()),
      })
    ),
    status: v.string(), // "pending_payment" | "paid" | "failed"
    amountCents: v.number(),
    stripeCheckoutSessionId: v.optional(v.string()),
    stripePaymentIntentId: v.optional(v.string()),
    // Meta attribution signals, captured in the browser at form submit and
    // replayed by the Stripe webhook's Conversions API call — that call is
    // server-to-server and can never see the visitor's cookies itself.
    metaFbp: v.optional(v.string()), // _fbp cookie (browser/session id)
    metaFbc: v.optional(v.string()), // _fbc, derived from the ad click's fbclid
    metaUserAgent: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_createdAt", ["createdAt"])
    .index("by_checkoutSession", ["stripeCheckoutSessionId"]),

  // Tutor accounts for dashboard login
  tutorAccounts: defineTable({
    email: v.string(),
    passwordHash: v.string(),
    name: v.string(),
    tutorSlug: v.optional(v.string()), // links to tutors.slug
    hourlyRate: v.number(), // base hourly rate in cents
    active: v.boolean(),
    roles: v.optional(v.array(v.string())), // e.g. ["tutor", "admin"]
  })
    .index("by_email", ["email"])
    .index("by_tutorSlug", ["tutorSlug"]),

  // Admin accounts
  adminAccounts: defineTable({
    email: v.string(),
    passwordHash: v.string(),
    name: v.string(),
  }).index("by_email", ["email"]),

  // Students managed by tutors
  // Legacy: assignedTutorId/assignedTutorIds allowed only for existing docs; run migrations.stripLegacyTutorFields then remove these two lines
  students: defineTable({
    name: v.string(),
    email: v.optional(v.string()),
    phone: v.optional(v.string()),
    parentName: v.optional(v.string()),
    parentEmail: v.optional(v.string()),
    parentPhone: v.optional(v.string()),
    yearLevel: v.string(),
    subjects: v.array(v.string()),
    assignedTutorId: v.optional(v.id("tutorAccounts")),
    assignedTutorIds: v.optional(v.array(v.id("tutorAccounts"))),
    notes: v.optional(v.string()),
    active: v.boolean(),
    createdAt: v.number(),
  })
    .index("by_active", ["active"]),

  // Session logs
  sessions: defineTable({
    tutorId: v.id("tutorAccounts"),
    studentId: v.id("students"),
    date: v.string(), // ISO date string YYYY-MM-DD
    durationMinutes: v.number(),
    subject: v.string(),
    notes: v.optional(v.string()),
    ratePerHour: v.number(), // rate in cents at time of session
    createdAt: v.number(),
  })
    .index("by_tutor", ["tutorId"])
    .index("by_student", ["studentId"])
    .index("by_tutor_and_date", ["tutorId", "date"])
    .index("by_date", ["date"]),

  // Subject rate overrides (tutor-subject specific rates)
  subjectRates: defineTable({
    tutorId: v.id("tutorAccounts"),
    subject: v.string(),
    ratePerHour: v.number(), // in cents
  })
    .index("by_tutor", ["tutorId"])
    .index("by_tutor_and_subject", ["tutorId", "subject"]),

  // Scheduled classes
  classes: defineTable({
    name: v.string(),
    subject: v.string(),
    yearLevel: v.string(),
    dayOfWeek: v.string(),
    startTime: v.string(), // "HH:MM"
    endTime: v.string(), // "HH:MM"
    location: v.optional(v.string()),
    hourlyRateCents: v.optional(v.number()),
    active: v.boolean(),
    createdAt: v.number(),
  })
    .index("by_day", ["dayOfWeek"])
    .index("by_active", ["active"]),

  // Tutor assignments to classes
  classAssignments: defineTable({
    classId: v.id("classes"),
    tutorId: v.id("tutorAccounts"),
    assignedAt: v.number(),
    active: v.boolean(),
  })
    .index("by_class", ["classId"])
    .index("by_tutor", ["tutorId"]),

  // Students assigned to classes
  classStudents: defineTable({
    classId: v.id("classes"),
    studentId: v.id("students"),
    assignedAt: v.number(),
    active: v.boolean(),
    // Per-student billing cadence for this class. Absent/1 = weekly (default),
    // 2 = fortnightly, etc. billingAnchorDate (YYYY-MM-DD) marks a week the
    // cycle charges; charging happens on weeks where
    // floor(weeksSince(anchor)) % interval === 0.
    billingIntervalWeeks: v.optional(v.number()),
    billingAnchorDate: v.optional(v.string()),
  })
    .index("by_class", ["classId"])
    .index("by_student", ["studentId"])
    .index("by_student_and_class", ["studentId", "classId"]),

  subjects: defineTable({
    name: v.string(),
    tags: v.optional(v.array(v.string())), // new format; absent on old docs until syncSubjects runs
    // legacy fields — present on old docs, removed after migration
    label: v.optional(v.string()),
    stage: v.optional(v.string()),
    active: v.boolean(),
    sortOrder: v.number(),
  })
    .index("by_active", ["active"])
    .index("by_name", ["name"]),

  billingProfiles: defineTable({
    studentId: v.id("students"),
    paymentType: v.string(), // "card" | "cash"
    stripeCustomerId: v.optional(v.string()),
    stripePaymentMethodId: v.optional(v.string()),
    cardLast4: v.optional(v.string()),
    cardBrand: v.optional(v.string()),
    status: v.string(), // "active" | "paused"
    pausedAt: v.optional(v.number()),
    pausedBy: v.optional(v.string()), // "student" | "admin"
    pauseReason: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_studentId", ["studentId"])
    .index("by_status", ["status"]),

  billingRevenueSummary: defineTable({ key: v.string(), totalCents: v.number(), chargeCount: v.number(), legacyChargeCount: v.number(), ready: v.boolean(), cursor: v.union(v.string(), v.null()) }).index("by_key", ["key"]),
  billingRevenueDaily: defineTable({ date: v.string(), totalCents: v.number(), chargeCount: v.number() }).index("by_date", ["date"]),
  billingRevenueContributions: defineTable({ chargeId: v.id("billingCharges") }).index("by_charge", ["chargeId"]),

  billingReviewDays: defineTable({
    date: v.string(), status: v.union(v.literal("preparing"), v.literal("ready")),
    cursor: v.union(v.string(), v.null()),
    lessonCount: v.number(), pendingCount: v.number(), approvedCount: v.number(), heldCount: v.number(), submittedCount: v.number(),
    totalCents: v.number(), approvedCents: v.number(),
    createdAt: v.number(), updatedAt: v.number(),
    autoFinishedAt: v.optional(v.number()),
    // Set once the review has been (re)prepared at or after 6pm, so a review
    // built earlier in the day is refreshed exactly once before the summary.
    eveningRefreshAt: v.optional(v.number()),
    discord: v.optional(v.object({
      status: v.union(v.literal("queued"), v.literal("sending"), v.literal("sent"), v.literal("failed"), v.literal("uncertain")),
      attempts: v.number(), updatedAt: v.number(), retryAt: v.optional(v.number()),
      sentAt: v.optional(v.number()), messageId: v.optional(v.string()), error: v.optional(v.string()),
    })),
  }).index("by_date", ["date"]),

  billingReviews: defineTable({
    dayId: v.id("billingReviewDays"), date: v.string(),
    billingProfileId: v.id("billingProfiles"), studentId: v.id("students"), classId: v.id("classes"),
    studentName: v.string(), className: v.string(), subject: v.string(), tutorName: v.string(),
    startTime: v.string(), endTime: v.string(), scheduledCents: v.number(), amountCents: v.number(),
    fingerprint: v.string(), version: v.number(),
    status: v.union(v.literal("pending"), v.literal("approved"), v.literal("held"), v.literal("submitted")),
    adjustmentNote: v.optional(v.string()), note: v.optional(v.string()),
    approvedBy: v.optional(v.id("tutorAccounts")), approvedAt: v.optional(v.number()), approvedPaymentType: v.optional(v.string()),
    autoChargeEligible: v.boolean(), operationId: v.optional(v.id("billingOperations")),
    createdAt: v.number(), updatedAt: v.number(),
  }).index("by_day", ["dayId"])
    .index("by_day_status_auto", ["dayId", "status", "autoChargeEligible"])
    .index("by_profile_date", ["billingProfileId", "date"])
    .index("by_profile_date_class", ["billingProfileId", "date", "classId"]),

  billingOperations: defineTable({
    key: v.string(),
    source: v.union(v.literal("manual"), v.literal("daily"), v.literal("retry")),
    status: v.union(v.literal("pending"), v.literal("uncertain"), v.literal("succeeded"), v.literal("failed")),
    studentId: v.id("students"), billingProfileId: v.id("billingProfiles"),
    amountCents: v.number(), creditCents: v.number(), chargeCents: v.number(),
    paymentType: v.string(), stripeCustomerId: v.optional(v.string()), stripePaymentMethodId: v.optional(v.string()),
    receiptEmail: v.optional(v.string()), description: v.string(), chargeDate: v.string(),
    reviewIds: v.optional(v.array(v.id("billingReviews"))),
    createdBy: v.optional(v.id("tutorAccounts")), retryOf: v.optional(v.id("billingCharges")),
    stripePaymentIntentId: v.optional(v.string()), chargeId: v.optional(v.id("billingCharges")),
    error: v.optional(v.string()), attempts: v.number(), leaseUntil: v.number(),
    firstAttemptAt: v.optional(v.number()), createdAt: v.number(), updatedAt: v.number(),
  }).index("by_key", ["key"]).index("by_status", ["status"]).index("by_student_status", ["studentId", "status"]),

  billingCharges: defineTable({
    studentId: v.id("students"),
    billingProfileId: v.id("billingProfiles"),
    operationId: v.optional(v.id("billingOperations")),
    retryOperationId: v.optional(v.id("billingOperations")),
    paidCents: v.optional(v.number()),
    creditAppliedCents: v.optional(v.number()),
    amountCents: v.number(),
    stripePaymentIntentId: v.optional(v.string()),
    status: v.string(), // "succeeded" | "failed" | "cash" | "credit_applied"
    weekStartDate: v.string(), // YYYY-MM-DD charge date (daily billing)
    failureReason: v.optional(v.string()),
    description: v.optional(v.string()),
    hidden: v.optional(v.boolean()),
    createdAt: v.number(),
  })
    .index("by_student", ["studentId"])
    .index("by_weekStartDate", ["weekStartDate"])
    .index("by_billingProfile_and_week", ["billingProfileId", "weekStartDate"])
    .index("by_operation", ["operationId"]),

  // Per-class pause requests (student requests, admin approves)
  pauseRequests: defineTable({
    studentId: v.id("students"),
    classId: v.id("classes"),
    reason: v.string(),
    startDate: v.string(),
    endDate: v.optional(v.string()),
    status: v.string(), // "pending" | "approved" | "rejected" | "expired"
    requestedAt: v.number(),
    reviewedBy: v.optional(v.id("tutorAccounts")),
    reviewedAt: v.optional(v.number()),
    reviewNote: v.optional(v.string()),
  })
    .index("by_student", ["studentId"])
    .index("by_status", ["status"])
    .index("by_class_and_status", ["classId", "status"]),

  // Credit ledger (positive = credit added, negative = credit applied)
  billingCredits: defineTable({
    studentId: v.id("students"),
    amountCents: v.number(),
    reason: v.string(), // "admin_manual" | "class_cancelled" | "pause_refund" | "applied_to_charge"
    description: v.string(),
    billingChargeId: v.optional(v.id("billingCharges")),
    createdBy: v.optional(v.id("tutorAccounts")),
    createdAt: v.number(),
  })
    .index("by_student", ["studentId"]),

  // Student accounts for student dashboard login
  studentAccounts: defineTable({
    studentId: v.id("students"), // links to the students table
    email: v.string(),
    passwordHash: v.string(),
    active: v.boolean(),
    emailVerified: v.optional(v.boolean()),
    createdAt: v.number(),
  })
    .index("by_email", ["email"])
    .index("by_studentId", ["studentId"]),

  // Password reset tokens for student accounts
  passwordResetTokens: defineTable({
    email: v.string(),
    tokenHash: v.string(),
    expiresAt: v.number(),
    used: v.boolean(),
  }).index("by_tokenHash", ["tokenHash"]),

  // Email verification tokens for student accounts
  emailVerificationTokens: defineTable({
    email: v.string(),
    tokenHash: v.string(),
    expiresAt: v.number(),
    used: v.boolean(),
  }).index("by_tokenHash", ["tokenHash"]),

  // Invite codes for student signup
  studentInviteCodes: defineTable({
    code: v.string(), // unique invite code
    studentId: v.id("students"), // the student this code is for
    createdBy: v.id("tutorAccounts"), // admin who created it
    used: v.boolean(),
    usedAt: v.optional(v.number()),
    createdAt: v.number(),
    expiresAt: v.optional(v.number()), // optional expiration
  })
    .index("by_code", ["code"])
    .index("by_studentId", ["studentId"]),

  // Fixed-window rate-limit counters (keyed by route + client IP).
  rateLimits: defineTable({
    key: v.string(),
    count: v.number(),
    windowStart: v.number(),
  }).index("by_key", ["key"]),

  // Student resources/homework (links only)
  studentResources: defineTable({
    studentId: v.id("students"),
    title: v.string(),
    description: v.optional(v.string()),
    url: v.optional(v.string()), // link to resource (Google Drive, etc.)
    subject: v.optional(v.string()),
    createdBy: v.id("tutorAccounts"), // tutor or admin who created it
    createdAt: v.number(),
  })
    .index("by_student", ["studentId"])
    .index("by_student_and_subject", ["studentId", "subject"]),
});
