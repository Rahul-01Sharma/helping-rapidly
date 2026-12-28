export enum ClusterType {
  Headquarter = 0,
  Cluster = 1,
  SubCluster = 2,
}

export const CLUSTER_TYPE_LABELS: Record<ClusterType, string> = {
  [ClusterType.Headquarter]: 'Headquarter',
  [ClusterType.Cluster]: 'Cluster',
  [ClusterType.SubCluster]: 'Sub-cluster',
};

export interface Cluster {
  id: string;
  name: string;
  clusterType: ClusterType;
  parentClusterId?: string | null;
  parentClusterName?: string | null;
  serviceZoneIds: string[];
  serviceZoneNames: string[];
  isActive: boolean;
}

export interface ClusterTreeNode extends Cluster {
  children: ClusterTreeNode[];
}

export interface EmployeeClusterAssignment {
  clusterId: string;
  clusterName?: string;
  clusterType?: string;
  isPrimary: boolean;
  includeDescendants: boolean;
  effectiveFrom?: string;
  effectiveTo?: string | null;
  isActive?: boolean;
}

export interface SaveClusterRequest {
  id?: string;
  name: string;
  clusterType: ClusterType;
  parentClusterId?: string | null;
  serviceZoneIds: string[];
  isActive: boolean;
}
