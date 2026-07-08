import { ActionReducerMap } from '@ngrx/store';
import { AuthState, authReducer } from './auth/auth.reducer';
import { MetadataState, metadataReducer } from './metadata/metadata.reducer';

export interface AppState {
  auth:     AuthState;
  metadata: MetadataState;
}

export const appReducers: ActionReducerMap<AppState> = {
  auth:     authReducer,
  metadata: metadataReducer,
};
