/**
 * Centralized API endpoint constants organized by controller.
 * All paths are relative to the base API URL (environment.apiUrl).
 * Source: Swagger/OpenAPI at https://api-dev.altafsons.com/swagger
 */
export const API_URL = {
  ADMIN_BOOKING: '/AdminBooking',
  DEVICE: '/Device',
  EMPLOYEE: '/Employee',
  NOTIFICATION: '/Notification',
  PAYMENT: '/Payment',
  SERVICE_ZONE: '/ServiceZone',
  WORKER_BOOKING: '/WorkerBooking',
  WORKER_ONBOARDING: '/WorkerOnboarding',
  WORKER_WALLET: '/WorkerWallet',
} as const;

export const API_ENDPOINTS = {
  // Authentication
  AUTH: {
    LOGIN: '/Auth/login',
    REGISTER: '/Auth/register',
    REFRESH_TOKEN: '/Auth/refresh-token',
    LOGOUT: '/Auth/logout',
    VERIFY_EMAIL: '/Auth/verify-email',
  },

  // User Management
  USER: {
    GET_ALL: '/User/get-all',
    REGISTER: '/User/register',
    REGISTER_BY_PHONE: '/User/register-by-phone',
    UPDATE: (id: string) => `/User/update/${id}`,
    GET_BY_ID: (id: string) => `/User/getbyid/${id}`,
    DELETE: (id: string) => `/User/delete/${id}`,
    FORGOT_PASSWORD: '/User/forgot-password',
    RESET_PASSWORD: '/User/reset-password',
    VERIFY_OTP: '/User/verify-otp',
    SEND_PHONE_OTP: '/User/send-phone-otp',
    VERIFY_PHONE_OTP: '/User/verify-phone-otp',
    VERIFY_PHONE_REGISTRATION_OTP: '/User/verify-phone-registration-otp',

    EXPORT_EXCEL: '/User/export-excel',
    EXPORT_PDF: '/User/export-pdf',
  },

  // Role Management
  ROLE: {
    GET_ALL: '/Role/get-all',
    CREATE: '/Role/save',
    UPDATE: (_id: string) => '/Role/save',
    SAVE: '/Role/save',
    GET_BY_ID: (id: string) => `/Role/getbyid/${id}`,
    DELETE: (id: string) => `/Role/delete/${id}`,
    GET_PERMISSIONS: (roleId: string) => `/Role/permissions/${roleId}`,
    UPDATE_PERMISSIONS: '/Role/permissions/update',
  },

  // Booking
  BOOKING: {
    CREATE: '/Booking/create',
    GET_ALL: '/Booking/get-all',
    UPDATE: (_id: string) => '/Booking/update',
    GET_BY_ID: (id: string) => `/Booking/get-by-id/${id}`,

    EXPORT_EXCEL: '/Booking/export-excel',
    EXPORT_PDF: '/Booking/export-pdf',
  },

  ADMIN_BOOKING: {
    WORKER_OFFERS: `${API_URL.ADMIN_BOOKING}/worker-offers`,
    REDISPATCH: `${API_URL.ADMIN_BOOKING}/re-dispatch`,
    FORCE_ASSIGN: `${API_URL.ADMIN_BOOKING}/force-assign`,
  },

  PAYMENT: {
    CREATE: `${API_URL.PAYMENT}/create`,
    CAPTURE: `${API_URL.PAYMENT}/capture`,
    GET_BY_ID: (id: string) => `${API_URL.PAYMENT}/${id}`,
    RAZORPAY_WEBHOOK: `${API_URL.PAYMENT}/razorpay/webhook`,
  },

  DEVICE: {
    REGISTER: `${API_URL.DEVICE}/register`,
    CURRENT: `${API_URL.DEVICE}/current`,
  },

  EMPLOYEE: {
    LIST: API_URL.EMPLOYEE,
    CREATE: API_URL.EMPLOYEE,
    GET_BY_ID: (id: string) => `${API_URL.EMPLOYEE}/${id}`,
    UPDATE: (id: string) => `${API_URL.EMPLOYEE}/${id}`,
    DELETE: (id: string) => `${API_URL.EMPLOYEE}/${id}`,
    ME: `${API_URL.EMPLOYEE}/me`,
  },

  WORKER_BOOKING: {
    GET_ALL: `${API_URL.WORKER_BOOKING}/get-all`,
    ACCEPT: `${API_URL.WORKER_BOOKING}/accept`,
    REJECT: `${API_URL.WORKER_BOOKING}/reject`,
    ASSIGNED: (bookingId: string) => `${API_URL.WORKER_BOOKING}/assigned/${bookingId}`,
    REQUEST_COMPLETION_OTP: `${API_URL.WORKER_BOOKING}/request-completion-otp`,
    VERIFY_COMPLETION_OTP: `${API_URL.WORKER_BOOKING}/verify-completion-otp`,
    VERIFY_START_OTP: `${API_URL.WORKER_BOOKING}/verify-start-otp`,
  },

  WORKER_WALLET: {
    SUMMARY: API_URL.WORKER_WALLET,
    TODAY: `${API_URL.WORKER_WALLET}/today`,
    CALENDAR: `${API_URL.WORKER_WALLET}/calendar`,
    DAY: `${API_URL.WORKER_WALLET}/day`,
    MONTHLY: `${API_URL.WORKER_WALLET}/monthly`,
    TRANSACTIONS: `${API_URL.WORKER_WALLET}/transactions`,
    WITHDRAW: `${API_URL.WORKER_WALLET}/withdraw`,
  },

  ADMIN_SUPPORT: {
    TICKETS: '/admin/support/tickets',
    GET_BY_ID: (id: string) => `/admin/support/tickets/${id}`,
    MESSAGES: (id: string) => `/admin/support/tickets/${id}/messages`,
    ASSIGN: (id: string) => `/admin/support/tickets/${id}/assign`,
    STATUS: (id: string) => `/admin/support/tickets/${id}/status`,
    APPROVE_CANCELLATION: (id: string) => `/admin/support/tickets/${id}/approve-cancellation`,
  },

  ADMIN_WORKER_VERIFICATION: {
    PENDING: '/AdminWorkerVerification/pending',
    VERIFY_DOCUMENT: '/AdminWorkerVerification/verify-document',
    VERIFY_WORKER: '/AdminWorkerVerification/verify-worker',
    STATUS: (workerId: string) => `/AdminWorkerVerification/status/${workerId}`,
  },

  WORKER_DOCUMENT: {
    GET_BY_WORKER: (workerId: string) => `/WorkerDocument/getbyworker/${workerId}`,
    DOWNLOAD: (id: string) => `/WorkerDocument/download/${id}`,
  },

  TRAINING: {
    VIDEOS: (workerId: string) => `/TrainingManagement/videos/${workerId}`,
    PROGRESS: '/TrainingManagement/progress',
    SUBMIT_QUIZ: '/TrainingManagement/quiz/submit',
  },

  // Cart
  CART: {
    CREATE: '/Cart/create',
    UPDATE: (id: string) => `/Cart/update/${id}`,
    DELETE: (id: string) => `/Cart/delete/${id}`,
    GET_BY_ID: (id: string) => `/Cart/getbyid/${id}`,
    GET_ALL: '/Cart/get-all',
  },

  // Cart Item
  CART_ITEM: {
    CREATE: '/CartItem/create',
    UPDATE: (id: string) => `/CartItem/update/${id}`,
    DELETE: (id: string) => `/CartItem/delete/${id}`,
    GET_BY_ID: (id: string) => `/CartItem/getbyid/${id}`,
    GET_ALL: '/CartItem/get-all',
  },

  // Service Zone (from Swagger)
  SERVICE_ZONE: {
    CREATE: API_URL.SERVICE_ZONE,
    GET_ALL: API_URL.SERVICE_ZONE,
    UPDATE: (_id: string) => API_URL.SERVICE_ZONE,
    GET_BY_ID: (id: string) => `${API_URL.SERVICE_ZONE}/${id}`,
    DELETE: (id: string) => `${API_URL.SERVICE_ZONE}/${id}`,
    TREE: `${API_URL.SERVICE_ZONE}/tree`,
    DROPDOWN: `${API_URL.SERVICE_ZONE}/dropdown`,
    STATUS: `${API_URL.SERVICE_ZONE}/status`,
    DETECT: `${API_URL.SERVICE_ZONE}/detect`,
    DEFAULT_BOUNDARY: `${API_URL.SERVICE_ZONE}/default-boundary`,
    GET_ALL_PAGED: `${API_URL.SERVICE_ZONE}/get-all`,

    EXPORT_EXCEL: `${API_URL.SERVICE_ZONE}/export-excel`,
    EXPORT_PDF: `${API_URL.SERVICE_ZONE}/export-pdf`,
  },

  // Service Zone Pricing (from Swagger)
  SERVICE_ZONE_PRICING: {
    CREATE: '/ServiceZonePricing/create',
    GET_ALL: '/ServiceZonePricing/get-all',
    UPDATE: (_id: string) => '/ServiceZonePricing/update',
    GET_BY_ID: (id: string) => `/ServiceZonePricing/get-by-id/${id}`,
  },

  // Service Catalog (from Swagger)
  SERVICE: {
    CREATE: '/Service/create',
    UPDATE: (id: string) => `/Service/update/${id}`,
    DELETE: (id: string) => `/Service/delete/${id}`,
    GET_BY_ID: (id: string) => `/Service/getbyid/${id}`,
    ADMIN_GET: (id: string) => `/Service/admin/${id}`,
    ADMIN_LIST: '/Service/get-all',
    PUBLIC_BY_TYPE: (typeId: string) => `/Service/public/by-servicetype/${typeId}`,
    PUBLIC_DETAILS: (id: string) => `/Service/public/details/${id}`,

    EXPORT_EXCEL: '/Service/export-excel',
    EXPORT_PDF: '/Service/export-pdf',
  },

  SERVICE_CATEGORY: {
    CREATE: '/ServiceCategory/create',
    UPDATE: (id: string) => `/ServiceCategory/update/${id}`,
    DELETE: (id: string) => `/ServiceCategory/delete/${id}`,
    GET_BY_ID: (id: string) => `/ServiceCategory/getbyid/${id}`,
    ADMIN_GET: (id: string) => `/ServiceCategory/getbyid/${id}`,
    ADMIN_LIST: '/ServiceCategory/get-all',
    PUBLIC_CATEGORIES: '/ServiceCategory/public/categories',

    EXPORT_EXCEL: '/ServiceCategory/export-excel',
    EXPORT_PDF: '/ServiceCategory/export-pdf',
  },

  SERVICE_TYPE: {
    CREATE: '/ServiceType/create',
    UPDATE: (id: string) => `/ServiceType/update/${id}`,
    DELETE: (id: string) => `/ServiceType/delete/${id}`,
    GET_BY_ID: (id: string) => `/ServiceType/getbyid/${id}`,
    GET_ALL: '/ServiceType/get-all',
    ADMIN_GET: (id: string) => `/ServiceType/admin/${id}`,
    ADMIN_LIST: '/ServiceType/admin/list',
    PUBLIC_BY_SUBCATEGORY: (subId: string) => `/ServiceType/public/by-subcategory/${subId}`,

    EXPORT_EXCEL: '/ServiceType/export-excel',
    EXPORT_PDF: '/ServiceType/export-pdf',
  },

  SUB_CATEGORY: {
    CREATE: '/SubCategory/create',
    UPDATE: (id: string) => `/SubCategory/update/${id}`,
    DELETE: (id: string) => `/SubCategory/delete/${id}`,
    GET_BY_ID: (id: string) => `/SubCategory/getbyid/${id}`,
    ADMIN_GET: (id: string) => `/SubCategory/admin/${id}`,
    ADMIN_LIST: '/SubCategory/admin/list',
    PUBLIC_BY_CATEGORY: (catId: string) => `/SubCategory/public/by-category/${catId}`,

    EXPORT_EXCEL: '/SubCategory/export-excel',
    EXPORT_PDF: '/SubCategory/export-pdf',
  },

  SERVICE_CHARGE_SHEET: {
    CREATE: '/ServiceChargeSheet/create',
    UPDATE: (id: string) => `/ServiceChargeSheet/update/${id}`,
    GET_BY_ID: (id: string) => `/ServiceChargeSheet/getbyid/${id}`,
    GET_ALL: '/ServiceChargeSheet/getall',
  },

  SERVICE_VARIANT: {
    CREATE: '/ServiceVariant/create',
    UPDATE: (id: string) => `/ServiceVariant/update/${id}`,
    DELETE: (id: string) => `/ServiceVariant/delete/${id}`,
    GET_BY_ID: (id: string) => `/ServiceVariant/getbyid/${id}`,
    ADMIN_GET: (id: string) => `/ServiceVariant/admin/${id}`,
    ADMIN_LIST: '/ServiceVariant/admin/list',
    PUBLIC_BY_SERVICE: (svcId: string) => `/ServiceVariant/public/by-service/${svcId}`,

    EXPORT_EXCEL: '/ServiceVariant/export-excel',
    EXPORT_PDF: '/ServiceVariant/export-pdf',
  },

  SERVICE_CONTENT: {
    CREATE: '/ServiceContent/create',
    UPDATE: (id: string) => `/ServiceContent/update/${id}`,
    DELETE: (id: string) => `/ServiceContent/delete/${id}`,
    GET_BY_ID: (id: string) => `/ServiceContent/getbyid/${id}`,
    GET_ALL: '/ServiceContent/get-all',
    ADMIN_GET: (id: string) => `/ServiceContent/getbyid/${id}`,
    ADMIN_LIST: '/ServiceContent/get-all',
    PUBLIC_BY_SERVICE: (svcId: string) => `/ServiceContent/public/by-service/${svcId}`,
  },

  SERVICE_FAQ: {
    CREATE: '/ServiceFaq/create',
    UPDATE: (id: string) => `/ServiceFaq/update/${id}`,
    DELETE: (id: string) => `/ServiceFaq/delete/${id}`,
    GET_BY_ID: (id: string) => `/ServiceFaq/getbyid/${id}`,
    GET_ALL: '/ServiceFaq/get-all',
    ADMIN_GET: (id: string) => `/ServiceFaq/getbyid/${id}`,
    ADMIN_LIST: '/ServiceFaq/get-all',
    PUBLIC_BY_SERVICE: (svcId: string) => `/ServiceFaq/public/by-service/${svcId}`,
  },

  SERVICE_PROCESS: {
    CREATE: '/ServiceProcess/create',
    UPDATE: (id: string) => `/ServiceProcess/update/${id}`,
    DELETE: (id: string) => `/ServiceProcess/delete/${id}`,
    GET_BY_ID: (id: string) => `/ServiceProcess/getbyid/${id}`,
    GET_ALL: '/ServiceProcess/get-all',
    ADMIN_GET: (id: string) => `/ServiceProcess/getbyid/${id}`,
    ADMIN_LIST: '/ServiceProcess/get-all',
    PUBLIC_BY_SERVICE: (svcId: string) => `/ServiceProcess/public/by-service/${svcId}`,
  },

  SERVICE_REVIEW: {
    CREATE: '/ServiceReview/create',
    UPDATE: (id: string) => `/ServiceReview/update/${id}`,
    DELETE: (id: string) => `/ServiceReview/delete/${id}`,
    GET_BY_ID: (id: string) => `/ServiceReview/getbyid/${id}`,
    GET_ALL: '/ServiceReview/get-all',
    ADMIN_GET: (id: string) => `/ServiceReview/getbyid/${id}`,
    ADMIN_LIST: '/ServiceReview/get-all',
    PUBLIC_BY_SERVICE: (svcId: string) => `/ServiceReview/public/by-service/${svcId}`,
  },

  SERVICE_VARIANT_CITY_PRICING: {
    CREATE: '/ServiceVariantCityPricing/create',
    UPDATE: (id: string) => `/ServiceVariantCityPricing/update/${id}`,
    DELETE: (id: string) => `/ServiceVariantCityPricing/delete/${id}`,
    GET_BY_ID: (id: string) => `/ServiceVariantCityPricing/getbyid/${id}`,
    ADMIN_GET: (id: string) => `/ServiceVariantCityPricing/getbyid/${id}`,
    ADMIN_LIST: '/ServiceVariantCityPricing/get-all',
    PUBLIC_BY_VARIANT_CITY: (variantId: string, cityId: string) =>
      `/ServiceVariantCityPricing/public/by-variant/${variantId}/city/${cityId}`,
  },

  // Audit
  AUDIT: {
    GET_ALL: '/Audit/get-all',
    CREATE: '/Audit/create',
    UPDATE: (id: string) => `/Audit/update/${id}`,
    GET_BY_ID: (id: string) => `/Audit/getbyid/${id}`,
    DELETE: (id: string) => `/Audit/delete/${id}`,
  },

  // ---- ASSUMED ENDPOINTS (not yet in Swagger, documented for backend team) ----

  // Dashboard
  DASHBOARD: {
    SUMMARY: '/Dashboard/summary',
    ANALYTICS: '/Dashboard/analytics',
  },

  // Customer
  CUSTOMER: {
    GET_ALL: '/CustomerProfile/get-all',
    CREATE: '/CustomerProfile/create',
    UPDATE: (id: string) => `/CustomerProfile/update/${id}`,
    GET_BY_ID: (id: string) => `/CustomerProfile/getbyid/${id}`,
    DELETE: (id: string) => `/CustomerProfile/delete/${id}`,

    EXPORT_EXCEL: '/CustomerProfile/export-excel',
    EXPORT_PDF: '/CustomerProfile/export-pdf',
  },

  // Worker
  WORKER: {
    GET_ALL: '/WorkerProfile/get-all',
    CREATE: '/WorkerProfile/create',
    UPDATE: (id: string) => `/WorkerProfile/update/${id}`,
    GET_BY_ID: (id: string) => `/WorkerProfile/getbyid/${id}`,
    DELETE: (id: string) => `/WorkerProfile/delete/${id}`,
    ASSIGN_ZONE: '/WorkerServiceZone/assign',
    GET_ZONES: (workerId: string) => `/WorkerServiceZone/get-by-worker/${workerId}`,

    EXPORT_EXCEL: '/WorkerProfile/export-excel',
    EXPORT_PDF: '/WorkerProfile/export-pdf',
  },

  // Worker Skill
  WORKER_SKILL: {
    GET_ALL: '/WorkerSkill/get-all',
    CREATE: '/WorkerSkill/create',
    UPDATE: (id: string) => `/WorkerSkill/update/${id}`,
    GET_BY_ID: (id: string) => `/WorkerSkill/getbyid/${id}`,
    DELETE: (id: string) => `/WorkerSkill/delete/${id}`,
    PUBLIC_BY_CATEGORY: (categoryId: string) => `/WorkerSkill/public/by-category/${categoryId}`,

    EXPORT_EXCEL: '/WorkerSkill/export-excel',
    EXPORT_PDF: '/WorkerSkill/export-pdf',
  },

  // Employee Profile
  EMPLOYEE_PROFILE: {
    GET_ALL: '/EmployeeProfile/get-all',
    CREATE: '/EmployeeProfile/create',
    UPDATE: (id: string) => `/EmployeeProfile/update/${id}`,
    GET_BY_ID: (id: string) => `/EmployeeProfile/getbyid/${id}`,
    DELETE: (id: string) => `/EmployeeProfile/delete/${id}`,

    EXPORT_EXCEL: '/EmployeeProfile/export-excel',
    EXPORT_PDF: '/EmployeeProfile/export-pdf',
  },

  // Location
  LOCATION: {
    GET_ALL: '/Location/get-all', // ASSUMED
    CREATE: '/Location/create', // ASSUMED
    UPDATE: (id: string) => `/Location/update/${id}`, // ASSUMED
    GET_BY_ID: (id: string) => `/Location/get-by-id/${id}`, // ASSUMED
    HIERARCHY: '/Location/hierarchy', // ASSUMED
  },

  // Lead / CRM
  LEAD: {
    GET_ALL: '/Lead/get-all', // ASSUMED
    CREATE: '/Lead/create', // ASSUMED
    UPDATE: (id: string) => `/Lead/update/${id}`, // ASSUMED
    GET_BY_ID: (id: string) => `/Lead/get-by-id/${id}`, // ASSUMED
    DELETE: (id: string) => `/Lead/${id}`, // ASSUMED
    CONVERT: (id: string) => `/Lead/convert/${id}`, // ASSUMED
  },

  // Supplier
  SUPPLIER: {
    GET_ALL: '/Supplier/get-all', // ASSUMED
    CREATE: '/Supplier/create', // ASSUMED
    UPDATE: (id: string) => `/Supplier/update/${id}`,
    GET_BY_ID: (id: string) => `/Supplier/getbyid/${id}`,
      DELETE: (id: string) => `/Supplier/delete/${id}`,
      EXPORT_EXCEL: '/Supplier/export-excel',
      EXPORT_PDF: '/Supplier/export-pdf',
  },

  // Worker product requests handled by suppliers
  SUPPLIER_REQUEST: {
    GET_ALL: '/WorkerProductRequest/get-all',
    STATS: '/WorkerProductRequest/stats',
    UPDATE_STATUS: '/WorkerProductRequest/update-status',
    EXPORT_EXCEL: '/WorkerProductRequest/export-excel',
    EXPORT_PDF: '/WorkerProductRequest/export-pdf',
  },

  // Warehouse
  WAREHOUSE: {
    GET_ALL: '/Warehouse/get-all', // ASSUMED
    CREATE: '/Warehouse/create', // ASSUMED
    UPDATE: (id: string) => `/Warehouse/update/${id}`, // ASSUMED
    GET_BY_ID: (id: string) => `/Warehouse/getbyid/${id}`,
    DELETE: (id: string) => `/Warehouse/delete/${id}`,
  },

  // Inventory
  INVENTORY: {
    GET_ALL: '/InventoryStock/get-all',
    CREATE: '/InventoryStock/create',
    UPDATE: (id: string) => `/InventoryStock/update/${id}`,
    GET_BY_ID: (id: string) => `/InventoryStock/getbyid/${id}`,
    DELETE: (id: string) => `/InventoryStock/delete/${id}`,
    STOCK_MOVEMENT: '/InventoryStock/stock-movement',

    EXPORT_EXCEL: '/InventoryStock/export-excel',
    EXPORT_PDF: '/InventoryStock/export-pdf',
  },

  // Product
  PRODUCT: {
    GET_ALL: '/Product/get-all',
    CREATE: '/Product/create',
    UPDATE: (id: string) => `/Product/update/${id}`,
    GET_BY_ID: (id: string) => `/Product/getbyid/${id}`,
    DELETE: (id: string) => `/Product/delete/${id}`,

    EXPORT_EXCEL: '/Product/export-excel',
    EXPORT_PDF: '/Product/export-pdf',
  },

  // Complaint
  COMPLAINT: {
    GET_ALL: '/api/admin/complaints/get-all',
    CREATE: '/Complaint/create', // ASSUMED
    UPDATE: (id: string) => `/Complaint/update/${id}`, // ASSUMED
    GET_BY_ID: (id: string) => `/Complaint/get-by-id/${id}`, // ASSUMED
    ESCALATE: (id: string) => `/Complaint/escalate/${id}`, // ASSUMED
    RESOLVE: (id: string) => `/Complaint/resolve/${id}`, // ASSUMED
    EXPORT_EXCEL: '/Complaint/export-excel',
    EXPORT_PDF: '/Complaint/export-pdf',
  },

  // Finance
  FINANCE: {
    TRANSACTIONS: '/Finance/transactions', // ASSUMED
    INVOICES: '/Finance/invoices', // ASSUMED
    CREATE_TRANSACTION: '/Finance/transaction/create', // ASSUMED
    CREATE_INVOICE: '/Finance/invoice/create', // ASSUMED
    SETTLEMENT_REPORTS: '/Finance/settlement-reports', // ASSUMED

    EXPORT_EXCEL: '/Finance/export-excel',
    EXPORT_PDF: '/Finance/export-pdf',
    DASHBOARD: '/Finance/dashboard',
  },

  // Refund
  REFUND: {
    CREATE: '/Refund/create',
    GET_ALL: '/Refund/get-all',
    GET_BY_ID: (id: string) => `/Refund/${id}`,
    GET_BY_BOOKING: (bookingId: string) => `/Refund/by-booking/${bookingId}`,
    PROCESS_RETRY: (id: string) => `/Refund/${id}/process`,
  },

  // Payroll
  PAYROLL: {
    GET_ALL: '/WorkerEarning/get-all',
    CREATE: '/WorkerEarning',
    GET_BY_ID: (id: string) => `/WorkerEarning/${id}`,
    UPDATE: (id: string) => `/WorkerEarning/${id}`,
    DELETE: (id: string) => `/WorkerEarning/${id}`,
    EXPORT_EXCEL: '/Payroll/export-excel',
    EXPORT_PDF: '/Payroll/export-pdf',
  },

  // AMC
  AMC: {
    GET_ALL: '/AMC/get-all',
    CREATE: '/AMC/create',
    UPDATE: (id: string) => `/AMC/update/${id}`,
    GET_BY_ID: (id: string) => `/AMC/get-by-id/${id}`,
    RENEW: (id: string) => `/AMC/renew/${id}`, // ASSUMED

    EXPORT_EXCEL: '/AMC/export-excel',
    EXPORT_PDF: '/AMC/export-pdf',
  },

  // Trust & Safety
  TRUST_SAFETY: {
    GET_ALL: '/TrustSafety/get-all', // ASSUMED
    VERIFY_KYC: (id: string) => `/TrustSafety/verify-kyc/${id}`, // ASSUMED
    BACKGROUND_CHECK: (id: string) => `/TrustSafety/background-check/${id}`, // ASSUMED
  },

  // Quality Assurance
  QA: {
    GET_ALL: '/api/admin/qa',
    CREATE: '/api/admin/qa',
    UPDATE: (id: string) => `/api/admin/qa/${id}`,
    DELETE: (id: string) => `/api/admin/qa/${id}`,
    GET_BY_ID: (id: string) => `/api/admin/qa/${id}`,
  },

  // Analytics
  ANALYTICS: {
    REVENUE_TREND: '/Analytics/revenue-trend', // ASSUMED
    DEMAND_ANALYSIS: '/Analytics/demand-analysis', // ASSUMED
    WORKER_PRODUCTIVITY: '/Analytics/worker-productivity', // ASSUMED
    DISTRICT_REVENUE: '/Analytics/district-revenue', // ASSUMED
    BOOKING_ANALYTICS: '/Analytics/booking-analytics', // ASSUMED
    ZONE_ANALYTICS: '/Analytics/zone-analytics', // ASSUMED
  },

  // Dispatch
  DISPATCH: {
    RECOMMEND_WORKER: '/Dispatch/recommend-worker', // ASSUMED
    AUTO_ASSIGN: '/Dispatch/auto-assign', // ASSUMED
    GET_ALL: '/Dispatch/get-all', // ASSUMED
    EXPORT_EXCEL: '/Dispatch/export-excel',
    EXPORT_PDF: '/Dispatch/export-pdf',
  },

  // Notification
  NOTIFICATION: {
    LIST: API_URL.NOTIFICATION,
    DELETE: (id: string) => `${API_URL.NOTIFICATION}/${id}`,
    MARK_READ: (id: string) => `${API_URL.NOTIFICATION}/${id}/read`,
    MARK_ALL_READ: `${API_URL.NOTIFICATION}/read-all`,
  },

  // File Upload
  FILE: {
    UPLOAD: '/File/upload',
    DELETE: (id: string) => `/File/delete/${id}`,
    GET: (id: string) => `/File/${id}`,
  },

  CLUSTER: {
    GET_ALL: '/Cluster/get-all',
    CREATE: '/Cluster/create',
    UPDATE: '/Cluster/update',
    GET_BY_ID: (id: string) => `/Cluster/get-by-id/${id}`,
    TREE: '/Cluster/tree',
    TRANSFER_SERVICE_ZONE: (targetClusterId: string, serviceZoneId: string) =>
      `/Cluster/${targetClusterId}/service-zones/${serviceZoneId}/transfer`,
    EXPORT_EXCEL: '/Cluster/export-excel',
    EXPORT_PDF: '/Cluster/export-pdf',
  },

  EMPLOYEE_CLUSTER: {
    GET: (userId: string) => `/employees/${userId}/clusters`,
    REPLACE: (userId: string) => `/employees/${userId}/clusters`,
  },
};



