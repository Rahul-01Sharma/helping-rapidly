export interface WorkerProductRequestItem {
    id: string;
    workerProductRequestId: string;
    productId: string;
    productName?: string;
    quantity: number;
}

export interface WorkerProductRequest {
    id: string;
    workerId: string;
    workerName?: string;
    bookingId: string;
    serviceZoneId: string;
    serviceZoneName?: string;
    status: number; // 0=Pending, 1=Accepted, 2=Rejected
    acceptedBySupplierId?: string;
    acceptedBySupplierName?: string;
    items: WorkerProductRequestItem[];
    createdOn: Date;
}
