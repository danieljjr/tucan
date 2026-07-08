import { createActionGroup, emptyProps, props } from '@ngrx/store';
import { AuthUser } from 'src/app/models/auth.models';

export const AuthActions = createActionGroup({
  source: 'Auth',
  events: {
    'Set User':   props<{ user: AuthUser }>(),
    'Clear User': emptyProps(),
  },
});
