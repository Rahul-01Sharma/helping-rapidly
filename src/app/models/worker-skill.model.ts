export interface WorkerSkill {
  id: string;
  name: string;
  serviceCategoryId: string;
  serviceCategoryName: string;
}

export interface CreateWorkerSkillRequest {
  name: string;
  serviceCategoryId: string;
}

export interface UpdateWorkerSkillRequest {
  id: string;
  name: string;
  serviceCategoryId: string;
}

export interface WorkerSkillFilters {
  stringSearch?: string;
  name?: string;
  serviceCategory?: string;
}
