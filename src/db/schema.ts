import {
  boolean,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

// ---- Enums ----
export const roleEnum = pgEnum("role", ["headmaster", "office", "teacher", "student", "parent"]);
export const studentStatusEnum = pgEnum("student_status", ["active", "transferred", "graduated"]);
export const termStatusEnum = pgEnum("term_status", ["open", "closed"]);
export const examStatusEnum = pgEnum("exam_status", ["draft", "submitted", "unlocked"]);
export const releaseStatusEnum = pgEnum("release_status", ["draft", "published"]);
export const smsStatusEnum = pgEnum("sms_status", ["queued", "sent", "delivered", "failed"]);
export const paymentStatusEnum = pgEnum("payment_status", ["pending", "confirmed", "unmatched", "flagged"]);
export const announcementAudienceEnum = pgEnum("announcement_audience", ["everyone", "parents", "students", "teachers"]);

// ---- People and accounts ----
export const profiles = pgTable("profiles", {
  id: uuid("id").defaultRandom().primaryKey(),
  role: roleEnum("role").notNull(),
  fullName: text("full_name").notNull(),
  username: varchar("username", { length: 64 }).notNull().unique(),
  phone: varchar("phone", { length: 32 }),
  passwordHash: text("password_hash").notNull(),
  language: varchar("language", { length: 4 }).notNull().default("en"),
  theme: varchar("theme", { length: 8 }).notNull().default("light"),
  status: varchar("status", { length: 16 }).notNull().default("active"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const students = pgTable("students", {
  id: uuid("id").defaultRandom().primaryKey(),
  admissionNumber: varchar("admission_number", { length: 32 }).notNull().unique(),
  firstName: text("first_name").notNull(),
  middleName: text("middle_name"),
  lastName: text("last_name").notNull(),
  sex: varchar("sex", { length: 8 }),
  dateOfBirth: timestamp("date_of_birth", { withTimezone: true }),
  classId: uuid("class_id"),
  status: studentStatusEnum("status").notNull().default("active"),
  profileId: uuid("profile_id"),
  registeredAt: timestamp("registered_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const guardians = pgTable("guardians", {
  id: uuid("id").defaultRandom().primaryKey(),
  fullName: text("full_name").notNull(),
  phone: varchar("phone", { length: 32 }).notNull().unique(),
  profileId: uuid("profile_id"),
  smsOptIn: boolean("sms_opt_in").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const studentGuardians = pgTable("student_guardians", {
  id: uuid("id").defaultRandom().primaryKey(),
  studentId: uuid("student_id").notNull(),
  guardianId: uuid("guardian_id").notNull(),
  relationship: varchar("relationship", { length: 32 }),
  isPrimary: boolean("is_primary").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const teachers = pgTable("teachers", {
  id: uuid("id").defaultRandom().primaryKey(),
  profileId: uuid("profile_id").notNull(),
  staffNumber: varchar("staff_number", { length: 32 }),
  fullName: text("full_name").notNull(),
  phone: varchar("phone", { length: 32 }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// ---- School structure ----
export const academicYears = pgTable("academic_years", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name", { length: 16 }).notNull(),
  isCurrent: boolean("is_current").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const terms = pgTable("terms", {
  id: uuid("id").defaultRandom().primaryKey(),
  academicYearId: uuid("academic_year_id").notNull(),
  number: integer("number").notNull(),
  startDate: timestamp("start_date", { withTimezone: true }),
  endDate: timestamp("end_date", { withTimezone: true }),
  status: termStatusEnum("status").notNull().default("open"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const classes = pgTable("classes", {
  id: uuid("id").defaultRandom().primaryKey(),
  academicYearId: uuid("academic_year_id").notNull(),
  form: integer("form").notNull(),
  stream: varchar("stream", { length: 16 }),
  classTeacherId: uuid("class_teacher_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const subjects = pgTable("subjects", {
  id: uuid("id").defaultRandom().primaryKey(),
  code: varchar("code", { length: 16 }).notNull().unique(),
  nameEn: text("name_en").notNull(),
  nameSw: text("name_sw").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const classSubjects = pgTable("class_subjects", {
  id: uuid("id").defaultRandom().primaryKey(),
  classId: uuid("class_id").notNull(),
  subjectId: uuid("subject_id").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const teachingAssignments = pgTable("teaching_assignments", {
  id: uuid("id").defaultRandom().primaryKey(),
  teacherId: uuid("teacher_id").notNull(),
  classId: uuid("class_id").notNull(),
  subjectId: uuid("subject_id").notNull(),
  academicYearId: uuid("academic_year_id").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// ---- Assessment ----
export const examTypes = pgTable("exam_types", {
  id: uuid("id").defaultRandom().primaryKey(),
  code: varchar("code", { length: 32 }).notNull().unique(),
  nameEn: text("name_en").notNull(),
  nameSw: text("name_sw").notNull(),
  weightPercent: integer("weight_percent").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const exams = pgTable("exams", {
  id: uuid("id").defaultRandom().primaryKey(),
  termId: uuid("term_id").notNull(),
  classId: uuid("class_id").notNull(),
  subjectId: uuid("subject_id").notNull(),
  examTypeId: uuid("exam_type_id").notNull(),
  sequenceNumber: integer("sequence_number").notNull().default(1),
  examDate: timestamp("exam_date", { withTimezone: true }),
  maxMarks: integer("max_marks").notNull().default(100),
  status: examStatusEnum("status").notNull().default("draft"),
  submittedBy: uuid("submitted_by"),
  submittedAt: timestamp("submitted_at", { withTimezone: true }),
  unlockedBy: uuid("unlocked_by"),
  unlockedAt: timestamp("unlocked_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const marks = pgTable("marks", {
  id: uuid("id").defaultRandom().primaryKey(),
  examId: uuid("exam_id").notNull(),
  studentId: uuid("student_id").notNull(),
  score: integer("score"),
  isAbsent: boolean("is_absent").notNull().default(false),
  enteredBy: uuid("entered_by"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const markAudit = pgTable("mark_audit", {
  id: uuid("id").defaultRandom().primaryKey(),
  markId: uuid("mark_id"),
  examId: uuid("exam_id").notNull(),
  studentId: uuid("student_id").notNull(),
  action: varchar("action", { length: 32 }).notNull(),
  oldScore: integer("old_score"),
  newScore: integer("new_score"),
  changedBy: uuid("changed_by").notNull(),
  changedAt: timestamp("changed_at", { withTimezone: true }).notNull().defaultNow(),
  reason: text("reason"),
});

export const gradeBands = pgTable("grade_bands", {
  id: uuid("id").defaultRandom().primaryKey(),
  minMark: integer("min_mark").notNull(),
  maxMark: integer("max_mark").notNull(),
  grade: varchar("grade", { length: 4 }).notNull(),
  points: integer("points").notNull(),
  remarkEn: text("remark_en").notNull(),
  remarkSw: text("remark_sw").notNull(),
});

export const divisionBands = pgTable("division_bands", {
  id: uuid("id").defaultRandom().primaryKey(),
  minPoints: integer("min_points").notNull(),
  maxPoints: integer("max_points").notNull(),
  division: varchar("division", { length: 16 }).notNull(),
});

// ---- Results ----
export const subjectResults = pgTable("subject_results", {
  id: uuid("id").defaultRandom().primaryKey(),
  studentId: uuid("student_id").notNull(),
  subjectId: uuid("subject_id").notNull(),
  termId: uuid("term_id").notNull(),
  classId: uuid("class_id").notNull(),
  weightedScore: integer("weighted_score"),
  grade: varchar("grade", { length: 4 }),
  points: integer("points"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const termResults = pgTable("term_results", {
  id: uuid("id").defaultRandom().primaryKey(),
  studentId: uuid("student_id").notNull(),
  termId: uuid("term_id").notNull(),
  classId: uuid("class_id").notNull(),
  total: integer("total"),
  average: integer("average"),
  subjectsCounted: integer("subjects_counted"),
  classPosition: integer("class_position"),
  formPosition: integer("form_position"),
  division: varchar("division", { length: 16 }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const yearResults = pgTable("year_results", {
  id: uuid("id").defaultRandom().primaryKey(),
  studentId: uuid("student_id").notNull(),
  academicYearId: uuid("academic_year_id").notNull(),
  average: integer("average"),
  position: integer("position"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const resultReleases = pgTable("result_releases", {
  id: uuid("id").defaultRandom().primaryKey(),
  termId: uuid("term_id").notNull(),
  classId: uuid("class_id").notNull(),
  status: releaseStatusEnum("status").notNull().default("draft"),
  publishedBy: uuid("published_by"),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// ---- Communication ----
export const announcements = pgTable("announcements", {
  id: uuid("id").defaultRandom().primaryKey(),
  titleEn: text("title_en").notNull(),
  titleSw: text("title_sw").notNull(),
  bodyEn: text("body_en").notNull(),
  bodySw: text("body_sw").notNull(),
  audience: announcementAudienceEnum("audience").notNull().default("everyone"),
  form: integer("form"),
  isPublic: boolean("is_public").notNull().default(false),
  publishFrom: timestamp("publish_from", { withTimezone: true }),
  publishUntil: timestamp("publish_until", { withTimezone: true }),
  createdBy: uuid("created_by"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const smsMessages = pgTable("sms_messages", {
  id: uuid("id").defaultRandom().primaryKey(),
  guardianId: uuid("guardian_id"),
  studentId: uuid("student_id"),
  phone: varchar("phone", { length: 32 }).notNull(),
  body: text("body").notNull(),
  segments: integer("segments").notNull().default(1),
  status: smsStatusEnum("status").notNull().default("queued"),
  sentAt: timestamp("sent_at", { withTimezone: true }),
  error: text("error"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const payments = pgTable("payments", {
  id: uuid("id").defaultRandom().primaryKey(),
  studentId: uuid("student_id"),
  guardianId: uuid("guardian_id"),
  termId: uuid("term_id"),
  amount: integer("amount").notNull(),
  payerPhone: varchar("payer_phone", { length: 32 }).notNull(),
  providerReference: varchar("provider_reference", { length: 128 }).notNull().unique(),
  status: paymentStatusEnum("status").notNull().default("pending"),
  matchedBy: varchar("matched_by", { length: 16 }),
  receivedAt: timestamp("received_at", { withTimezone: true }).notNull().defaultNow(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const resultAccess = pgTable("result_access", {
  id: uuid("id").defaultRandom().primaryKey(),
  studentId: uuid("student_id").notNull(),
  termId: uuid("term_id").notNull(),
  paymentId: uuid("payment_id"),
  unlockedAt: timestamp("unlocked_at", { withTimezone: true }).notNull().defaultNow(),
  resultsSmsStatus: smsStatusEnum("results_sms_status").notNull().default("queued"),
});

// ---- System ----
export const settings = pgTable("settings", {
  id: uuid("id").defaultRandom().primaryKey(),
  schoolName: text("school_name").notNull().default("Charambe Secondary School"),
  senderName: varchar("sender_name", { length: 32 }).notNull().default("CHARAMBE"),
  officialPaymentNumber: varchar("official_payment_number", { length: 32 }),
  pricePerResult: integer("price_per_result").notNull().default(200),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const auditLog = pgTable("audit_log", {
  id: uuid("id").defaultRandom().primaryKey(),
  actorId: uuid("actor_id"),
  action: varchar("action", { length: 64 }).notNull(),
  entity: varchar("entity", { length: 64 }),
  entityId: uuid("entity_id"),
  details: text("details"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});