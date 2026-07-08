import { createFeatureSelector, createSelector } from '@ngrx/store';
import { AuthState } from './auth.reducer';

const selectAuthState = createFeatureSelector<AuthState>('auth');

export const selectCurrentUser     = createSelector(selectAuthState, s => s.user);
export const selectIsAuthenticated = createSelector(selectCurrentUser, u => !!u);
export const selectUserRoleUuid    = createSelector(selectCurrentUser, u => u?.role ?? '');
export const selectUserCoins       = createSelector(selectCurrentUser, u => u?.coins ?? 0);
