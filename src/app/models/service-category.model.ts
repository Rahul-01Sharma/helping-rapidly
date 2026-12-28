export interface ServiceCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  iconUrl: string;
  displayOrder: number;
  isActive: boolean;
}

export interface CreateServiceCategoryRequest {
  name: string;
  slug: string;
  description: string;
  icon?: File;
  displayOrder: number;
  isActive: boolean;
}

export interface UpdateServiceCategoryRequest {
  id?: string;
  name: string;
  slug: string;
  description: string;
  icon?: File;
  displayOrder: number;
  isActive: boolean;
}
