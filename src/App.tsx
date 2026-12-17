import { useEffect, useState } from 'react';
import {
  Download,
  Image as ImageIcon,
  Layers,
  Printer,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { toPng } from 'html-to-image';
import { ManagerDrawer } from './components/ManagerDrawer';
import { MenuPoster, OriginalCroppedLogo } from './components/MenuPoster';
import {
  DEFAULT_MENU_IMAGE,
  DEFAULT_MENU_ITEMS,
  DEFAULT_MENU_SETTINGS,
  MENU_FIELD_LIMITS,
  applyItemOrderUpdate,
} from './data/defaultMenu';
import { auth, googleProvider } from './firebase';
import {
  authorizeAdminAccount,
  checkUserIsAdmin,
  clearGeneratedOriginalInCloud,
  clearMenuMediaInCloud,
  deleteMenuItemFromCloud,
  resetMenuInCloud,
  saveGeneratedOriginalToCloud,
  saveMenuMediaToCloud,
  saveMenuSettingsToCloud,
  subscribeToMenuItems,
  subscribeToMenuMedia,
  subscribeToMenuSettings,
  upsertMenuItemToCloud,
} from './services/menuService';
import { composeUpdatedOriginalImage } from './utils/originalMenuCompositor';
import type {
  BrandingFocusRequest,
  BrandingFocusTarget,
  EditSelectionRequest,
  MenuItemData,
  MenuSettingsData,
} from './types/menu';

type ViewMode = 'interactive' | 'original';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isCheckingAdmin, setIsCheckingAdmin] = useState(false);
  const [authReady, setAuthReady] = useState(false);

  const [cloudSettings, setCloudSettings] = useState<MenuSettingsData>(DEFAULT_MENU_SETTINGS);
  const [cloudItems, setCloudItems] = useState<MenuItemData[]>(DEFAULT_MENU_ITEMS);
  const [cloudLogoDataUrl, setCloudLogoDataUrl] = useState<string | null>(null);
  const [cloudBgDataUrl, setCloudBgDataUrl] = useState<string | null>(null);
  const [cloudOriginalDataUrl, setCloudOriginalDataUrl] = useState<string | null>(null);

  // Local preview overrides when user edits before signing in as admin
  const [localSettings, setLocalSettings] = useState<MenuSettingsData | null>(null);
  const [localItems, setLocalItems] = useState<MenuItemData[] | null>(null);
  const [localLogoDataUrl, setLocalLogoDataUrl] = useState<string | null>(null);
  const [localBgDataUrl, setLocalBgDataUrl] = useState<string | null>(null);
  const [localGeneratedOriginalUrl, setLocalGeneratedOriginalUrl] = useState<string | null>(
    null
  );

  const [viewMode, setViewMode] = useState<ViewMode>('interactive');
  const [searchQuery, setSearchQuery] = useState('');
  const [isManagerOpen, setIsManagerOpen] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<EditSelectionRequest | null>(null);
  const [brandingFocusRequest, setBrandingFocusRequest] =
    useState<BrandingFocusRequest | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [isApplyingToOriginal, setIsApplyingToOriginal] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [headerLogoError, setHeaderLogoError] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        setIsCheckingAdmin(true);
        try {
          const adminOk = await checkUserIsAdmin(nextUser);
          setIsAdmin(adminOk);
          if (adminOk) {
            setLocalSettings(null);
            setLocalItems(null);
            setLocalLogoDataUrl(null);
            setLocalBgDataUrl(null);
          }
        } catch {
          setIsAdmin(false);
        } finally {
          setIsCheckingAdmin(false);
        }
      } else {
        setIsAdmin(false);
        setIsCheckingAdmin(false);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    const unsubSettings = subscribeToMenuSettings((data) => {
      setCloudSettings(data);
    });
    const unsubItems = subscribeToMenuItems((data) => {
      setCloudItems(data);
    });
    const unsubLogo = subscribeToMenuMedia('logo', (dataUrl) => {
      setCloudLogoDataUrl(dataUrl);
    });
    const unsubBg = subscribeToMenuMedia('background', (dataUrl) => {
      setCloudBgDataUrl(dataUrl);
    });
    const unsubOriginal = subscribeToMenuMedia('original', (dataUrl) => {
      setCloudOriginalDataUrl(dataUrl);
    });

    return () => {
      unsubSettings();
      unsubItems();
      unsubLogo();
      unsubBg();
      unsubOriginal();
    };
  }, []);

  const activeSettings = localSettings ?? cloudSettings;
  const activeItems = localItems ?? cloudItems;

  const resolvedLogoUrl =
    activeSettings.logoUrl === 'media:logo'
      ? localLogoDataUrl ?? cloudLogoDataUrl ?? ''
      : activeSettings.logoUrl;

  useEffect(() => {
    setHeaderLogoError(false);
  }, [resolvedLogoUrl]);

  const resolvedBackgroundUrl =
    activeSettings.backgroundUrl === 'media:background'
      ? localBgDataUrl ?? cloudBgDataUrl ?? DEFAULT_MENU_IMAGE
      : activeSettings.backgroundUrl || DEFAULT_MENU_IMAGE;

  const activeGeneratedOriginalUrl = localGeneratedOriginalUrl ?? cloudOriginalDataUrl;
  const displayedOriginalUrl =
    activeGeneratedOriginalUrl ?? resolvedBackgroundUrl ?? DEFAULT_MENU_IMAGE;

  const handleSignInWithEmail = async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email.trim(), password);
  };

  const handleSignInWithGoogle = async () => {
    await signInWithPopup(auth, googleProvider);
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  const handleAuthorizeAdmin = async (email: string, password?: string) => {
    if (!user || !isAdmin) {
      throw new Error('يجب تسجيل الدخول بحساب مدير مصرح له أولاً.');
    }
    return authorizeAdminAccount({
      email,
      password,
      addedByUid: user.uid,
    });
  };

  const handleSaveSettings = async (next: MenuSettingsData) => {
    if (user && isAdmin) {
      await saveMenuSettingsToCloud(next, user.uid, activeItems);
      return;
    }
    setLocalSettings(next);
  };

  const handleUpsertItem = async (item: MenuItemData) => {
    if (user && isAdmin) {
      await upsertMenuItemToCloud(item, user.uid, activeSettings, activeItems);
      return;
    }
    setLocalItems((prev) => applyItemOrderUpdate(prev ?? activeItems, item).nextItems);
  };

  const handleDeleteItem = async (itemId: string) => {
    if (user && isAdmin) {
      await deleteMenuItemFromCloud(itemId, user.uid, activeSettings, activeItems);
      return;
    }
    setLocalItems((prev) => (prev ?? activeItems).filter((i) => i.id !== itemId));
  };

  const handleUploadMedia = async (
    mediaId: 'logo' | 'background',
    dataUrl: string,
    mimeType: string
  ) => {
    if (user && isAdmin) {
      await saveMenuMediaToCloud(
        mediaId,
        dataUrl,
        mimeType,
        user.uid,
        activeSettings,
        activeItems
      );
      return;
    }
    if (mediaId === 'logo') {
      setLocalLogoDataUrl(dataUrl);
      setLocalSettings({ ...activeSettings, logoUrl: 'media:logo' });
    } else {
      setLocalBgDataUrl(dataUrl);
      setLocalSettings({ ...activeSettings, backgroundUrl: 'media:background' });
    }
  };

  const handleClearMedia = async (mediaId: 'logo' | 'background') => {
    if (user && isAdmin) {
      await clearMenuMediaInCloud(mediaId, user.uid, activeSettings, activeItems);
      return;
    }
    if (mediaId === 'logo') {
      setLocalLogoDataUrl(null);
      setLocalSettings({ ...activeSettings, logoUrl: '' });
    } else {
      setLocalBgDataUrl(null);
      setLocalSettings({
        ...activeSettings,
        backgroundUrl: DEFAULT_MENU_SETTINGS.backgroundUrl,
      });
    }
  };

  const handleResetAll = async () => {
    if (user && isAdmin) {
      await resetMenuInCloud(user.uid);
      setLocalGeneratedOriginalUrl(null);
      return;
    }
    setLocalSettings(DEFAULT_MENU_SETTINGS);
    setLocalItems(DEFAULT_MENU_ITEMS);
    setLocalLogoDataUrl(null);
    setLocalBgDataUrl(null);
    setLocalGeneratedOriginalUrl(null);
  };

  const handleResetGeneratedOriginal = async () => {
    setLocalGeneratedOriginalUrl(null);
    if (user && isAdmin) {
      try {
        await clearGeneratedOriginalInCloud();
      } catch (err) {
        console.error('Failed to clear generated original image:', err);
      }
    }
  };

  const handleApplyToOriginalImage = async () => {
    setIsApplyingToOriginal(true);
    setExportError(null);
    try {
      let pngDataUrl: string;
      let cloudDataUrl: string | null = null;

      if (resolvedBackgroundUrl === DEFAULT_MENU_IMAGE) {
        const result = await composeUpdatedOriginalImage({
          settings: activeSettings,
          items: activeItems,
          resolvedLogoUrl,
        });
        pngDataUrl = result.pngDataUrl;
        cloudDataUrl = result.cloudDataUrl;
      } else {
        // Custom background: capture the interactive menu poster cleanly
        if (viewMode !== 'interactive') {
          setViewMode('interactive');
          await new Promise((r) => setTimeout(r, 80));
        }
        const posterEl = document.getElementById('menu-poster-export');
        if (!posterEl) {
          throw new Error('تعذر العثور على لوحة المنيو.');
        }
        pngDataUrl = await toPng(posterEl, {
          pixelRatio: 2,
          cacheBust: true,
          backgroundColor: '#f8f2e2',
        });
        if (pngDataUrl.length <= MENU_FIELD_LIMITS.mediaDataUrlMax) {
          cloudDataUrl = pngDataUrl;
        }
      }

      setLocalGeneratedOriginalUrl(pngDataUrl);
      setViewMode('original');

      if (user && isAdmin && cloudDataUrl) {
        await saveGeneratedOriginalToCloud(
          cloudDataUrl,
          cloudDataUrl.startsWith('data:image/png') ? 'image/png' : 'image/jpeg',
          user.uid,
          activeSettings,
          activeItems
        );
      }
    } catch (err) {
      console.error('Apply to original image failed:', err);
      setExportError(
        err instanceof Error ? err.message : 'تعذر تطبيق التعديلات على الصورة الأصلية.'
      );
    } finally {
      setIsApplyingToOriginal(false);
    }
  };

  const handleSelectItemForEdit = (item: MenuItemData) => {
    setBrandingFocusRequest(null);
    setSelectedRequest({ item, nonce: Date.now() });
    setIsManagerOpen(true);
  };

  const handleSelectBrandingTarget = (target: BrandingFocusTarget) => {
    setSelectedRequest(null);
    setBrandingFocusRequest({ target, nonce: Date.now() });
    setIsManagerOpen(true);
  };

  const handleDownloadPng = async () => {
    if (viewMode === 'original') {
      const link = document.createElement('a');
      link.href = displayedOriginalUrl;
      link.download = activeGeneratedOriginalUrl
        ? 'new-cookies-original-updated.png'
        : 'new-cookies-original-menu.jpeg';
      link.click();
      return;
    }

    const posterEl = document.getElementById('menu-poster-export');
    if (!posterEl) return;

    setIsExporting(true);
    setExportError(null);
    try {
      const dataUrl = await toPng(posterEl, {
        pixelRatio: 2,
        cacheBust: true,
        backgroundColor:
          activeSettings.backgroundMode === 'hero' &&
          resolvedBackgroundUrl === DEFAULT_MENU_IMAGE
            ? '#f8f2e2'
            : '#1d0919',
      });
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = 'new-cookies-menu.png';
      link.click();
    } catch (err) {
      console.error('Export PNG failed:', err);
      setExportError('تعذر تصدير الصورة، يمكنك استخدام زر الطباعة وحفظها كـ PDF.');
    } finally {
      setIsExporting(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div dir="rtl" className="print-app-shell min-h-screen bg-[#120710] text-[#fdf7ea] flex flex-col">
      {/* Top Navigation Bar */}
      <header className="no-print sticky top-0 z-30 bg-[#180816]/95 backdrop-blur border-b border-[#d4af37]/25 px-3 sm:px-8 py-2">
        <div className="max-w-[1200px] mx-auto flex items-center justify-between gap-3 sm:gap-8">
          <a
            href="#menu-poster-export"
            aria-label={
              activeSettings.brandMainText === 'Cookies'
                ? 'حلواني كوكيز'
                : activeSettings.brandMainText || 'حلواني كوكيز'
            }
            className="inline-flex items-center shrink-0 rounded-md hover:opacity-90 transition-opacity focus-visible:outline-2 focus-visible:outline-[#f6df8f]"
          >
            {resolvedLogoUrl && !headerLogoError ? (
              <img
                src={resolvedLogoUrl}
                alt={activeSettings.brandMainText || 'شعار المحل'}
                referrerPolicy="no-referrer"
                onError={() => setHeaderLogoError(true)}
                className="h-11 sm:h-12 w-auto max-w-[150px] object-contain"
              />
            ) : (
              <OriginalCroppedLogo heightPx={48} />
            )}
          </a>

          <nav
            aria-label="أوضاع العرض"
            className="hidden sm:flex items-center gap-6 text-sm font-medium text-[#e8d9be]/80"
          >
            <button
              type="button"
              onClick={() => setViewMode('interactive')}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                viewMode === 'interactive'
                  ? 'text-[#f6df8f] underline underline-offset-8'
                  : 'hover:text-white'
              }`}
            >
              المنيو التفاعلية
            </button>
            <button
              type="button"
              onClick={() => setViewMode('original')}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                viewMode === 'original'
                  ? 'text-[#f6df8f] underline underline-offset-8'
                  : 'hover:text-white'
              }`}
            >
              الصورة الأصلية
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setIsManagerOpen((prev) => !prev)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#d4af37] text-[#180816] text-xs sm:text-sm font-bold hover:bg-[#e5c14a] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>{isManagerOpen ? 'إغلاق لوحة المدير' : 'لوحة المدير'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Workspace Action Toolbar */}
      <div
        className={`no-print w-full px-3 sm:px-4 pt-3 sm:pt-4 pb-2 transition-[padding] duration-200 ${
          isManagerOpen ? 'lg:pl-[456px]' : ''
        }`}
      >
        <div className="max-w-[960px] mx-auto">
        <div className="flex flex-col lg:flex-row lg:flex-wrap lg:items-center lg:justify-between gap-2.5 sm:gap-3 rounded-xl border border-[#d4af37]/25 bg-[#1d0b1a] p-2.5 sm:px-3.5 sm:py-2.5">
          <div className="flex items-center gap-2 w-full lg:flex-1 lg:min-w-[210px] min-w-0">
            <div className="relative flex-1 min-w-0 lg:max-w-xs">
              <Search className="w-4 h-4 text-[#e8d9be]/50 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                aria-label="ابحث عن صنف في المنيو"
                placeholder="ابحث عن صنف..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-lg bg-[#120710] border border-[#d4af37]/25 pr-9 pl-7 py-2 sm:py-1.5 text-xs sm:text-sm text-white placeholder:text-white/40 focus:border-[#d4af37] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="مسح البحث"
                  className="absolute left-2 top-1/2 -translate-y-1/2 text-[#e8d9be]/60 hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() =>
                setViewMode((prev) =>
                  prev === 'interactive' ? 'original' : 'interactive'
                )
              }
              className="sm:hidden inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-[#d4af37]/30 bg-[#240e20] text-xs font-semibold text-[#f6df8f] hover:bg-[#d4af37]/10 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>{viewMode === 'interactive' ? 'الصورة الأصلية' : 'التفاعلية'}</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full lg:w-auto min-w-0">
            <button
              type="button"
              disabled={isApplyingToOriginal || isExporting}
              onClick={() => void handleApplyToOriginalImage()}
              className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-lg bg-[#d4af37] text-[#180816] text-xs font-bold hover:bg-[#e5c14a] disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Layers className="w-4 h-4 shrink-0" />
              <span>
                {isApplyingToOriginal
                  ? 'جاري الإنشاء...'
                  : 'تطبيق على الصورة الأصلية'}
              </span>
            </button>

            <button
              type="button"
              disabled={isExporting}
              onClick={() => void handleDownloadPng()}
              className="inline-flex items-center justify-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-lg border border-[#d4af37]/50 bg-[#2a1126] text-xs font-bold text-[#f6df8f] hover:bg-[#381733] disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>{isExporting ? 'جاري التجهيز...' : 'تنزيل المنيو صورة'}</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center justify-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-lg bg-[#f6df8f] text-[#180816] text-xs font-bold hover:bg-[#fae8aa] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Printer className="w-4 h-4 shrink-0" />
              <span>طباعة المنيو</span>
            </button>
          </div>
        </div>

        {exportError && (
          <p role="alert" className="mt-2 text-xs text-rose-300 text-center">
            {exportError}
          </p>
        )}
        </div>
      </div>

      {/* Main Menu Poster Stage */}
      <main
        className={`print-only-container flex-1 w-full px-3 sm:px-4 py-3 pb-10 transition-[padding] duration-200 ${
          isManagerOpen ? 'lg:pl-[456px]' : ''
        }`}
      >
        <div className="max-w-[960px] mx-auto">
          {viewMode === 'interactive' ? (
            <MenuPoster
              settings={activeSettings}
              items={activeItems}
              resolvedLogoUrl={resolvedLogoUrl}
              resolvedBackgroundUrl={resolvedBackgroundUrl}
              onSelectItemForEdit={handleSelectItemForEdit}
              onSelectBrandingTarget={handleSelectBrandingTarget}
              searchQuery={searchQuery}
            />
          ) : (
            <div className="w-full max-w-[820px] mx-auto space-y-2.5">
              {activeGeneratedOriginalUrl && (
                <div className="no-print flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 rounded-lg border border-emerald-500/40 bg-emerald-950/45 px-3.5 py-2.5 text-xs text-emerald-100">
                  <span className="text-center sm:text-right">
                    تم تطبيق تعديلاتك على نسخة جديدة من الصورة الأصلية
                  </span>
                  <div className="grid grid-cols-2 sm:flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setViewMode('interactive')}
                      className="px-2.5 py-1.5 rounded-md bg-white/10 hover:bg-white/20 text-white font-semibold text-center cursor-pointer"
                    >
                      العودة للتعديل
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleResetGeneratedOriginal()}
                      className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-md border border-white/20 hover:bg-white/10 text-emerald-100 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                      <span>الأصلية بدون تعديل</span>
                    </button>
                  </div>
                </div>
              )}

              <div
                id="menu-poster-export"
                data-testid="original-menu-preview"
                className="w-full rounded-sm border-2 border-[#b99144] overflow-hidden shadow-2xl bg-[#f8f2e2]"
              >
                <img
                  src={displayedOriginalUrl}
                  alt={
                    activeGeneratedOriginalUrl
                      ? 'الصورة الأصلية المحدّثة لمنيو حلواني كوكيز'
                      : 'صورة المنيو الأصلية لحلواني كوكيز'
                  }
                  referrerPolicy="no-referrer"
                  className="w-full h-auto block"
                />
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Manager Drawer */}
      <ManagerDrawer
        isOpen={isManagerOpen}
        onClose={() => {
          setIsManagerOpen(false);
          setSelectedRequest(null);
          setBrandingFocusRequest(null);
        }}
        user={user}
        isAdmin={isAdmin}
        isCheckingAdmin={isCheckingAdmin}
        authReady={authReady}
        onSignInWithEmail={handleSignInWithEmail}
        onSignInWithGoogle={handleSignInWithGoogle}
        onSignOut={handleSignOut}
        onAuthorizeAdmin={handleAuthorizeAdmin}
        settings={activeSettings}
        items={activeItems}
        selectedRequest={selectedRequest}
        brandingFocusRequest={brandingFocusRequest}
        onClearSelectedItem={() => setSelectedRequest(null)}
        onSaveSettings={handleSaveSettings}
        onUpsertItem={handleUpsertItem}
        onDeleteItem={handleDeleteItem}
        onUploadMedia={handleUploadMedia}
        onClearMedia={handleClearMedia}
        onResetAll={handleResetAll}
        onApplyToOriginal={handleApplyToOriginalImage}
        isApplyingToOriginal={isApplyingToOriginal}
      />
    </div>
  );
}
