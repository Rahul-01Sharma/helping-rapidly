// Mirrors JustHome.Domain.Enums.BookingStatus. The API serializes enums by name
// (JsonStringEnumConverter), so status may arrive as "WorkerAssigned" or as 2.
const BOOKING_STATUS_NAMES = [
  'pending', 'confirmed', 'workerassigned', 'workerontheway', 'workerarrived', 'servicestarted',
  'workcompletedpendingotp', 'servicecompleted', 'cancelled', 'rejected', 'refunded',
  'pendingworkeracceptance', 'noworkeravailable', 'customercancelled', 'customernoshow',
];

/** Returns the numeric BookingStatus value, or -1 when it cannot be resolved. */
export function toBookingStatusValue(status: number | string | null | undefined): number {
  if (typeof status === 'number') return status;
  const key = String(status ?? '').trim().toLowerCase();
  if (/^\d+$/.test(key)) return +key;
  return BOOKING_STATUS_NAMES.indexOf(key);
}
