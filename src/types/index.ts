// User types
export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  roles: UserRole[];
  schoolId: string;
  phoneNumber?: string;
  address?: string;
  profilePhoto?: string;
  /** The password is still the admission number. */
  passwordIsNumber?: boolean;
  isActive: boolean;
  createdAt: string;
}

export type UserRole = 'SUPER_ADMIN' | 'SCHOOL_ADMIN' | 'ADMIN' | 'PRINCIPAL' | 'TEACHER' | 'ACCOUNTANT' | 'RECEPTIONIST' | 'HR' | 'STUDENT' | 'PARENT'
  /** Besides PARENT: the login of a student that parent and student use together. */
  | 'FAMILY';

export interface LoginRequest {
  /** Or the admission number of a student. */
  email: string;
  /** The school whose login page is shown, by its id or login code. Empty on the main page. */
  schoolId?: string;
  password: string;
}

export interface AuthResponse {
  accessToken: string;
  tokenType: string;
  passwordChangeRequired?: boolean;
}

// School types
export interface Address {
  street?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  country?: string;
}

export interface SchoolContactInfo {
  phone?: string;
  email?: string;
  website?: string;
  fax?: string;
}

export interface SchoolBranding {
  primaryColor?: string;
  secondaryColor?: string;
  theme?: string;
}

export interface GradeBand {
  grade: string;
  minPercentage: number;
}

export interface FeeItem {
  itemName: string;
  itemAmount: number;
  description?: string;
}

export type AttendanceMarkedBy = 'FIRST_PERIOD_TEACHER' | 'CLASS_TEACHER' | 'ANY_CLASS_TEACHER';

/** The rules every school sets for itself. The backend fills in a default for whatever is not set. */
export interface SchoolRules {
  currency: string;
  timezone: string;
  academicYear: string;
  academicYearStartMonth: number;
  gradeScale: GradeBand[];
  passPercentage: number;
  minAttendancePercentage: number;
  lateCountsAsPresent: boolean;
  halfDayValue: number;
  attendanceMarkedBy: AttendanceMarkedBy;
  weekendDays: string[];
  holidays: string[]; // ISO dates
  workingStartTime?: string; // HH:mm
  workingEndTime?: string;
  defaultBreakStartTime?: string;
  defaultBreakEndTime?: string;
  maxDailyMinutes: number;
  lateSubmissionGraceDays: number;
  privilegeLeavePerYear: number;
  sickLeavePerYear: number;
  admissionFeeItems: FeeItem[];
  feeTerms: string[];
  /** Missing from an older server. */
  lateFine?: LateFine;
  paymentMethods: string[];
  studentIdFormat: string;
  employeeIdFormat: string;
  receiptNumberFormat: string;
  paymentInstructions?: string;
  gstin?: string;
  gstRate?: number; // 0.18 is 18%
  principalName?: string;
  principalSignatureUrl?: string;
  idCardNote?: string;
  /** One per line, on the back of the card. */
  idCardInstructions?: string;
  /** Whose usual subjects the school starts with. Empty counts as CBSE. */
  board?: Board;
  affiliation?: string;
  motto?: string;
  receiptNote?: string;
  hallTicketInstructions?: string;
  gatePassNumberFormat: string;
  certificateNumberFormat: string;
  certificateTemplates: CertificateTemplate[];
  parentMessagesEnabled: boolean;
  /** Optional parts the school does without, see utils/features. */
  disabledFeatures: string[];
  /** In order, without section: LKG, UKG, 1, 2. */
  classNames: string[];
  /** What a teacher can be called, in the order of the list. */
  designations: string[];
  lessonMinutes: number;
  /** What a day without pay costs: a part of the working days of the month, or of all its days. */
  salaryDays: 'WORKING_DAYS' | 'CALENDAR_DAYS';
  /** Missing from an older server. */
  providentFund?: ProvidentFund;
  hostelEnabled: boolean;
  transportEnabled: boolean;
  /** The shortest distance first. */
  transportCharges: { upToKm: number; yearlyFee: number }[];
  feePlans: FeePlan[];
  /** The IDs and documents of a student that are asked for at admission. */
  admissionPapers: AdmissionPaper[];
  /** Whether students have a login of their own; SHARED is the login of a parent for both. */
  studentLogins: StudentLoginRule;
  /** Of classNames, for CLASSES. */
  studentLoginClasses: string[];
}

export type StudentLoginRule = 'SHARED' | 'ALL' | 'CLASSES';

export type Asked = 'NO' | 'OPTIONAL' | 'REQUIRED';
export interface AdmissionPaper {
  name: string;
  number: Asked;
  /** A scan or a file */
  copy: Asked;
}
/** The number of an ID that has no field of its own. */
export interface IdNumber {
  name: string;
  number: string;
}

/** What is added when a fee, or a part or month of it, is paid late. */
export interface ProvidentFund {
  enabled: boolean;
  employeePercent: number;
  employerPercent: number;
  /** Wages count up to here each month; 0 for no limit. */
  wageCeiling: number;
  /** The first month, like "2026-12". */
  startsOn?: string;
}

export interface LateFine {
  enabled: boolean;
  amount?: number | null;
  per: 'DAY' | 'MONTH' | 'ONCE';
  graceDays?: number | null;
  /** The most for one part. */
  maximum?: number | null;
  /** What was due before this day never gets a fine. */
  startsOn?: string | null;
}

/** In how many parts a kind of fee is paid, and the discount in % for paying it at once. OTHER is for all kinds without a plan. */
export interface FeePlan {
  feeType: string;
  instalments: number;
  fullPaymentDiscount: number;
  /** Charged by the month, one part for each month; the number of parts is not used then. */
  monthly?: boolean;
}

/** What a student uses besides the lessons: a bed in a hostel, or transport. */
export interface Facilities {
  hostelId?: string;
  room?: string;
  transportKm?: number;
  pickupPoint?: string;
}

export interface HostelRoom {
  number: string;
  beds: number;
  /** Without it, the fee of the hostel. */
  yearlyFee?: number;
  taken?: number;
}

export interface Hostel {
  id: string;
  name: string;
  forWhom: 'BOYS' | 'GIRLS' | 'EVERYONE';
  yearlyFee?: number;
  wardenName?: string;
  wardenPhone?: string;
  rules?: string;
  rooms: HostelRoom[];
}

/** How far a new school goes; decides the classes it starts with. */
export type SchoolLevel = 'PRIMARY' | 'PRIMARY_WITH_KG' | 'MIDDLE' | 'HIGH' | 'SENIOR_SECONDARY';

/** A class the school has or could have, with the sections that exist this year. */
export interface ClassChoice {
  className: string;
  sections: string[];
}

/** A class whose name is not in the standard form. */
export interface UntidyClass {
  id: string;
  academicYear?: string;
  students: number;
  oldClass: string;
  oldSection?: string;
  newClass?: string;
  newSection?: string;
  newName?: string;
  /** Why it cannot be renamed by itself. */
  problem?: string;
}

/** A certificate parents can ask for; the text holds {name}, {class} and the like. */
export interface CertificateTemplate {
  name: string;
  text: string;
  /** Given when a student leaves the school. */
  leaving: boolean;
  /** The family collects it at the office and cannot print it. */
  officeOnly?: boolean;
}

/** What is saved in Settings: like the rules, but anything may be missing. */
export interface SchoolConfiguration
  extends Partial<Omit<SchoolRules, 'privilegeLeavePerYear' | 'sickLeavePerYear'>> {
  teacherLeavePolicy?: { privilegePerYear?: number; sickPerYear?: number };
}

/** The part of a school that everyone in it may see. */
export interface PublicSchool {
  id: string;
  /** The school in the address of its login page. */
  loginCode?: string;
  name: string;
  logo?: string;
  branding?: SchoolBranding;
  address?: Address;
  contactInfo?: SchoolContactInfo;
  configuration?: SchoolRules;
}

export interface School {
  id: string;
  loginCode?: string;
  name: string;
  logo?: string;
  contactInfo?: SchoolContactInfo;
  address?: Address;
  configuration?: SchoolConfiguration;
  cmsPages?: Record<string, any>;
  branding?: SchoolBranding;
  createdAt?: string;
}

// Student types
export interface Student {
  /** The login of the student. */
  userId?: string;
  fatherUserId?: string;
  motherUserId?: string;
  guardianUserId?: string;
  /** The student can sign in. */
  ownLogin?: boolean;
  /** The login of a parent does the work of the student too. */
  sharedLogin?: boolean;
  /** Student and parent have separate logins in the class of this student. */
  separateLogins?: boolean;
  id: string;
  admissionNumber: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  dateOfBirth?: string;
  gender?: 'MALE' | 'FEMALE' | 'OTHER';
  bloodGroup?: string;
  religion?: string;
  nationality?: string;
  schoolId: string;
  classId: string;
  className?: string; // User-friendly class name for display
  section?: string;
  rollNumber?: string;
  parentId?: string;
  address?: StudentAddress;
  parentInfo?: ParentInfo;
  academicInfo?: AcademicInfo;
  subjects?: string[];
  profilePicture?: string;
  isActive: boolean;
  admissionDate?: string;
  createdAt: string;
  updatedAt: string;
  performanceRecords?: PerformanceRecord[];
  aadhaarNumber?: string;
  apaarId?: string;
  birthCertificateNumber?: string;
  idNumbers?: IdNumber[];
  // Attachment IDs stored on server; downloadable via dedicated endpoints
  aadhaarAttachmentId?: string;
  apaarAttachmentId?: string;
  birthCertificateAttachmentId?: string;
  facilities?: Facilities;
  customFields?: Record<string, any>;
}

export interface StudentAddress {
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  state?: string;
  zipCode?: string;
}

export interface ParentInfo {
  fatherName?: string;
  fatherPhone?: string;
  fatherEmail?: string;
  fatherOccupation?: string;
  motherName?: string;
  motherPhone?: string;
  motherEmail?: string;
  motherOccupation?: string;
  guardianName?: string;
  guardianPhone?: string;
  guardianEmail?: string;
  guardianRelation?: string;
}

export interface AcademicInfo {
  previousSchool?: string;
  previousClass?: string;
  previousPercentage?: number;
  academicYear?: string;
  stream?: string;
  achievements?: string[];
}

export interface PerformanceRecord {
  examName: string;
  academicYear: string;
  term: string;
  subjectScores: { [subject: string]: number };
  totalMarks: number;
  percentage: number;
  grade: string;
  remarks?: string;
  examDate: string;
}

export interface StudentCreateRequest {
  admissionNumber: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  dateOfBirth?: string;
  gender: string;
  bloodGroup?: string;
  religion?: string;
  nationality?: string;
  schoolId: string;
  classId: string;
  section?: string;
  rollNumber?: string;
  parentId?: string;
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  fatherName?: string;
  fatherPhone?: string;
  fatherEmail?: string;
  fatherOccupation?: string;
  motherName?: string;
  motherPhone?: string;
  motherEmail?: string;
  motherOccupation?: string;
  guardianName?: string;
  guardianPhone?: string;
  guardianEmail?: string;
  guardianRelation?: string;
  previousSchool?: string;
  previousClass?: string;
  previousPercentage?: number;
  academicYear?: string;
  stream?: string;
  admissionDate?: string;
  isActive?: boolean;
  aadhaarNumber?: string;
  apaarId?: string;
  birthCertificateNumber?: string;
  idNumbers?: IdNumber[];
  customFields?: Record<string, any>;
}

export interface StudentUpdateRequest {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  dateOfBirth?: string;
  gender?: string;
  bloodGroup?: string;
  religion?: string;
  nationality?: string;
  classId?: string;
  section?: string;
  rollNumber?: string;
  parentId?: string;
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  fatherName?: string;
  fatherPhone?: string;
  fatherEmail?: string;
  fatherOccupation?: string;
  motherName?: string;
  motherPhone?: string;
  motherEmail?: string;
  motherOccupation?: string;
  guardianName?: string;
  guardianPhone?: string;
  guardianEmail?: string;
  guardianRelation?: string;
  previousSchool?: string;
  previousClass?: string;
  previousPercentage?: number;
  academicYear?: string;
  stream?: string;
  isActive?: boolean;
  profilePicture?: string;
  aadhaarNumber?: string;
  apaarId?: string;
  birthCertificateNumber?: string;
  idNumbers?: IdNumber[];
  admissionNumber?: string;
  admissionDate?: string;
  customFields?: Record<string, any>;
}

// Teacher types
export interface Teacher {
  /** The login of the teacher. */
  userId?: string;
  id: string;
  employeeId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  dateOfBirth?: string;
  gender?: 'MALE' | 'FEMALE' | 'OTHER';
  bloodGroup?: string;
  nationality?: string;
  maritalStatus?: string;
  schoolId: string;
  address?: Address;
  qualificationInfo?: QualificationInfo;
  employmentInfo?: EmploymentInfo;
  subjectIds?: string[];
  classIds?: string[];
  profilePicture?: string;
  isActive: boolean;
  isPrincipal?: boolean;
  joiningDate?: string;
  createdAt: string;
  updatedAt: string;
  customFields?: Record<string, any>;
}

export interface QualificationInfo {
  highestDegree?: string;
  university?: string;
  yearOfPassing?: number;
  certifications?: string[];
  specializations?: string[];
  percentage?: number;
}

export interface EmploymentInfo {
  designation?: string;
  department?: string;
  salary?: number;
  employmentType?: string;
  totalExperience?: number;
  previousSchool?: string;
  achievements?: string[];
  bankAccountNumber?: string;
  bankName?: string;
  ifscCode?: string;
  panNumber?: string;
  accountHolder?: string;
  upiId?: string;
  payMethod?: string;
  /** Pays into the provident fund. */
  pfMember?: boolean;
  uan?: string;
  /** Basic pay and dearness allowance; empty when the whole salary counts. */
  pfWages?: number;
  /** The file of the QR code; the server keeps it. */
  upiQr?: string;
}

// Class types
export interface SchoolClass {
  id: string;
  className: string;
  /** Class with section. */
  fullClassName?: string;
  name?: string;
  grade?: string;
  section: string;
  room?: string;
  teacherId?: string;
  studentIds?: string[];
  subjects?: string[];
  /** An admin ticked its subjects, so none means none. */
  subjectsChosen?: boolean;
  schoolId: string;
  academicYear: string;
  capacity?: number;
  description?: string;
  isActive: boolean;
  fees?: number;
  feesType?: 'ANNUAL' | 'TERM' | 'MONTHLY';
  durationMonths?: number;
  startDate?: string;
  endDate?: string;
  // Roll number configuration (optional)
  rollNumberPrefix?: string;
  rollNumberWidth?: number;
  nextRollNumber?: number;
}

// Subject types
export interface Subject {
  id: string;
  name: string;
  code: string;
  description?: string;
  schoolId: string;
  type?: 'CORE' | 'ELECTIVE' | 'OPTIONAL' | 'CO_CURRICULAR';
  category?: string;
  credits?: number;
  totalHours?: number;
  teacherIds?: string[];
  classIds?: string[];
  syllabus?: string;
  isActive: boolean;
}

/** The board whose subjects a school starts with. */
export type Board = 'CBSE' | 'BSEB';

/** One of the usual subjects of the board, with the classes that would get it. */
export interface StandardSubject {
  code: string;
  name: string;
  type: Subject['type'];
  classes: string[];
}

// Exam types
export interface Exam {
  id: string;
  name: string;
  description?: string;
  schoolId: string;
  classId: string;
  /** Only in lists. */
  className?: string;
  subjectId: string;
  subjectName?: string;
  examDate: string;
  startTime?: string;
  endTime?: string;
  venue?: string;
  instructions?: string;
  totalMarks: number;
  /** Not set: the pass percentage of the school counts. */
  passingMarks?: number;
  academicYear?: string;
  term?: string;
  isPublished: boolean;
  /** Only when one exam is opened. */
  mayMark?: boolean | null;
  mayPublish?: boolean | null;
}

export interface ExamResult {
  id: string;
  examId: string;
  studentId: string;
  marksObtained: number;
  grade?: string;
  status: 'PASS' | 'FAIL' | 'ABSENT';
  remarks?: string;
  isPublished: boolean;
}

// Fee types
export interface FeePayment {
  amount: number;
  /** Late fine received with it, on top of the amount. */
  fine?: number | null;
  receivedByName?: string | null;
  method?: string;
  transactionId?: string;
  receiptNumber?: string;
  date: string;
  /** Set when it was entered by mistake: it does not count, but stays to be seen. */
  cancelledOn?: string | null;
  cancelReason?: string | null;
  cancelledByName?: string | null;
  /** Set while the school admin is asked to cancel it. */
  cancelAskedOn?: string | null;
  cancelAskReason?: string | null;
  cancelAskedByName?: string | null;
}

export interface Fee {
  id: string;
  studentId: string;
  schoolId: string;
  classId: string;
  feeType: string;
  amount: number;
  discountAmount?: number;
  discountReason?: string;
  netAmount: number;
  status: 'PENDING' | 'PAID' | 'PARTIAL' | 'OVERDUE' | 'WAIVED';
  dueDate: string;
  paidAmount?: number;
  balance: number;
  /** To be paid today on top of the balance. */
  lateFine: number;
  /** Let go by the school admin. */
  fineWaived?: number | null;
  fineWaiveReason?: string | null;
  payments: FeePayment[];
  /** The parts it is paid in; one for a fee that is due at once. */
  instalments: { dueDate: string; amount: number; paid: number }[];
  instalmentDates?: string[];
  /** What a month costs, for a fee that is charged by the month. */
  monthlyAmount?: number | null;
  /** The price of each of its months: it may change during the year. */
  monthAmounts?: number[] | null;
  /** What is to be paid next. */
  nextAmount: number;
  /** What paying everything today saves. */
  fullPaymentDiscount: number;
  feeItems?: FeeItem[];
  feeDescription?: string;
  studentName?: string;
  className?: string;
  paidDate?: string;
  paymentMethod?: string;
  receiptNumber?: string;
  academicYear: string;
  term?: string;
}

/** What fee work needs to know about a student, and all an accountant sees of them. */
export type FeeStudent = Pick<Student, 'id' | 'firstName' | 'lastName' | 'admissionNumber' | 'rollNumber' | 'classId' | 'className'>;

export type FeeClass = Pick<SchoolClass, 'id' | 'className' | 'fullClassName' | 'section' | 'isActive' | 'fees' | 'feesType'> & { studentCount: number; academicYear?: string };

/** Who a receipt is for. */
export interface FeePayer {
  student: FeeStudent;
  fatherName?: string;
  motherName?: string;
  guardianName?: string;
}

// Notification types
export interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'ASSIGNMENT' | 'EXAM' | 'FEE' | 'ATTENDANCE' | 'EVENT' | 'ANNOUNCEMENT' | 'EMERGENCY' | 'HOLIDAY' | 'RESULT' | 'GENERAL';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  schoolId: string;
  recipientIds?: string[];
  recipientRoles?: string[];
  recipientClasses?: string[];
  sendToAll?: boolean;
  senderId?: string;
  senderName?: string;
  link?: string;
  attachmentUrl?: string;
  isRead: boolean;
  readAt?: string;
  isActive: boolean;
  expiresAt?: string;
  scheduledFor?: string;
  isSent: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationCreateRequest {
  title: string;
  message: string;
  type: Notification['type'];
  priority: Notification['priority'];
  recipientIds?: string[];
  recipientRoles?: string[];
  recipientClasses?: string[];
  sendToAll?: boolean;
  link?: string;
  attachmentUrl?: string;
}

// Attendance types
export interface Attendance {
  id: string;
  studentId: string;
  classId: string;
  schoolId: string;
  date: string;
  status: 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED' | 'HALF_DAY';
  subject?: string;
  period?: string;
  markedBy?: string;
  remarks?: string;
  markedAt: string;
}

// Assignment types
export interface Assignment {
  id: string;
  title: string;
  description: string;
  classId: string;
  subjectId?: string;
  teacherId: string;
  schoolId: string;
  dueDate: string;
  totalPoints: number;
  status: 'DRAFT' | 'PUBLISHED' | 'CLOSED';
  createdAt: string;
}

export interface AssignmentSubmission {
  id: string;
  assignmentId: string;
  studentId: string;
  content: string;
  submittedAt: string;
  grade?: number;
  feedback?: string;
  status: 'SUBMITTED' | 'GRADED' | 'LATE';
}

// Timetable types (aligned with backend)
export interface Timetable {
  id: string;
  schoolId: string;
  classId: string;
  section?: string;
  academicYear?: string;
  term?: string;
  entries: TimetableEntry[];
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export type DayOfWeek = 'MONDAY' | 'TUESDAY' | 'WEDNESDAY' | 'THURSDAY' | 'FRIDAY' | 'SATURDAY' | 'SUNDAY';
export type PeriodType = 'LECTURE' | 'PRACTICAL' | 'BREAK' | 'LUNCH' | 'ASSEMBLY' | 'SPORTS' | 'LIBRARY';

export interface TimetableEntry {
  day: DayOfWeek;
  period: string; // e.g., "Period 1"
  startTime: string; // HH:mm:ss
  endTime: string;   // HH:mm:ss
  subjectId?: string;
  subjectName?: string;
  teacherId?: string;
  teacherName?: string;
  room?: string;
  periodType: PeriodType;
}

// Classroom types
export interface Classroom {
  id: string;
  schoolId: string;
  name: string;
  code?: string;
  capacity?: number;
  building?: string;
  floor?: string;
  isActive?: boolean;
}

// Dashboard stats
export interface DashboardStats {
  totalStudents?: number;
  totalTeachers?: number;
  totalClasses?: number;
  totalSubjects?: number;
  presentToday?: number;
  absentToday?: number;
  pendingAssignments?: number;
  upcomingExams?: number;
  overduePayments?: number;
  unreadNotifications?: number;
}

// Custom Field Config types
export interface CustomFieldConfig {
  id: string;
  fieldName: string;
  fieldLabel: string;
  fieldType: 'TEXT' | 'NUMBER' | 'DATE' | 'DROPDOWN' | 'CHECKBOX' | 'TEXTAREA' | 'EMAIL' | 'PHONE';
  entityType: 'STUDENT' | 'TEACHER' | 'PARENT' | 'CLASS';
  schoolId?: string;
  isRequired: boolean;
  isActive: boolean;
  displayOrder: number;
  options?: string[];
  validationRegex?: string;
  validationMessage?: string;
  minLength?: number;
  maxLength?: number;
  minValue?: number;
  maxValue?: number;
  placeholder?: string;
  helpText?: string;
  defaultValue?: string;
  createdAt: string;
  updatedAt: string;
}

// API Response wrapper
export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data?: T;
}

// Pagination types
export interface PageRequest {
  page?: number;
  size?: number;
  sort?: string;
}

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
}
