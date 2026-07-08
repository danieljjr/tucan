import { createActionGroup, emptyProps, props } from '@ngrx/store';
import { Role, UserStatus } from 'src/app/models/user.models';
import { RaffleStatus, WinningType, RaffleType } from 'src/app/models/raffle.models';
import { BingoDrawStatus } from 'src/app/models/bingo-card.models';
import { BannerDevice } from 'src/app/models/banner.models';

export const MetadataActions = createActionGroup({
  source: 'Metadata',
  events: {
    'Load': emptyProps(),
    'Load Success': props<{
      userRoles:      Role[];
      userStatuses:   UserStatus[];
      raffleStatuses: RaffleStatus[];
      winningTypes:   WinningType[];
      raffleTypes:    RaffleType[];
      bingoStatuses:  BingoDrawStatus[];
      devices:        BannerDevice[];
    }>(),
    'Load Failure': props<{ error: string }>(),
    'Clear':        emptyProps(),
  },
});
