export interface Raffle {
  uuid: string;
  name: string;
  cost: number;
  qty: number;
  date: string;
  status?: string;
  statusUuid?: string;
  comission?: number;
  type?:     string;   // UUID del tipo (viene de get-raffles-by-type)
  typeName?: string;   // nombre legible del tipo (ej. "Semanal")
  typeUuid?: string;   // UUID (para el formulario)
  changeAmount?: number;
  minTime?: number;
  recurrence?: boolean;
  imgUrl?: string;
  boosting?: BoostingEntry[];
  prize?: ApiPrizeEntry[];
  bingoDrawUuid?: string;
}

export interface CreateRaffleRequest {
  name: string;
  prize: string;
  cost: number;
  qty: number;
  date: string;
  statusUuid: string;
  comission?: number;
  typeUuid?: string;
  changeAmount?: number;
  minTime?: number;
  recurrence?: string;
  boosting?: boolean;
}

export interface UpdateRaffleRequest extends CreateRaffleRequest {
  uuid: string;
}

export interface RaffleStatus {
  uuid: string;
  status: string;
}

/** Payload de /raffle/update-state (iniciar / pausar / cerrar desde la consola) */
export interface UpdateRaffleStateRequest {
  status: string;          // UUID del status destino
  raffleUuid: string;
  winningTypeUuid?: string;
}

export interface WinningType {
  uuid: string;
  winningtype: string;
}

export interface RaffleType {
  uuid: string;
  type: string;
}

export interface PrizeEntry {
  winningTypeUuid: string;
  prize: string;
}

/** Formato que devuelve el backend en el listado de sorteos */
export interface ApiPrizeEntry {
  prize: string;
  order: number;
  type: string;   // UUID o nombre del winning type (el EP devuelve UUID)
  id?: number;    // id del registro del premio (lo usa enter-ball-number)
}

/** Payload de /raffle/enter-ball-number y /raffle/remove-ball-number */
export interface BallNumberRequest {
  number: string;
  prizeId?: number;
  raffleUuid: string;
}

export interface BoostingEntry {
  percentage: number;
  qty: number;
}

// ── Assign bingo ──────────────────────────────────────────────────────────────

export interface AssignBingoDraw {
  raffleUuid: string;
  qty: number;
  amount: number;
}

export interface AssignBingoRequest {
  customerUuid: string;
  bingoRaffles: AssignBingoDraw[];
}
