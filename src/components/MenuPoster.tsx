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
 * Renders the clean transparent "New Cookies" logo extracted from the original menu artwork.
 */
export const OriginalCroppedLogo: React.FC<{
  sizePx?: number;
  heightPx?: number;
  className?: string;
}> = ({ sizePx = 110, heightPx, className = '' }) => {
  const style =
    heightPx !== undefined
      ? { height: `${heightPx}px` }
      : className
        ? undefined
        : { height: `${Math.max(56, Math.min(180, sizePx * 1.15))}px` };

  return (
    <img
      src="/assets/new-cookies-logo.png"
      alt="New Cookies"
      style={style}
      className={`w-auto object-contain select-none pointer-events-none ${className}`}
    />
  );
};

interface MenuColumnTableProps {
  items: MenuItemData[];
  onSelectItemForEdit: (item: MenuItemData) => void;
  searchQuery?: string;
  showHeader?: boolean;
  isLightTheme?: boolean;
}

const MenuColumnTable: React.FC<MenuColumnTableProps> = ({
  items,
  onSelectItemForEdit,
  searchQuery,
  showHeader = true,
  isLightTheme = false,
}) => {
  const normalizedQuery = (searchQuery || '').trim().toLowerCase();

  return (
    <div className="w-full">
      {showHeader && (
        <div
          className={`print-poster-table-head grid grid-cols-[1fr_1px_62px] items-stretch border-b text-[13px] font-bold ${
            isLightTheme
              ? 'border-[#b99144]/80 text-[#241309]'
              : 'border-[#c89d3c]/70 text-[#f4dc8a]'
          }`}
        >
          <span className="text-right pr-2 pb-1">الصنف</span>
          <span
            className={`print-poster-vline w-[1px] self-stretch ${
              isLightTheme ? 'bg-[#b99144]/65' : 'bg-[#c89d3c]/55'
            }`}
            aria-hidden="true"
          />
          <span className="text-center pb-1">السعر</span>
        </div>
      )}

      {items.length === 0 ? (
        <p
          className={`text-center text-xs py-3 ${
            isLightTheme ? 'text-[#241309]/55' : 'text-[#e8d9be]/50'
          }`}
        >
          لا توجد أصناف
        </p>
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
                  className={`print-poster-row w-full grid grid-cols-[1fr_1px_62px] items-center transition-colors rounded-sm cursor-pointer focus-visible:outline-2 focus-visible:outline-[#c89d3c] ${
                    isLightTheme ? 'hover:bg-[#b99144]/12' : 'hover:bg-[#d4af37]/18'
                  } ${
                    isMatch
                      ? isLightTheme
                        ? 'bg-[#c89d3c]/25'
                        : 'bg-[#d4af37]/25'
                      : ''
                  } ${isDimmed ? 'opacity-35' : ''}`}
                >
                  <span
                    className={`print-poster-row-text pr-2 pl-1.5 py-[2.5px] text-right text-[12.5px] sm:text-[13px] font-semibold leading-snug ${
                      isLightTheme ? 'text-[#241309]' : 'text-[#f7f5f7]'
                    }`}
                  >
                    {item.name}
                  </span>
                  <span
                    className={`print-poster-vline h-full w-[1px] self-stretch ${
                      isLightTheme ? 'bg-[#b99144]/65' : 'bg-[#c89d3c]/55'
                    }`}
                    aria-hidden="true"
                  />
                  <span
                    className={`print-poster-row-text py-[2.5px] text-center text-[12.5px] sm:text-[13px] font-bold tabular-nums ${
                      isLightTheme ? 'text-[#241309]' : 'text-[#f7f5f7] font-semibold'
                    }`}
                  >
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
  const isLightDefaultPoster =
    settings.backgroundMode === 'hero' && bgSrc === DEFAULT_MENU_IMAGE;
  const hasCustomHeroImage =
    settings.backgroundMode === 'hero' && bgSrc !== DEFAULT_MENU_IMAGE;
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
      className={`print-menu-poster relative w-full max-w-[960px] mx-auto overflow-hidden rounded-sm shadow-[0_24px_80px_rgba(0,0,0,0.75)] border-2 ${
        isLightDefaultPoster
          ? 'print-theme-light border-[#b99144] bg-[#f8f2e2] text-[#241309]'
          : 'border-[#c89d3c] bg-[#1d0919] text-[#fdf7ea]'
      }`}
    >
      {/* Full Background Mode Image */}
      {settings.backgroundMode === 'full' && (
        <div className="absolute inset-0 pointer-events-none">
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

      {/* Custom Uploaded Hero Image Mode */}
      {hasCustomHeroImage && (
        <div className="print-poster-hero absolute top-0 left-0 right-0 pointer-events-none overflow-hidden h-[145px] sm:h-[225px]">
          <img
            src={bgSrc}
            alt="صورة حلويات كوكيز"
            referrerPolicy="no-referrer"
            onError={() => setBgError(true)}
            className="w-full h-full object-cover object-top"
          />
          <div
            className="print:hidden absolute inset-0"
            style={{
              background: `linear-gradient(to bottom, rgba(29,9,25,${Math.min(
                0.7,
                overlayAlpha * 0.85
              )}) 0%, rgba(29,9,25,0.22) 45%, rgba(29,9,25,0.92) 86%, #1d0919 100%)`,
            }}
          />
        </div>
      )}

      {/* Inner Gold Frame & Corner Filigree Ornaments */}
      <div
        className={`print-poster-frame relative z-10 border ${
          isLightDefaultPoster
            ? 'm-1.5 sm:m-2.5 border-[#b99144]/85 bg-[#f8f2e2] p-0'
            : 'm-2 sm:m-3 border-[#c89d3c]/75 px-3 pt-2.5 pb-3 sm:px-5 sm:pt-3 sm:pb-4'
        }`}
      >
        {!isLightDefaultPoster && (
          <>
            <CornerFiligree position="top-right" />
            <CornerFiligree position="top-left" />
          </>
        )}
        <CornerFiligree position="bottom-right" />
        <CornerFiligree position="bottom-left" />

        {/* Header Title & Centered Brand Logo */}
        {isLightDefaultPoster ? (
          <header className="print-poster-header print-poster-hero-wrap relative w-full overflow-hidden">
            <img
              src="/assets/menu-hero-banner.jpg"
              alt="حلويات وشعار حلواني كوكيز"
              className="print-poster-hero-img w-full h-auto block select-none"
            />

            {/* Editable Title centered cleanly inside the top gold swallowtail ribbon */}
            <button
              type="button"
              onClick={() => onSelectBrandingTarget('title')}
              title="اضغط لتعديل العنوان الرئيسي"
              className="print-poster-title-slot absolute top-[0.8%] left-[25%] right-[25%] h-[21%] flex items-center justify-center rounded-md px-2 hover:bg-[#b99144]/15 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#b99144]"
            >
              <h1 className="print-poster-title font-amiri text-[12px] sm:text-[22px] md:text-[26px] font-bold leading-none text-[#231207] whitespace-nowrap">
                {settings.title}
              </h1>
            </button>

            {/* Interactive Logo Hitbox / Custom Logo Replacement */}
            <button
              type="button"
              onClick={() => onSelectBrandingTarget('logo')}
              aria-label="تعديل الشعار"
              title="اضغط لتغيير اللوجو"
              className={`print-poster-logo-slot absolute top-[23%] bottom-[1%] left-[34.5%] right-[34.5%] flex items-center justify-center rounded-2xl transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[#b99144] ${
                hasCustomLogo ? '' : 'hover:bg-[#b99144]/10'
              }`}
            >
              {hasCustomLogo ? (
                <div
                  className="w-full h-full flex items-center justify-center rounded-2xl p-1.5"
                  style={{
                    background:
                      'radial-gradient(ellipse 68% 66% at 50% 52%, #fbf4e4 62%, rgba(251,244,228,0) 100%)',
                  }}
                >
                  <img
                    src={resolvedLogoUrl}
                    alt={settings.brandMainText || 'شعار المحل'}
                    referrerPolicy="no-referrer"
                    onError={() => setLogoError(true)}
                    style={{ maxHeight: `${Math.min(130, settings.logoSize)}px` }}
                    className="print-poster-logo max-h-[82%] w-auto max-w-[90%] object-contain"
                  />
                </div>
              ) : null}
            </button>
          </header>
        ) : (
          <header className="print-poster-header relative flex flex-col items-center justify-center text-center min-h-[120px] sm:min-h-[175px] pb-3 gap-1.5">
            <button
              type="button"
              onClick={() => onSelectBrandingTarget('title')}
              title="اضغط لتعديل العنوان الرئيسي"
              className="rounded-md px-3 py-0.5 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#c89d3c] hover:bg-[#d4af37]/15"
            >
              <h1 className="print-poster-title font-amiri text-[20px] sm:text-[28px] font-bold leading-tight text-[#f4dc8a] drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)] print:drop-shadow-none">
                {settings.title}
              </h1>
            </button>

            <div className="w-full flex items-center justify-center">
              {hasCustomLogo ? (
                <button
                  type="button"
                  onClick={() => onSelectBrandingTarget('logo')}
                  title="اضغط لتغيير اللوجو"
                  className="rounded-lg p-1 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#c89d3c] hover:bg-white/10"
                >
                  <img
                    src={resolvedLogoUrl}
                    alt={settings.brandMainText || 'شعار المحل'}
                    referrerPolicy="no-referrer"
                    onError={() => setLogoError(true)}
                    style={{ height: `${settings.logoSize}px` }}
                    className="print-poster-logo w-auto max-w-[260px] object-contain"
                  />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onSelectBrandingTarget('logo')}
                  aria-label="تعديل الشعار"
                  title="اضغط لتغيير اللوجو"
                  className="rounded-xl px-2 py-0.5 transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[#c89d3c] hover:ring-2 hover:ring-[#f4dc8a]/60"
                >
                  <OriginalCroppedLogo className="print-poster-logo h-[84px] sm:h-[112px]" />
                </button>
              )}
            </div>
          </header>
        )}

        {/* Three-Column Stepped Menu Body (RTL: Right -> Middle -> Left) */}
        <div
          className={
            isLightDefaultPoster ? 'px-2.5 pb-2.5 sm:px-5 sm:pb-4 pt-0' : 'pt-0'
          }
        >
          <div className="print-poster-grid grid grid-cols-1 md:grid-cols-3 gap-2.5 sm:gap-3 items-stretch mt-1">
            {/* Column 1 (Right): حلويات شرقية */}
            <div
              className={`print-poster-col rounded-sm border px-2.5 py-2 flex flex-col ${
                isLightDefaultPoster
                  ? 'md:mt-0 border-[#b99144]/85 bg-[#fbf7ec] shadow-[0_2px_10px_rgba(95,62,14,0.06)]'
                  : 'border-[#c89d3c]/65 bg-[#1b0818]/84'
              }`}
            >
              <SectionBanner
                title={settings.sectionTitles.easternRight}
                onClick={() => onSelectBrandingTarget('section_easternRight')}
                isLightTheme={isLightDefaultPoster}
              />
              <MenuColumnTable
                items={grouped.easternRight}
                onSelectItemForEdit={onSelectItemForEdit}
                searchQuery={searchQuery}
                isLightTheme={isLightDefaultPoster}
              />
            </div>

            {/* Column 2 (Middle - stepped slightly lower cleanly beneath New Cookies): حلويات شرقية + كيلو مشكل */}
            <div
              className={`print-poster-col print-poster-col-mid rounded-sm border px-2.5 py-2 flex flex-col ${
                isLightDefaultPoster
                  ? 'md:mt-2 border-[#b99144]/85 bg-[#fbf7ec] shadow-[0_2px_10px_rgba(95,62,14,0.06)]'
                  : 'md:mt-4 border-[#c89d3c]/65 bg-[#1b0818]/84'
              }`}
            >
              <SectionBanner
                title={settings.sectionTitles.easternMiddle}
                onClick={() => onSelectBrandingTarget('section_easternMiddle')}
                isLightTheme={isLightDefaultPoster}
              />
              <MenuColumnTable
                items={grouped.easternMiddle}
                onSelectItemForEdit={onSelectItemForEdit}
                searchQuery={searchQuery}
                isLightTheme={isLightDefaultPoster}
              />

              <DiamondDivider isLightTheme={isLightDefaultPoster} />

              {settings.sectionTitles.easternMixed &&
                settings.sectionTitles.easternMixed !== 'كيلو مشكل' && (
                  <SectionBanner
                    title={settings.sectionTitles.easternMixed}
                    onClick={() => onSelectBrandingTarget('section_easternMixed')}
                    isLightTheme={isLightDefaultPoster}
                  />
                )}

              <MenuColumnTable
                items={grouped.easternMixed}
                onSelectItemForEdit={onSelectItemForEdit}
                searchQuery={searchQuery}
                showHeader={false}
                isLightTheme={isLightDefaultPoster}
              />
            </div>

            {/* Column 3 (Left): حلويات غربية + تورت */}
            <div
              className={`print-poster-col print-poster-col-left rounded-sm border px-2.5 py-2 flex flex-col gap-3 ${
                isLightDefaultPoster
                  ? 'md:mt-0 border-[#b99144]/85 bg-[#fbf7ec] shadow-[0_2px_10px_rgba(95,62,14,0.06)]'
                  : 'border-[#c89d3c]/65 bg-[#1b0818]/84'
              }`}
            >
              <div>
                <SectionBanner
                  title={settings.sectionTitles.western}
                  onClick={() => onSelectBrandingTarget('section_western')}
                  isLightTheme={isLightDefaultPoster}
                />
                <MenuColumnTable
                  items={grouped.western}
                  onSelectItemForEdit={onSelectItemForEdit}
                  searchQuery={searchQuery}
                  isLightTheme={isLightDefaultPoster}
                />
              </div>

              <div>
                <SectionBanner
                  title={settings.sectionTitles.tortes}
                  onClick={() => onSelectBrandingTarget('section_tortes')}
                  isLightTheme={isLightDefaultPoster}
                />
                <MenuColumnTable
                  items={grouped.tortes}
                  onSelectItemForEdit={onSelectItemForEdit}
                  searchQuery={searchQuery}
                  isLightTheme={isLightDefaultPoster}
                />
              </div>
            </div>
          </div>

          {/* Footer */}
          <footer className="print-poster-footer mt-3.5 pt-2 flex flex-col items-center justify-center text-center gap-0.5">
            {settings.footerText && (
              <button
                type="button"
                onClick={() => onSelectBrandingTarget('footer')}
                title="اضغط لتعديل نص الفوتر"
                className={`rounded px-2 py-0.5 transition-colors cursor-pointer ${
                  isLightDefaultPoster ? 'hover:bg-[#b99144]/12' : 'hover:bg-[#d4af37]/15'
                }`}
              >
                <p
                  className={`print-poster-footer-text font-brand-serif italic text-base sm:text-lg tracking-wide font-semibold ${
                    isLightDefaultPoster ? 'text-[#231207]' : 'text-[#f4dc8a]'
                  }`}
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
                className={`print-poster-footer-text inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-base sm:text-lg font-bold tabular-nums transition-colors cursor-pointer ${
                  isLightDefaultPoster
                    ? 'text-[#231207] hover:bg-[#b99144]/12'
                    : 'text-[#f4dc8a] hover:bg-[#d4af37]/15'
                }`}
                dir="ltr"
              >
                <Phone
                  className={`print-poster-footer-icon w-4 h-4 ${
                    isLightDefaultPoster ? 'text-[#231207]' : 'text-[#f4dc8a]'
                  }`}
                  aria-hidden="true"
                />
                <span>{settings.phone}</span>
              </button>
            )}
          </footer>
        </div>
      </div>
    </section>
  );
};
