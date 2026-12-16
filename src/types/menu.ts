export type MenuSectionKey =
  | 'easternRight'
  | 'easternMiddle'
  | 'easternMixed'
  | 'western'
  | 'tortes';

export interface SectionTitles {
  easternRight: string;
  easternMiddle: string;
  easternMixed: string;
  western: string;
  tortes: string;
}

export type BackgroundMode = 'hero' | 'full';

export interface MenuSettingsData {
  title: string;
  brandTopScript: string;
  brandMainText: string;
  footerText: string;
  phone: string;
  logoUrl: string;
  logoSize: number;
  backgroundUrl: string;
  backgroundMode: BackgroundMode;
  overlayOpacity: number;
  sectionTitles: SectionTitles;
}

export interface MenuItemData {
  id: string;
  name: string;
  price: number;
  section: MenuSectionKey;
  sortOrder: number;
}

export interface SectionMeta {
  key: MenuSectionKey;
  label: string;
  column: 'right' | 'middle' | 'left';
}

export type BrandingFocusTarget =
  | 'logo'
  | 'background'
  | 'title'
  | 'footer'
  | 'phone'
  | 'section_easternRight'
  | 'section_easternMiddle'
  | 'section_easternMixed'
  | 'section_western'
  | 'section_tortes';

export interface EditSelectionRequest {
  item: MenuItemData;
  nonce: number;
}

export interface BrandingFocusRequest {
  target: BrandingFocusTarget;
  nonce: number;
}
