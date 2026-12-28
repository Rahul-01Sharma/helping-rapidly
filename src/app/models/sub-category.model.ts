export interface SubCategory {
  id: string;
  categoryId: string;
  name: string;
  slug: string;
  description: string;
  iconUrl: string;
  displayOrder: number;
  isActive: boolean;
}

export interface CreateSubCategoryRequest {
  categoryId: string;
  name: string;
  slug: string;
  description: string;
  icon?: File;
  displayOrder: number;
  isActive: boolean;
}

export interface UpdateSubCategoryRequest {
  id?: string;
  categoryId: string;
  name: string;
  slug: string;
  description: string;
  icon?: File;
  displayOrder: number;
  isActive: boolean;
}
