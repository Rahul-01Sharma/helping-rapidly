export interface ServiceType {
  id: string;
  subCategoryId: string;
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  displayOrder: number;
  isActive: boolean;
}

export interface CreateServiceTypeRequest {
  subCategoryId: string;
  name: string;
  slug: string;
  description: string;
  imageUrl?: string;
  image?: File;
  displayOrder: number;
  isActive: boolean;
}

export interface UpdateServiceTypeRequest {
  id?: string;
  subCategoryId: string;
  name: string;
  slug: string;
  description: string;
  imageUrl?: string;
  image?: File;
  displayOrder: number;
  isActive: boolean;
}
