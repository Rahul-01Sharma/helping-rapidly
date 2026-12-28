export enum UserRole {
  SUPER_ADMIN = 'super_admin',
  CEO = 'ceo',
  OPERATIONS_HEAD = 'operations_head',
  STATE_HEAD = 'state_head',
  REGIONAL_MANAGER = 'regional_manager',
  DISTRICT_MANAGER = 'district_manager',
  AREA_SUPERVISOR = 'area_supervisor',
  FINANCE_MANAGER = 'finance_manager',
  ACCOUNTANT = 'accountant',
  PAYROLL_EXECUTIVE = 'payroll_executive',
  HR_MANAGER = 'hr_manager',
  RECRUITER = 'recruiter',
  SALES_MANAGER = 'sales_manager',
  SALES_EXECUTIVE = 'sales_executive',
  SUPPORT_MANAGER = 'support_manager',
  SUPPORT_EXECUTIVE = 'support_executive',
  INVENTORY_MANAGER = 'inventory_manager',
  WAREHOUSE_MANAGER = 'warehouse_manager',
  SUPPLIER_MANAGER = 'supplier_manager',
  QA_MANAGER = 'qa_manager',
  QA_EXECUTIVE = 'qa_executive',
  COMPLIANCE_OFFICER = 'compliance_officer',
  TECH_ADMIN = 'tech_admin',
  DEVOPS_ENGINEER = 'devops_engineer',
}

export enum BookingStatus {
  PENDING = 'pending',
  CONFIRMED = 'confirmed',
  ASSIGNED = 'assigned',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
  RESCHEDULED = 'rescheduled',
}

export enum WorkerStatus {
  AVAILABLE = 'available',
  BUSY = 'busy',
  ON_LEAVE = 'on_leave',
  INACTIVE = 'inactive',
  SUSPENDED = 'suspended',
}

export enum PaymentStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  FAILED = 'failed',
  REFUNDED = 'refunded',
  PARTIALLY_REFUNDED = 'partially_refunded',
}

export enum ComplaintStatus {
  OPEN = 'open',
  IN_PROGRESS = 'in_progress',
  ESCALATED = 'escalated',
  RESOLVED = 'resolved',
  CLOSED = 'closed',
}

export enum LeadStatus {
  NEW = 'new',
  CONTACTED = 'contacted',
  QUALIFIED = 'qualified',
  PROPOSAL_SENT = 'proposal_sent',
  NEGOTIATION = 'negotiation',
  WON = 'won',
  LOST = 'lost',
}

export enum ComplaintPriority {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical',
}

export enum LeadSource {
  WEBSITE = 'website',
  REFERRAL = 'referral',
  SOCIAL_MEDIA = 'social_media',
  GOOGLE_ADS = 'google_ads',
  DIRECT = 'direct',
  PARTNER = 'partner',
}

export enum InventoryStatus {
  IN_STOCK = 'in_stock',
  LOW_STOCK = 'low_stock',
  OUT_OF_STOCK = 'out_of_stock',
  DISCONTINUED = 'discontinued',
}

export enum AMCStatus {
  ACTIVE = 'active',
  EXPIRING_SOON = 'expiring_soon',
  EXPIRED = 'expired',
  CANCELLED = 'cancelled',
}

export enum ThemeMode {
  LIGHT = 'light',
  DARK = 'dark',
  SYSTEM = 'system',
}

export enum LocationLevel {
  COUNTRY = 'country',
  STATE = 'state',
  REGION = 'region',
  DISTRICT = 'district',
  ZONE = 'zone',
  CITY = 'city',
  AREA = 'area',
}

export enum PermissionAction {
  VIEW = 'view',
  CREATE = 'create',
  EDIT = 'edit',
  DELETE = 'delete',
  EXPORT = 'export',
  APPROVE = 'approve',
}
