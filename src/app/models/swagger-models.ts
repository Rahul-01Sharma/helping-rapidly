export interface BookingItemRequest {
  serviceId: string;
  serviceVariantId?: string;
  quantity: number;
}

export type BookingStatus = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export type BookingType = 0 | 1 | 2 | 3 | 4;

export type CartStatus = 0 | 1 | 2 | 3;

export interface CreateBookingCommand {
  customerId: string;
  serviceId: string;
  addressId: string;
  serviceZoneId: string;
  clusterId: string;
  assignedWorkerId?: string;
  bookingType: BookingType;
  scheduledAt: string;
  membershipId?: string;
  amcId?: string;
  internalNotes?: string;
  bookingItems?: BookingItemRequest[];
}

export interface CreateCartCommand {
  customerId: string;
  cityId: string;
  status: CartStatus;
  subtotal: number;
  membershipDiscount: number;
  platformFee: number;
  tax: number;
  grandTotal: number;
  expiresAt?: string;
  cartItems?: CreateCartItem[];
}

export interface CreateCartItem {
  cartId: string;
  serviceId: string;
  serviceVariantId: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  finalPrice: number;
  estimatedDurationMinutes: number;
  remarks?: string;
}

export interface CreateCartItemCommand {
  cartId: string;
  serviceId: string;
  serviceVariantId: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  finalPrice: number;
  estimatedDurationMinutes: number;
  remarks?: string;
}

export interface CreateClusterCommand {
  name?: string;
  clusterType: ClusterType;
  parentClusterId?: string;
  serviceZoneIds: string[];
  canAccessAllChildUnits: boolean;
  isActive: boolean;
}

export interface CreateServiceCategoryCommand {
  name?: string;
  slug?: string;
  description?: string;
  iconUrl?: string;
  displayOrder: number;
  isActive: boolean;
}

export interface CreateServiceCommand {
  serviceTypeId: string;
  name?: string;
  slug?: string;
  description?: string;
  imageUrl?: string;
  durationMinutes: number;
  warrantyDays: number;
  requiresInspection: boolean;
  isInstantBookable: boolean;
  isEmergencyAvailable: boolean;
  displayOrder: number;
  isActive: boolean;
  basePrice: number;
}

export interface CreateServiceContentCommand {
  serviceId: string;
  contentType: ServiceContentType;
  title?: string;
  description?: string;
  iconUrl?: string;
  displayOrder: number;
  isActive: boolean;
}

export interface CreateServiceFaqCommand {
  serviceId: string;
  question?: string;
  answer?: string;
  displayOrder: number;
  isActive: boolean;
}

export interface CreateServiceProcessCommand {
  serviceId: string;
  stepNumber: number;
  title?: string;
  description?: string;
  imageUrl?: string;
  isActive: boolean;
}

export interface CreateServiceReviewCommand {
  serviceId: string;
  customerId: string;
  rating: number;
  reviewText?: string;
  isVerified: boolean;
}

export interface CreateServiceTypeCommand {
  subCategoryId: string;
  name?: string;
  slug?: string;
  description?: string;
  imageUrl?: string;
  displayOrder: number;
  isActive: boolean;
}

export interface CreateServiceVariantCityPricingCommand {
  serviceVariantId: string;
  cityId: string;
  price: number;
  discountPercent: number;
  isActive: boolean;
}

export interface CreateServiceVariantCommand {
  serviceId: string;
  name?: string;
  description?: string;
  imageUrl?: string;
  basePrice: number;
  sellingPrice: number;
  durationMinutes: number;
  displayOrder: number;
  isActive: boolean;
}

export interface CreateServiceZoneCommand {
  name?: string;
  code?: string;
  zoneType: ServiceZoneType;
  parentServiceZoneId?: string;
  isServiceable: boolean;
  isActive: boolean;
  centerLatitude?: number;
  centerLongitude?: number;
  radiusInKm?: number;
  minLatitude?: number;
  maxLatitude?: number;
  minLongitude?: number;
  maxLongitude?: number;
}

export interface CreateServiceZonePricingCommand {
  serviceZoneId: string;
  serviceId: string;
  startingPrice: number;
  visitCharge?: number;
  emergencyCharge?: number;
  nightCharge?: number;
  minimumOrderAmount?: number;
  isActive: boolean;
}

export interface CreateSubCategoryCommand {
  categoryId: string;
  name?: string;
  slug?: string;
  description?: string;
  iconUrl?: string;
  displayOrder: number;
  isActive: boolean;
}

export interface CreateWorkerSkillCommand {
  name: string;
  serviceCategoryId: string;
}

export interface GetAllBookingQuery {
  pageSize: number;
  pageNumber: number;
  stringSearch?: string;
  sortColumn?: string;
  sortOrder?: string;
  fromDate?: string;
  toDate?: string;
  scheduledFromDate?: string;
  scheduledToDate?: string;
  bookingType: BookingType;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  customerId?: string;
  serviceId?: string;
  addressId?: string;
  serviceZoneId?: string;
  clusterId?: string;
  assignedWorkerId?: string;
  membershipId?: string;
  amcId?: string;
}

export interface GetAllClusterQuery {
  pageSize: number;
  pageNumber: number;
  stringSearch?: string;
  sortColumn?: string;
  sortOrder?: string;
  fromDate?: string;
  toDate?: string;
  clusterType?: ClusterType;
  parentClusterId?: string;
  serviceZoneId?: string;
  isActive?: boolean;
}

export interface GetAllServiceZonePricingQuery {
  pageSize: number;
  pageNumber: number;
  stringSearch?: string;
  sortColumn?: string;
  sortOrder?: string;
  fromDate?: string;
  toDate?: string;
  serviceZoneId?: string;
  serviceId?: string;
  isActive?: boolean;
  minStartingPrice?: number;
  maxStartingPrice?: number;
}

export interface GetAllServiceZoneQuery {
  pageSize: number;
  pageNumber: number;
  stringSearch?: string;
  sortColumn?: string;
  sortOrder?: string;
  fromDate?: string;
  toDate?: string;
  zoneType: ServiceZoneType;
  parentServiceZoneId?: string;
  isServiceable?: boolean;
  isActive?: boolean;
}

export interface GetAllUserQuery {
  pageSize: number;
  pageNumber: number;
  stringSearch?: string;
  sortColumn?: string;
  sortOrder?: string;
}

export interface GetAuditTrailsQuery {
  pageSize: number;
  pageNumber: number;
  stringSearch?: string;
  sortColumn?: string;
  sortOrder?: string;
  tableName?: string;
  type?: string;
  fromDate?: string;
  toDate?: string;
}

export interface GetCartItemListQuery {
  pageSize: number;
  pageNumber: number;
  stringSearch?: string;
  sortColumn?: string;
  sortOrder?: string;
  cartId?: string;
  serviceId?: string;
  serviceVariantId?: string;
}

export interface GetCartListQuery {
  pageSize: number;
  pageNumber: number;
  stringSearch?: string;
  sortColumn?: string;
  sortOrder?: string;
  customerId?: string;
  cityId?: string;
}

export interface GetServiceCategoryListQuery {
  pageSize: number;
  pageNumber: number;
  stringSearch?: string;
  sortColumn?: string;
  sortOrder?: string;
  isActive?: boolean;
}

export interface GetServiceContentListQuery {
  pageSize: number;
  pageNumber: number;
  stringSearch?: string;
  sortColumn?: string;
  sortOrder?: string;
  contentType: ServiceContentType;
  serviceId?: string;
  isActive?: boolean;
}

export interface GetServiceFaqListQuery {
  pageSize: number;
  pageNumber: number;
  stringSearch?: string;
  sortColumn?: string;
  sortOrder?: string;
  serviceId?: string;
  isActive?: boolean;
}

export interface GetServiceListQuery {
  pageSize: number;
  pageNumber: number;
  stringSearch?: string;
  sortColumn?: string;
  sortOrder?: string;
  serviceTypeId?: string;
  isActive?: boolean;
}

export interface GetServiceProcessListQuery {
  pageSize: number;
  pageNumber: number;
  stringSearch?: string;
  sortColumn?: string;
  sortOrder?: string;
  serviceId?: string;
  isActive?: boolean;
}

export interface GetServiceReviewListQuery {
  pageSize: number;
  pageNumber: number;
  stringSearch?: string;
  sortColumn?: string;
  sortOrder?: string;
  serviceId?: string;
  customerId?: string;
}

export interface GetServiceTypeListQuery {
  pageSize: number;
  pageNumber: number;
  stringSearch?: string;
  sortColumn?: string;
  sortOrder?: string;
  subCategoryId?: string;
  isActive?: boolean;
}

export interface GetServiceVariantCityPricingListQuery {
  pageSize: number;
  pageNumber: number;
  stringSearch?: string;
  sortColumn?: string;
  sortOrder?: string;
  serviceVariantId?: string;
  cityId?: string;
  isActive?: boolean;
}

export interface GetServiceVariantListQuery {
  pageSize: number;
  pageNumber: number;
  stringSearch?: string;
  sortColumn?: string;
  sortOrder?: string;
  serviceId?: string;
  isActive?: boolean;
}

export interface GetSubCategoryListQuery {
  pageSize: number;
  pageNumber: number;
  stringSearch?: string;
  sortColumn?: string;
  sortOrder?: string;
  categoryId?: string;
  isActive?: boolean;
}

export interface GetWorkerSkillListQuery {
  pageSize: number;
  pageNumber: number;
  stringSearch?: string;
  sortColumn?: string;
  sortOrder?: string;
  serviceCategoryId?: string;
}

export interface LoginRequest {
  userName: string;
  password: string;
}

export type ClusterType = 0 | 1 | 2;

export type PaymentStatus = 0 | 1 | 2 | 3 | 4;

export interface PermissionRequest {
  roleId: string;
  roleClaims?: RoleClaimRequest[];
}

export interface PhoneOtpRequest {
  phoneNumber: string;
  isCustomer: boolean;
}

export interface PhoneRegisterRequest {
  phoneNumber: string;
  isCustomer: boolean;
}

export interface RegisterRequest {
  firstName: string;
  lastName?: string;
  email?: string;
  emailConfirmed: boolean;
  isActive: boolean;
  password?: string;
  phoneNumber?: string;
  roleName?: string;
  roleId?: string;
  isCustomer?: boolean;
  permissions?: string[];
}

export interface RoleClaimRequest {
  value?: string;
  selected: boolean;
}

export interface RoleRequest {
  id?: string;
  name: string;
  description?: string;
  permissions?: string[];
}

export type ServiceContentType = 1 | 2 | 3 | 4 | 5;

export type ServiceZoneType = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface UpdateBookingCommand {
  customerId: string;
  serviceId: string;
  addressId: string;
  serviceZoneId: string;
  clusterId: string;
  assignedWorkerId?: string;
  bookingType: BookingType;
  scheduledAt: string;
  membershipId?: string;
  amcId?: string;
  internalNotes?: string;
  bookingItems?: BookingItemRequest[];
  id: string;
}

export interface UpdateCartCommand {
  customerId: string;
  cityId: string;
  status: CartStatus;
  subtotal: number;
  membershipDiscount: number;
  platformFee: number;
  tax: number;
  grandTotal: number;
  expiresAt?: string;
  cartItems?: CreateCartItem[];
  id: string;
}

export interface UpdateCartItemCommand {
  cartId: string;
  serviceId: string;
  serviceVariantId: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  finalPrice: number;
  estimatedDurationMinutes: number;
  remarks?: string;
  id: string;
}

export interface UpdateClusterCommand {
  name?: string;
  clusterType: ClusterType;
  parentClusterId?: string;
  serviceZoneIds: string[];
  canAccessAllChildUnits: boolean;
  isActive: boolean;
  id: string;
}

export interface UpdateServiceCategoryCommand {
  name?: string;
  slug?: string;
  description?: string;
  iconUrl?: string;
  displayOrder: number;
  isActive: boolean;
  id: string;
}

export interface UpdateServiceCommand {
  serviceTypeId: string;
  name?: string;
  slug?: string;
  description?: string;
  imageUrl?: string;
  durationMinutes: number;
  warrantyDays: number;
  requiresInspection: boolean;
  isInstantBookable: boolean;
  isEmergencyAvailable: boolean;
  displayOrder: number;
  isActive: boolean;
  basePrice: number;
  id: string;
}

export interface UpdateServiceContentCommand {
  serviceId: string;
  contentType: ServiceContentType;
  title?: string;
  description?: string;
  iconUrl?: string;
  displayOrder: number;
  isActive: boolean;
  id: string;
}

export interface UpdateServiceFaqCommand {
  serviceId: string;
  question?: string;
  answer?: string;
  displayOrder: number;
  isActive: boolean;
  id: string;
}

export interface UpdateServiceProcessCommand {
  serviceId: string;
  stepNumber: number;
  title?: string;
  description?: string;
  imageUrl?: string;
  isActive: boolean;
  id: string;
}

export interface UpdateServiceReviewCommand {
  serviceId: string;
  customerId: string;
  rating: number;
  reviewText?: string;
  isVerified: boolean;
  id: string;
}

export interface UpdateServiceTypeCommand {
  subCategoryId: string;
  name?: string;
  slug?: string;
  description?: string;
  imageUrl?: string;
  displayOrder: number;
  isActive: boolean;
  id: string;
}

export interface UpdateServiceVariantCityPricingCommand {
  serviceVariantId: string;
  cityId: string;
  price: number;
  discountPercent: number;
  isActive: boolean;
  id: string;
}

export interface UpdateServiceVariantCommand {
  serviceId: string;
  name?: string;
  description?: string;
  imageUrl?: string;
  basePrice: number;
  sellingPrice: number;
  durationMinutes: number;
  displayOrder: number;
  isActive: boolean;
  id: string;
}

export interface UpdateServiceZoneCommand {
  name?: string;
  code?: string;
  zoneType: ServiceZoneType;
  parentServiceZoneId?: string;
  isServiceable: boolean;
  isActive: boolean;
  centerLatitude?: number;
  centerLongitude?: number;
  radiusInKm?: number;
  minLatitude?: number;
  maxLatitude?: number;
  minLongitude?: number;
  maxLongitude?: number;
  id: string;
}

export interface UpdateServiceZonePricingCommand {
  serviceZoneId: string;
  serviceId: string;
  startingPrice: number;
  visitCharge?: number;
  emergencyCharge?: number;
  nightCharge?: number;
  minimumOrderAmount?: number;
  isActive: boolean;
  id: string;
}

export interface UpdateSubCategoryCommand {
  categoryId: string;
  name?: string;
  slug?: string;
  description?: string;
  iconUrl?: string;
  displayOrder: number;
  isActive: boolean;
  id: string;
}

export interface UpdateUserRequest {
  id?: string;
  firstName: string;
  lastName?: string;
  email: string;
  phoneNumber?: string;
  roleName?: string;
  roleId?: string;
  isActive: boolean;
  origin?: string;
}

export interface UpdateWorkerSkillCommand {
  id: string;
  name: string;
  serviceCategoryId: string;
}

export interface UserForgotPasswordRequest {
  email: string;
}

export interface UserResetPasswordRequest {
  email: string;
  newPassword: string;
  confirmPassword: string;
}

export interface UserVerifyResetOtpRequest {
  email: string;
  otp: number;
}

export interface VerifyEmailOtpRequest {
  email: string;
  otp: number;
}

export interface VerifyPhoneOtpRequest {
  phoneNumber: string;
  otp: number;
  isCustomer: boolean;
}

export interface WorkerRegisterRequest {
  isCustomer: boolean;
  phoneNumber: string;
  otp: string;
  fullName?: string;
  email?: string;
  gender?: string;
  dateOfBirth?: string;
  profileImage?: string;
  experience: number;
  description?: string;
  addressId?: string;
  categoryId?: string;
  subCategoryId?: string;
  workerSkillId?: string;
  serviceAreaRadius?: string;
  aadharNumber?: string;
  panNumber?: string;
  bankAccountNumber?: string;
  ifscCode?: string;
  accountHolderName?: string;
  latitude?: string;
  longitude?: string;
}

