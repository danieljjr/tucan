export interface AuthUser {
  userName: string;
  uuid: string;
  role: string;
  email: string;
  telephone: string;
  status: string;
  name: string;
  coins: number;
  imgUrl?: string;
  token?: string; // no viene con cookie auth
  notificationToken?: string;
}

export interface LoginRequest {
  userName: string;
  password: string;
}