export interface BannerDevice {
  uuid: string;
  device: string; // 'desktop' | 'tablet' | 'mobile'
}

export interface Banner {
  uuid: string;
  btnText: string;
  btnUrl: string;
  imgUrl: string;
  deviceUuid: string;
  device?: string;   // nombre del device devuelto por el API en el listado
  expDate: string;
  title?: string;
  subTitle?: string;
  description?: string;
  seconds?: number;
  createdBy?: number;
  createdDate?: string;
}
