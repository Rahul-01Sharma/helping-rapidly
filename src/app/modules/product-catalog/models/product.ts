export interface Product {
    id: string;
    name: string;
    partNumber: string;
    qrCode?: string;
    serviceCategoryId: string;
    unitPrice: number;
    unitOfMeasure: string;
    imageUrl?: string;
    isActive: boolean;
    createdOn: Date;
}
