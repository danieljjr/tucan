import { createReducer, on } from '@ngrx/store';
import { Role, UserStatus } from 'src/app/models/user.models';
import { RaffleStatus, WinningType, RaffleType } from 'src/app/models/raffle.models';
import { BingoDrawStatus } from 'src/app/models/bingo-card.models';
import { BannerDevice } from 'src/app/models/banner.models';
import { MetadataActions } from './metadata.actions';

export interface MetadataState {
  userRoles:      Role[];
  userStatuses:   UserStatus[];
  raffleStatuses: RaffleStatus[];
  winningTypes:   WinningType[];
  raffleTypes:    RaffleType[];
  bingoStatuses:  BingoDrawStatus[];
  devices:        BannerDevice[];
  loaded:  boolean;
  loading: boolean;
  error:   string | null;
}

const initialState: MetadataState = {
  userRoles:      [],
  userStatuses:   [],
  raffleStatuses: [],
  winningTypes:   [],
  raffleTypes:    [],
  bingoStatuses:  [],
  devices:        [],
  loaded:  false,
  loading: false,
  error:   null,
};

export const metadataReducer = createReducer(
  initialState,
  on(MetadataActions.load,
    (state) => ({ ...state, loading: true, error: null })),
  on(MetadataActions.loadSuccess,
    (_, data) => ({ ...data, loaded: true, loading: false, error: null })),
  on(MetadataActions.loadFailure,
    (state, { error }) => ({ ...state, loading: false, error })),
  on(MetadataActions.clear,
    () => initialState),
);
