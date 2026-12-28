import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { APP_CONFIG } from '../core/config/app.config';
import { API_ENDPOINTS } from '../core/api/api-endpoints';
import { ApiResponse, PaginatedResult } from './user.service';
import { Cluster, ClusterTreeNode, EmployeeClusterAssignment, SaveClusterRequest } from '../models/cluster.model';

@Injectable({ providedIn: 'root' })
export class ClusterService {
  private readonly http = inject(HttpClient);
  private readonly config = inject(APP_CONFIG);

  getAll(pageSize = 1000, pageNumber = 1, filters: Record<string, unknown> = {}): Observable<ApiResponse<PaginatedResult<Cluster>>> {
    return this.http.post<ApiResponse<PaginatedResult<Cluster>>>(
      `${this.config.apiBaseUrl}${API_ENDPOINTS.CLUSTER.GET_ALL}`,
      { pageSize, pageNumber, stringSearch: '', sortColumn: 'name', sortOrder: 'asc', ...filters },
    );
  }

  getTree(): Observable<ApiResponse<ClusterTreeNode[]>> {
    return this.http.get<ApiResponse<ClusterTreeNode[]>>(`${this.config.apiBaseUrl}${API_ENDPOINTS.CLUSTER.TREE}`);
  }

  create(request: SaveClusterRequest): Observable<ApiResponse<Cluster>> {
    return this.http.post<ApiResponse<Cluster>>(`${this.config.apiBaseUrl}${API_ENDPOINTS.CLUSTER.CREATE}`, request);
  }

  update(request: SaveClusterRequest): Observable<ApiResponse<Cluster>> {
    return this.http.put<ApiResponse<Cluster>>(`${this.config.apiBaseUrl}${API_ENDPOINTS.CLUSTER.UPDATE}`, request);
  }

  transferServiceZone(targetClusterId: string, serviceZoneId: string): Observable<ApiResponse<unknown>> {
    return this.http.post<ApiResponse<unknown>>(
      `${this.config.apiBaseUrl}${API_ENDPOINTS.CLUSTER.TRANSFER_SERVICE_ZONE(targetClusterId, serviceZoneId)}`,
      {},
    );
  }

  getEmployeeAssignments(userId: string): Observable<EmployeeClusterAssignment[]> {
    return this.http.get<ApiResponse<EmployeeClusterAssignment[]>>(
      `${this.config.apiBaseUrl}${API_ENDPOINTS.EMPLOYEE_CLUSTER.GET(userId)}`,
    ).pipe(map((response) => response.data ?? []));
  }

  replaceEmployeeAssignments(userId: string, clusterAssignments: EmployeeClusterAssignment[]): Observable<ApiResponse<unknown>> {
    return this.http.put<ApiResponse<unknown>>(
      `${this.config.apiBaseUrl}${API_ENDPOINTS.EMPLOYEE_CLUSTER.REPLACE(userId)}`,
      { userId, clusterAssignments },
    );
  }
}
