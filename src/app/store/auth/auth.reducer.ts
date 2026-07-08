import { createReducer, on } from '@ngrx/store';
import { AuthUser } from 'src/app/models/auth.models';
import { AuthActions } from './auth.actions';

export interface AuthState {
  user: AuthUser | null;
}

const initialState: AuthState = { user: null };

export const authReducer = createReducer(
  initialState,
  on(AuthActions.setUser,   (_, { user }) => ({ user })),
  on(AuthActions.clearUser, ()            => ({ user: null })),
);
