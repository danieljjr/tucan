import { createFeatureSelector, createSelector } from '@ngrx/store';
import { MetadataState } from './metadata.reducer';

const selectMeta = createFeatureSelector<MetadataState>('metadata');

// ── Estado general ─────────────────────────────────────
export const selectMetadataLoaded  = createSelector(selectMeta, s => s.loaded);
export const selectMetadataLoading = createSelector(selectMeta, s => s.loading);
export const selectMetadataError   = createSelector(selectMeta, s => s.error);

// ── Listas ─────────────────────────────────────────────
export const selectUserRoles      = createSelector(selectMeta, s => s.userRoles);
export const selectUserStatuses   = createSelector(selectMeta, s => s.userStatuses);
export const selectRaffleStatuses = createSelector(selectMeta, s => s.raffleStatuses);
export const selectWinningTypes   = createSelector(selectMeta, s => s.winningTypes);
export const selectRaffleTypes    = createSelector(selectMeta, s => s.raffleTypes);
export const selectBingoStatuses  = createSelector(selectMeta, s => s.bingoStatuses);
export const selectDevices        = createSelector(selectMeta, s => s.devices);

// ── Lookup por UUID → nombre ───────────────────────────
export const selectRoleNameByUuid = (uuid: string) =>
  createSelector(selectUserRoles, roles =>
    roles.find(r => r.uuid === uuid)?.role?.toLowerCase() ?? ''
  );

export const selectUserStatusNameByUuid = (uuid: string) =>
  createSelector(selectUserStatuses, statuses =>
    statuses.find(s => s.uuid === uuid)?.status ?? ''
  );

export const selectRaffleStatusNameByUuid = (uuid: string) =>
  createSelector(selectRaffleStatuses, statuses =>
    statuses.find(s => s.uuid === uuid)?.status ?? ''
  );

export const selectDeviceNameByUuid = (uuid: string) =>
  createSelector(selectDevices, devices =>
    devices.find(d => d.uuid === uuid)?.device?.toLowerCase() ?? ''
  );
