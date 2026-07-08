export interface BingoDrawStatus {
  uuid: string;
  status: string;
}

/** Cartón de bingo — respuesta de la API /bingo-draw */
export interface BingoCard {
  uuid: string;
  letterColor: string;      // hex, ej. "#f6c339"
  numberColor: string;      // hex
  cellColor: string;        // hex
  bgImgUrl?: string;
  freeImgUrl?: string;
  bgPositionX?: number;
  bgPositionY?: number;
  badgeBgColor?: string;    // hex
  badgeTextColor?: string;  // hex
  status?: string;          // nombre del estado
  statusUuid?: string;
  createdDate?: string;
}
