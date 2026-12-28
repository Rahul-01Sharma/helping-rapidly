import { Injectable } from '@angular/core';
import { BaseCrudService } from '../core/api/base-crud.service';
import { API_ENDPOINTS } from '../core/api/api-endpoints';

export interface UserApiDto {
  id: string;
  userName: string;
  email: string;
  phoneNumber: string;
  firstName: string;
  lastName: string;
  isActive: boolean;
  imageURL?: string;
  createdAt: string;
  updatedAt: string;
}

@Injectable({ providedIn: 'root' })
export class UserApiService extends BaseCrudService<UserApiDto> {
  protected endpoints = {
    getAll: API_ENDPOINTS.USER.GET_ALL,
    create: API_ENDPOINTS.USER.REGISTER,
    update: (id: string) => API_ENDPOINTS.USER.UPDATE(id),
    getById: (id: string) => API_ENDPOINTS.USER.GET_BY_ID(id),
    delete: (id: string) => API_ENDPOINTS.USER.DELETE(id),
  };

  async forgotPassword(email: string): Promise<any> {
    return this.http.postData(API_ENDPOINTS.USER.FORGOT_PASSWORD, { email });
  }

  async resetPassword(email: string, token: string, newPassword: string): Promise<any> {
    return this.http.postData(API_ENDPOINTS.USER.RESET_PASSWORD, { email, token, newPassword });
  }
}
