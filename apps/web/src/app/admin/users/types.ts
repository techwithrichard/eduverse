export interface UserRole {
  id: string;
  roleId: string;
  role: { id: string; name: string };
}

export interface UserListItem {
  id: string;
  email: string;
  profile: Record<string, unknown>;
  status: string;
  lastLoginAt: string | null;
  createdAt: string;
  userRoles: UserRole[];
  classesCount: number;
}

export interface UsersResponse {
  nodes: UserListItem[];
  nextCursor: string | null;
  totalCount: number;
}
