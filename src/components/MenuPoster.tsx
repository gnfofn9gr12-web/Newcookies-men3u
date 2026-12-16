import React, { useEffect, useState } from 'react';
import { Phone } from 'lucide-react';
import { DEFAULT_MENU_IMAGE, formatPrice, groupItemsBySection } from '../data/defaultMenu';
import type {
  BrandingFocusTarget,
  MenuItemData,
  MenuSettingsData,
} from '../types/menu';
import { CornerFiligree, DiamondDivider, SectionBanner } from './Ornaments';

interface MenuPosterProps {
  settings: MenuSettingsData;
  items: MenuItemData[];
  resolvedLogoUrl: string;
  resolvedBackgroundUrl: string;
  onSelectItemForEdit: (item: MenuItemData) => void;
  onSelectBrandingTarget: (target: BrandingFocusTarget) => void;
  searchQuery?: string;
}

/**
 * Renders the exact "New Cookies" logo cropped cleanly from the original menu artwork.
 */
export const OriginalCroppedLogo: React.FC<{ sizePx?: number; heightPx?: number }> = ({
  sizePx = 110,
  heightPx,
}) => {
  const height = heightPx ?? Math.max(56, Math.min(180, sizePx * 1.15));

  return (
    <img
      src="/assets/new-cookies-logo.png"
      alt="New Cookies"
      style={{ height: `${height}px` }}
      className="w-auto object-contain select-none pointer-events-none"
    />
  );
};

interface MenuColumnTableProps {
  items: MenuItemData[];
  onSelectItemForEdit: (item: MenuItemData) => void;
  searchQuery?: string;
  showHeader?: boolean;
}

const MenuColumnTable: React.FC<MenuColumnTableProps> = ({
  items,
  onSelectItemForEdit,
  searchQuery,
  showHeader = true,
}) => {
  const normalizedQuery = (searchQuery || '').trim().toLowerCase();

  return (
    <div className="w-full">
      {showHeader && (
        <div className="print-poster-table-head grid grid-cols-[1fr_1px_62px] items-stretch border-b border-[#c89d3c]/70 text-[13px] font-bold text-[#f4dc8a]">
          <span className="text-right pr-2 pb-1">الصنف</span>
          <span className="print-poster-vline w-[1px] bg-[#c89d3c]/55 self-stretch" aria-hidden="true" />
          <span className="text-center pb-1">السعر</span>
        </div>
      )}

      {items.length === 0 ? (
        <p className="text-center text-xs text-[#e8d9be]/50 py-3">لا توجد أصناف</p>
      ) : (
        <ul>
          {items.map((item) => {
            const isMatch =
              normalizedQuery.length > 0 &&
              item.name.toLowerCase().includes(normalizedQuery);
            const isDimmed = normalizedQuery.length > 0 && !isMatch;

            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => onSelectItemForEdit(item)}
                  title={`اضغط لتعديل "${item.name}"`}
                  className={`print-poster-row w-full grid grid-cols-[1fr_1px_62px] items-center transition-colors rounded-sm cursor-pointer hover:bg-[#d4af37]/18 focus-visible:outline-2 focus-visible:outline-[#f6df8f] ${
                    isMatch ? 'bg-[#d4af37]/25' : ''
                  } ${isDimmed ? 'opacity-35' : ''}`}
                >
                  <span className="print-poster-row-text pr-2 pl-1.5 py-[2.5px] text-right text-[12.5px] sm:text-[13px] font-semibold text-[#f7f5f7] leading-snug">
                    {item.name}
                  </span>
                  <span
                    className="print-poster-vline h-full w-[1px] bg-[#c89d3c]/55 self-stretch"
                    aria-hidden="true"
                  />
                  <span className="print-poster-row-text py-[2.5px] text-center text-[12.5px] sm:text-[13px] font-semibold text-[#f7f5f7] tabular-nums">
                    {formatPrice(item.price)}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

export const MenuPoster: React.FC<MenuPosterProps> = ({
  settings,
  items,
  resolvedLogoUrl,
  resolvedBackgroundUrl,
  onSelectItemForEdit,
  onSelectBrandingTarget,
  searchQuery,
}) => {
  const [logoError, setLogoError] = useState(false);
  const [bgError, setBgError] = useState(false);

  useEffect(() => {
    setLogoError(false);
  }, [resolvedLogoUrl]);

  useEffect(() => {
    setBgError(false);
  }, [resolvedBackgroundUrl]);

  const grouped = groupItemsBySection(items);
  const bgSrc = bgError ? DEFAULT_MENU_IMAGE : resolvedBackgroundUrl || DEFAULT_MENU_IMAGE;
  const isDefaultHeroArtwork =
    settings.backgroundMode === 'hero' && bgSrc === DEFAULT_MENU_IMAGE;
  const hasCustomLogo = Boolean(resolvedLogoUrl && !logoError);
  const overlayAlpha = Math.max(0, Math.min(0.9, settings.overlayOpacity / 100));
  const maxColRows = Math.max(
    grouped.easternRight.length,
    grouped.easternMiddle.length + grouped.easternMixed.length + 2,
    grouped.western.length + grouped.tortes.length + 3
  );
  const printZoom =
    maxColRows > 44 ? Math.max(0.62, 920 / (215 + maxColRows * 15)).toFixed(3) : '1';

  return (
    <section
      id="menu-poster-export"
      data-testid="menu-poster"
      dir="rtl"
      style={{ '--print-zoom': printZoom } as React.CSSProperties}
      className="print-menu-poster relative w-full max-w-[960px] mx-auto overflow-hidden rounded-sm bg-[#1d0919] text-[#fdf7ea] shadow-[0_24px_80px_rgba(0,0,0,0.75)] border-2 border-[#c89d3c]"
    >
      {/* Full Background Mode Image (hidden in ink-friendly print mode) */}
      {settings.backgroundMode === 'full' && (
        <div className="print-poster-bg-hide absolute inset-0 pointer-events-none">
          <img
            src={bgSrc}
            alt="خلفية المنيو"
            referrerPolicy="no-referrer"
            onError={() => setBgError(true)}
            className="w-full h-full object-cover object-center"
          />
          <div
            className="absolute inset-0"
            style={{
              background: `linear-gradient(to bottom, rgba(29,9,25,${Math.max(
                0.35,
                overlayAlpha * 0.85
              )}) 0%, rgba(29,9,25,${Math.max(0.55, overlayAlpha)}) 22%, rgba(22,7,19,${Math.max(
                0.75,
                overlayAlpha + 0.15
              )}) 100%)`,
            }}
          />
        </div>
      )}

      {/* Hero Mode Image (screen/PNG uses crisp pre-cropped 92KB banner; hidden in ink-friendly print mode) */}
      {settings.backgroundMode === 'hero' && (
        <div
          className={`print-poster-hero print-poster-bg-hide absolute top-0 left-0 right-0 pointer-events-none overflow-hidden ${
            isDefaultHeroArtwork ? 'aspect-[1752/415]' : 'h-[145px] sm:h-[225px]'
          }`}
        >
          <img
            src={isDefaultHeroArtwork ? '/assets/menu-hero-banner.jpg' : bgSrc}
            alt="صورة حلويات كوكيز"
            referrerPolicy="no-referrer"
            onError={() => setBgError(true)}
            className="w-full h-full object-cover object-top"
          />

          {isDefaultHeroArtwork ? (
            <>
              {/* Top center fade behind editable title text so baked-in title never peeks through */}
              <div
                className="absolute top-0 left-[14%] right-[14%] h-[27%]"
                style={{
                  background:
                    'radial-gradient(ellipse 52% 95% at 50% 34%, #1d0919 0%, #1d0919 64%, rgba(29,9,25,0.65) 82%, rgba(29,9,25,0) 100%)',
                }}
              />
              {/* Bottom blend from pastry hero into deep burgundy menu canvas */}
              <div
                className="absolute inset-x-0 bottom-0 h-[26%]"
                style={{
                  background:
                    'linear-gradient(to bottom, rgba(29,9,25,0) 0%, rgba(29,9,25,0.65) 60%, #1d0919 100%)',
                }}
              />
              {/* Side fade so outer frame edges match SVG corner filigree cleanly */}
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(to right, #1d0919 0%, rgba(29,9,25,0) 6%, rgba(29,9,25,0) 94%, #1d0919 100%)',
                }}
              />
              {/* Cover baked-in center logo ONLY when a custom logo replaces it */}
              {hasCustomLogo && (
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      'radial-gradient(ellipse 22% 68% at 50% 62%, #1d0919 0%, #1d0919 64%, rgba(29,9,25,0) 100%)',
                  }}
                />
              )}
            </>
          ) : (
            <div
              className="absolute inset-0"
              style={{
                background: `linear-gradient(to bottom, rgba(29,9,25,${Math.min(
                  0.7,
                  overlayAlpha * 0.85
                )}) 0%, rgba(29,9,25,0.22) 45%, rgba(29,9,25,0.92) 86%, #1d0919 100%)`,
              }}
            />
          )}
        </div>
      )}

      {/* Inner Gold Frame & Corner Filigree */}
      <div className="print-poster-frame relative z-10 m-2 sm:m-3 border border-[#c89d3c]/70 px-3 pt-1 pb-3 sm:px-5 sm:pt-1.5 sm:pb-4">
        <span className={isDefaultHeroArtwork ? 'hidden print:block' : ''}>
          <CornerFiligree position="top-right" />
          <CornerFiligree position="top-left" />
        </span>
        <CornerFiligree position="bottom-right" />
        <CornerFiligree position="bottom-left" />

        {/* Header Title & Centered Brand Logo */}
        <header
          className={`print-poster-header relative flex flex-col items-center justify-start text-center ${
            isDefaultHeroArtwork
              ? 'h-[78px] sm:h-[188px] pb-0.5'
              : 'min-h-[120px] sm:min-h-[175px] pb-3'
          }`}
        >
          <button
            type="button"
            onClick={() => onSelectBrandingTarget('title')}
            title="اضغط لتعديل العنوان الرئيسي"
            className="rounded-md px-3 py-0 sm:py-0.5 -mt-0.5 sm:mt-0 hover:bg-[#d4af37]/15 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f6df8f]"
          >
            <h1 className="print-poster-title font-amiri text-[12px] sm:text-[28px] font-bold text-[#f4dc8a] drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)] leading-tight">
              {settings.title}
            </h1>
          </button>

          {/* Logo Slot */}
          <div className="flex-1 w-full flex items-center justify-center">
            {hasCustomLogo ? (
              <button
                type="button"
                onClick={() => onSelectBrandingTarget('logo')}
                title="اضغط لتغيير اللوجو"
                className="rounded-lg p-1 hover:bg-white/10 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f6df8f]"
              >
                <img
                  src={resolvedLogoUrl}
                  alt={settings.brandMainText || 'شعار المحل'}
                  referrerPolicy="no-referrer"
                  onError={() => setLogoError(true)}
                  style={{ height: `${settings.logoSize}px` }}
                  className="print-poster-logo w-auto max-w-[260px] object-contain drop-shadow-[0_4px_14px_rgba(0,0,0,0.85)]"
                />
              </button>
            ) : isDefaultHeroArtwork ? (
              /* Screen: transparent hit target over baked-in hero logo; Print: crisp visible emblem image */
              <button
                type="button"
                onClick={() => onSelectBrandingTarget('logo')}
                aria-label="تعديل الشعار"
                title="اضغط لتغيير اللوجو"
                className="w-[34%] h-[88%] print:w-auto print:h-auto rounded-xl hover:ring-2 hover:ring-[#f4dc8a]/60 transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f6df8f]"
              >
                <span className="hidden print:inline-flex items-center justify-center rounded-2xl border border-[#b5892e] bg-[#240a20] px-2.5 py-0.5 shadow-sm">
                  <img
                    src="/assets/new-cookies-logo.png"
                    alt="New Cookies"
                    className="print-poster-logo h-[58px] w-auto object-contain"
                  />
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onSelectBrandingTarget('logo')}
                aria-label="تعديل الشعار"
                title="اضغط لتغيير اللوجو"
                className="rounded-xl p-1 hover:ring-2 hover:ring-[#f4dc8a]/60 transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f6df8f]"
              >
                <span className="print:inline-flex print:items-center print:justify-center print:rounded-2xl print:border print:border-[#b5892e] print:bg-[#240a20] print:px-2.5 print:py-0.5">
                  <OriginalCroppedLogo sizePx={settings.logoSize} />
                </span>
              </button>
            )}
          </div>
        </header>

        {/* Three-Column Stepped Menu Body (RTL: Right -> Middle -> Left) */}
        <div className="print-poster-grid grid grid-cols-1 md:grid-cols-3 gap-3 items-stretch mt-1">
          {/* Column 1 (Right): حلويات شرقية */}
          <div className="print-poster-col rounded-sm border border-[#c89d3c]/65 bg-[#1b0818]/84 px-2.5 py-2 flex flex-col">
            <SectionBanner
              title={settings.sectionTitles.easternRight}
              onClick={() => onSelectBrandingTarget('section_easternRight')}
            />
            <MenuColumnTable
              items={grouped.easternRight}
              onSelectItemForEdit={onSelectItemForEdit}
              searchQuery={searchQuery}
            />
          </div>

          {/* Column 2 (Middle - stepped slightly lower under New Cookies logo): حلويات شرقية + كيلو مشكل */}
          <div className="print-poster-col print-poster-col-mid md:mt-5 rounded-sm border border-[#c89d3c]/65 bg-[#1b0818]/84 px-2.5 py-2 flex flex-col">
            <SectionBanner
              title={settings.sectionTitles.easternMiddle}
              onClick={() => onSelectBrandingTarget('section_easternMiddle')}
            />
            <MenuColumnTable
              items={grouped.easternMiddle}
              onSelectItemForEdit={onSelectItemForEdit}
              searchQuery={searchQuery}
            />

            <DiamondDivider />

            {settings.sectionTitles.easternMixed &&
              settings.sectionTitles.easternMixed !== 'كيلو مشكل' && (
                <SectionBanner
                  title={settings.sectionTitles.easternMixed}
                  onClick={() => onSelectBrandingTarget('section_easternMixed')}
                />
              )}

            <MenuColumnTable
              items={grouped.easternMixed}
              onSelectItemForEdit={onSelectItemForEdit}
              searchQuery={searchQuery}
              showHeader={false}
            />
          </div>

          {/* Column 3 (Left): حلويات غربية + تورت */}
          <div className="print-poster-col print-poster-col-left rounded-sm border border-[#c89d3c]/65 bg-[#1b0818]/84 px-2.5 py-2 flex flex-col gap-3">
            <div>
              <SectionBanner
                title={settings.sectionTitles.western}
                onClick={() => onSelectBrandingTarget('section_western')}
              />
              <MenuColumnTable
                items={grouped.western}
                onSelectItemForEdit={onSelectItemForEdit}
                searchQuery={searchQuery}
              />
            </div>

            <div>
              <SectionBanner
                title={settings.sectionTitles.tortes}
                onClick={() => onSelectBrandingTarget('section_tortes')}
              />
              <MenuColumnTable
                items={grouped.tortes}
                onSelectItemForEdit={onSelectItemForEdit}
                searchQuery={searchQuery}
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <footer className="print-poster-footer mt-3.5 pt-2.5 flex flex-col items-center justify-center text-center gap-0.5">
          {settings.footerText && (
            <button
              type="button"
              onClick={() => onSelectBrandingTarget('footer')}
              title="اضغط لتعديل نص الفوتر"
              className="rounded px-2 py-0.5 hover:bg-[#d4af37]/15 transition-colors cursor-pointer"
            >
              <p
                className="print-poster-footer-text font-brand-serif italic text-base sm:text-lg text-[#f4dc8a] tracking-wide"
                dir="ltr"
              >
                {settings.footerText}
              </p>
            </button>
          )}
          {settings.phone && (
            <button
              type="button"
              onClick={() => onSelectBrandingTarget('phone')}
              title="اضغط لتعديل رقم الهاتف"
              className="print-poster-footer-text inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-base sm:text-lg font-bold text-[#f4dc8a] tabular-nums hover:bg-[#d4af37]/15 transition-colors cursor-pointer"
              dir="ltr"
            >
              <Phone className="print-poster-footer-icon w-4 h-4 text-[#f4dc8a]" aria-hidden="true" />
              <span>{settings.phone}</span>
            </button>
          )}
        </footer>
      </div>
    </section>
  );
};
