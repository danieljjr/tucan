export interface AdminUser {
  uuid: string;
  name: string;
  userName: string;
  email: string;
  telephone: string;
  role: string;
  roleUuid?: string;
  status?: string;
  statusUuid?: string;
  stateId?: number;
  coins: number;
}

export interface CreateUserRequest {
  userName: string;
  password: string;
  roleUuid: string;
  email: string;
  telephone: string;
  statusUuid: string;
  name: string;
  coins: number;
}

export interface UpdateUserRequest extends CreateUserRequest {
  uuid: string;
}

export interface Role {
  uuid: string;
  role: string;
}

export interface UserStatus {
  uuid: string;
  status: string;
}
