import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Layers,
  LogIn,
  LogOut,
  Plus,
  RotateCcw,
  Save,
  Search,
  Trash2,
  Upload,
  UserPlus,
  X,
} from 'lucide-react';
import { type User } from 'firebase/auth';
import {
  DEFAULT_MENU_SETTINGS,
  MENU_FIELD_LIMITS,
  SECTION_META,
  generateItemId,
  sanitizeMenuItemInput,
  sanitizeMenuSettingsInput,
} from '../data/defaultMenu';
import { BOOTSTRAP_ADMIN_EMAIL } from '../services/menuService';
import type {
  BrandingFocusRequest,
  EditSelectionRequest,
  MenuItemData,
  MenuSectionKey,
  MenuSettingsData,
} from '../types/menu';
import { compressImageFile } from '../utils/imageCompress';

function mapAuthErrorToArabic(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code ?? '')
      : '';
  switch (code) {
    case 'auth/operation-not-allowed':
      return 'يرجى تفعيل الدخول بالبريد وكلمة المرور من إعدادات Firebase Console أولاً.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'البريد الإلكتروني أو كلمة المرور غير صحيحة.';
    case 'auth/invalid-email':
      return 'صيغة البريد الإلكتروني غير صحيحة.';
    case 'auth/user-disabled':
      return 'تم تعطيل هذا الحساب.';
    case 'auth/too-many-requests':
      return 'محاولات دخول كثيرة، يرجى الانتظار قليلاً ثم المحاولة.';
    case 'auth/network-request-failed':
      return 'تعذر الاتصال بالشبكة، تحقق من الإنترنت.';
    case 'auth/popup-closed-by-user':
      return 'تم إغلاق نافذة تسجيل الدخول قبل الإتمام.';
    default:
      return err instanceof Error && err.message
        ? err.message
        : 'تعذر تسجيل الدخول، تأكد من البيانات وحاول مرة أخرى.';
  }
}

const SECTION_ORDER: Record<MenuSectionKey, number> = {
  easternRight: 0,
  easternMiddle: 1,
  easternMixed: 2,
  western: 3,
  tortes: 4,
};

interface ManagerDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
  isAdmin: boolean;
  isCheckingAdmin: boolean;
  authReady: boolean;
  onSignInWithEmail: (email: string, password: string) => Promise<void>;
  onSignInWithGoogle: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onAuthorizeAdmin: (
    email: string,
    password?: string
  ) => Promise<{ createdAuthUser: boolean }>;
  settings: MenuSettingsData;
  items: MenuItemData[];
  selectedRequest: EditSelectionRequest | null;
  brandingFocusRequest: BrandingFocusRequest | null;
  onClearSelectedItem: () => void;
  onSaveSettings: (next: MenuSettingsData) => Promise<void>;
  onUpsertItem: (item: MenuItemData) => Promise<void>;
  onDeleteItem: (itemId: string) => Promise<void>;
  onUploadMedia: (
    mediaId: 'logo' | 'background',
    dataUrl: string,
    mimeType: string
  ) => Promise<void>;
  onClearMedia: (mediaId: 'logo' | 'background') => Promise<void>;
  onResetAll: () => Promise<void>;
  onApplyToOriginal: () => Promise<void>;
  isApplyingToOriginal: boolean;
}

type DrawerTab = 'items' | 'branding';

export const ManagerDrawer: React.FC<ManagerDrawerProps> = ({
  isOpen,
  onClose,
  user,
  isAdmin,
  isCheckingAdmin,
  authReady,
  onSignInWithEmail,
  onSignInWithGoogle,
  onSignOut,
  onAuthorizeAdmin,
  settings,
  items,
  selectedRequest,
  brandingFocusRequest,
  onClearSelectedItem,
  onSaveSettings,
  onUpsertItem,
  onDeleteItem,
  onUploadMedia,
  onClearMedia,
  onResetAll,
  onApplyToOriginal,
  isApplyingToOriginal,
}) => {
  const [activeTab, setActiveTab] = useState<DrawerTab>('items');
  const [sectionFilter, setSectionFilter] = useState<MenuSectionKey | 'all'>('all');
  const [itemSearch, setItemSearch] = useState('');

  // Email & password admin sign-in state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Add authorized manager form state
  const [showAddAdminForm, setShowAddAdminForm] = useState(false);
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [newAdminBusy, setNewAdminBusy] = useState(false);
  const [newAdminFeedback, setNewAdminFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  // Add new item state
  const [newName, setNewName] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newSection, setNewSection] = useState<MenuSectionKey>('easternRight');

  // Selected/editing item draft state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editSection, setEditSection] = useState<MenuSectionKey>('easternRight');
  const [editSortOrder, setEditSortOrder] = useState('1');

  // Branding & settings draft
  const [draftSettings, setDraftSettings] = useState<MenuSettingsData>(settings);
  const [confirmReset, setConfirmReset] = useState(false);

  // Refs for auto-scrolling & focusing when clicking directly on the menu
  const scrollBodyRef = useRef<HTMLDivElement | null>(null);
  const editPriceInputRef = useRef<HTMLInputElement | null>(null);
  const logoBoxRef = useRef<HTMLDivElement | null>(null);
  const logoUrlInputRef = useRef<HTMLInputElement | null>(null);
  const bgBoxRef = useRef<HTMLDivElement | null>(null);
  const titleInputRef = useRef<HTMLInputElement | null>(null);
  const footerInputRef = useRef<HTMLInputElement | null>(null);
  const phoneInputRef = useRef<HTMLInputElement | null>(null);
  const sectionInputRefs = useRef<Record<MenuSectionKey, HTMLInputElement | null>>({
    easternRight: null,
    easternMiddle: null,
    easternMixed: null,
    western: null,
    tortes: null,
  });

  // Feedback
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  useEffect(() => {
    setDraftSettings(settings);
  }, [settings]);

  const focusItemEditor = () => {
    scrollBodyRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(() => {
      editPriceInputRef.current?.focus();
      editPriceInputRef.current?.select();
    }, 60);
  };

  useEffect(() => {
    if (!isOpen || !selectedRequest) return;
    const item = selectedRequest.item;
    setActiveTab('items');
    setEditingId(item.id);
    setEditName(item.name);
    setEditPrice(String(item.price));
    setEditSection(item.section);
    setEditSortOrder(String(item.sortOrder));
    focusItemEditor();
  }, [isOpen, selectedRequest]);

  useEffect(() => {
    if (!isOpen || !brandingFocusRequest) return;
    setActiveTab('branding');

    const timer = setTimeout(() => {
      const t = brandingFocusRequest.target;
      let elToScroll: HTMLElement | null = null;
      let inputToFocus: HTMLInputElement | null = null;

      if (t === 'logo') {
        elToScroll = logoBoxRef.current;
        inputToFocus = logoUrlInputRef.current;
      } else if (t === 'background') {
        elToScroll = bgBoxRef.current;
      } else if (t === 'title') {
        elToScroll = titleInputRef.current;
        inputToFocus = titleInputRef.current;
      } else if (t === 'footer') {
        elToScroll = footerInputRef.current;
        inputToFocus = footerInputRef.current;
      } else if (t === 'phone') {
        elToScroll = phoneInputRef.current;
        inputToFocus = phoneInputRef.current;
      } else if (t.startsWith('section_')) {
        const key = t.replace('section_', '') as MenuSectionKey;
        const input = sectionInputRefs.current[key];
        elToScroll = input;
        inputToFocus = input;
      }

      elToScroll?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      if (inputToFocus) {
        inputToFocus.focus();
        inputToFocus.select();
      }
    }, 70);

    return () => clearTimeout(timer);
  }, [isOpen, brandingFocusRequest]);

  if (!isOpen) return null;

  const notify = (type: 'ok' | 'err', text: string) => {
    setStatusMsg({ type, text });
  };

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const sectionItems = items.filter((i) => i.section === newSection);
    const maxSort = sectionItems.reduce((acc, cur) => Math.max(acc, cur.sortOrder), 0);

    const validated = sanitizeMenuItemInput({
      name: newName,
      price: newPrice,
      section: newSection,
      sortOrder: Math.min(10000, maxSort + 1),
    });

    if (!validated.ok) {
      notify('err', validated.error);
      return;
    }

    setBusy(true);
    try {
      await onUpsertItem({
        id: generateItemId(),
        ...validated.data,
      });
      setNewName('');
      setNewPrice('');
      notify('ok', `تمت إضافة "${validated.data.name}" بنجاح.`);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'تعذر إضافة الصنف.');
    } finally {
      setBusy(false);
    }
  };

  const handleEmailSignInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = loginEmail.trim();
    if (!cleanEmail) {
      setAuthError('يرجى إدخال البريد الإلكتروني.');
      return;
    }
    if (!loginPassword) {
      setAuthError('يرجى إدخال كلمة المرور.');
      return;
    }

    setAuthBusy(true);
    setAuthError(null);
    try {
      await onSignInWithEmail(cleanEmail, loginPassword);
      setLoginPassword('');
    } catch (err) {
      setAuthError(mapAuthErrorToArabic(err));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleAuthorizeAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = newAdminEmail.trim().toLowerCase();
    if (!cleanEmail) {
      setNewAdminFeedback({ type: 'err', text: 'يرجى إدخال البريد الإلكتروني للمدير.' });
      return;
    }

    setNewAdminBusy(true);
    setNewAdminFeedback(null);
    try {
      const res = await onAuthorizeAdmin(cleanEmail, newAdminPassword);
      setNewAdminEmail('');
      setNewAdminPassword('');
      setNewAdminFeedback({
        type: 'ok',
        text: res.createdAuthUser
          ? `تم إنشاء وتفعيل حساب المدير (${cleanEmail}) بنجاح.`
          : `تم تصريح البريد (${cleanEmail}) للحفظ بنجاح.`,
      });
    } catch (err) {
      setNewAdminFeedback({
        type: 'err',
        text: mapAuthErrorToArabic(err),
      });
    } finally {
      setNewAdminBusy(false);
    }
  };

  const handleGoogleSignInClick = async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await onSignInWithGoogle();
    } catch (err) {
      setAuthError(mapAuthErrorToArabic(err));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleStartEdit = (item: MenuItemData) => {
    setEditingId(item.id);
    setEditName(item.name);
    setEditPrice(String(item.price));
    setEditSection(item.section);
    setEditSortOrder(String(item.sortOrder));
    focusItemEditor();
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingId) return;

    const validated = sanitizeMenuItemInput({
      name: editName,
      price: editPrice,
      section: editSection,
      sortOrder: editSortOrder,
    });

    if (!validated.ok) {
      notify('err', validated.error);
      return;
    }

    setBusy(true);
    try {
      await onUpsertItem({
        id: editingId,
        ...validated.data,
      });
      setEditingId(null);
      onClearSelectedItem();
      notify('ok', `تم تحديث "${validated.data.name}".`);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'تعذر حفظ التعديل.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (item: MenuItemData) => {
    setBusy(true);
    try {
      await onDeleteItem(item.id);
      if (editingId === item.id) {
        setEditingId(null);
        onClearSelectedItem();
      }
      notify('ok', `تم حذف "${item.name}".`);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'تعذر حذف الصنف.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveBranding = async (e: React.FormEvent) => {
    e.preventDefault();
    const validated = sanitizeMenuSettingsInput(draftSettings);
    if (!validated.ok) {
      notify('err', validated.error);
      return;
    }
    setBusy(true);
    try {
      await onSaveSettings(validated.data);
      notify('ok', 'تم حفظ إعدادات المنيو والصور.');
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'تعذر حفظ الإعدادات.');
    } finally {
      setBusy(false);
    }
  };

  const handleFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    kind: 'logo' | 'background'
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setBusy(true);
    try {
      const compressed = await compressImageFile(file, kind);
      await onUploadMedia(kind, compressed.dataUrl, compressed.mimeType);
      notify(
        'ok',
        kind === 'logo' ? 'تم تحديث اللوجو بنجاح.' : 'تم تحديث صورة المنيو بنجاح.'
      );
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'تعذر رفع الصورة.');
    } finally {
      setBusy(false);
    }
  };

  const handleClearMediaClick = async (kind: 'logo' | 'background') => {
    setBusy(true);
    try {
      await onClearMedia(kind);
      notify(
        'ok',
        kind === 'logo'
          ? 'تمت استعادة اللوجو الأصلي.'
          : 'تمت استعادة الصورة الأصلية.'
      );
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'تعذر استعادة الصورة.');
    } finally {
      setBusy(false);
    }
  };

  const handleResetAllClick = async () => {
    setBusy(true);
    try {
      await onResetAll();
      setConfirmReset(false);
      setEditingId(null);
      notify('ok', 'تمت استعادة المنيو الافتراضي بالكامل.');
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'تعذر استعادة المنيو.');
    } finally {
      setBusy(false);
    }
  };

  const filteredItems = items
    .filter((item) => (sectionFilter === 'all' ? true : item.section === sectionFilter))
    .filter((item) =>
      itemSearch.trim()
        ? item.name.toLowerCase().includes(itemSearch.trim().toLowerCase())
        : true
    )
    .sort(
      (a, b) =>
        SECTION_ORDER[a.section] - SECTION_ORDER[b.section] ||
        a.sortOrder - b.sortOrder
    );

  return (
    <aside
      dir="rtl"
      aria-label="لوحة إدارة المنيو"
      className="no-print fixed inset-y-0 left-0 z-50 w-full max-w-[440px] bg-[#190a17] text-[#fdf7ea] border-r border-[#d4af37]/40 shadow-2xl flex flex-col"
    >
      {/* Drawer Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-[#d4af37]/25 bg-[#220d1f]">
        <div>
          <h2 className="text-lg font-bold text-[#f6df8f]">لوحة تحكم المدير</h2>
          <p className="text-xs text-[#e8d9be]/70">
            اضغط على أي صنف أو عنوان أو لوجو في المنيو للانتقال لتعديله فوراً
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق لوحة المدير"
          className="p-2 rounded-lg text-[#e8d9be]/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Firebase Auth & Cloud Status Bar */}
      <div className="px-5 py-3 bg-[#140712] border-b border-[#d4af37]/20 space-y-2">
        {!authReady || isCheckingAdmin ? (
          <p className="text-xs text-[#e8d9be]/70">
            {authReady ? 'جاري التحقق من صلاحيات المدير...' : 'جاري التحقق من اتصال Firebase...'}
          </p>
        ) : user && isAdmin ? (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#9de3b4] truncate">
                  متصل بـ Firebase ({user.email})
                </p>
                <p className="text-[11px] text-[#e8d9be]/65">
                  أي تعديل يُحفظ مباشرة في قاعدة البيانات
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddAdminForm((prev) => !prev);
                    setNewAdminFeedback(null);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#d4af37]/35 text-[11px] font-semibold text-[#f6df8f] hover:bg-[#d4af37]/10 whitespace-nowrap cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>إضافة مدير</span>
                </button>
                <button
                  type="button"
                  onClick={() => void onSignOut()}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-white/15 text-xs text-[#e8d9be] hover:bg-white/10 whitespace-nowrap cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>خروج</span>
                </button>
              </div>
            </div>

            {showAddAdminForm && (
              <form
                onSubmit={handleAuthorizeAdminSubmit}
                noValidate
                className="p-2.5 rounded-lg bg-[#220d1f] border border-[#d4af37]/30 space-y-2"
              >
                <p className="text-[11px] font-semibold text-[#f6df8f]">
                  تفعيل بريد مدير آخر للحفظ
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  <input
                    type="email"
                    dir="ltr"
                    aria-label="بريد المدير الجديد"
                    placeholder="manager@example.com"
                    value={newAdminEmail}
                    onChange={(e) => setNewAdminEmail(e.target.value)}
                    className="w-full rounded-md bg-[#140712] border border-[#d4af37]/30 px-2.5 py-1.5 text-xs text-white placeholder:text-white/30 focus:border-[#d4af37] focus:outline-none"
                  />
                  <input
                    type="password"
                    dir="ltr"
                    aria-label="كلمة مرور المدير الجديد"
                    placeholder="كلمة مرور (اختياري)"
                    value={newAdminPassword}
                    onChange={(e) => setNewAdminPassword(e.target.value)}
                    className="w-full rounded-md bg-[#140712] border border-[#d4af37]/30 px-2.5 py-1.5 text-xs text-white placeholder:text-white/30 focus:border-[#d4af37] focus:outline-none"
                  />
                </div>
                {newAdminFeedback && (
                  <p
                    role="status"
                    className={`text-[11px] rounded px-2 py-1 border ${
                      newAdminFeedback.type === 'ok'
                        ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200'
                        : 'bg-rose-950/60 border-rose-500/40 text-rose-200'
                    }`}
                  >
                    {newAdminFeedback.text}
                  </p>
                )}
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddAdminForm(false)}
                    className="px-2.5 py-1 rounded text-[11px] text-[#e8d9be]/75 hover:text-white cursor-pointer"
                  >
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    disabled={newAdminBusy}
                    className="px-3 py-1 rounded-md bg-[#d4af37] text-[#180816] text-[11px] font-bold hover:bg-[#e5c14a] disabled:opacity-50 cursor-pointer"
                  >
                    {newAdminBusy ? 'جاري التفعيل...' : 'تفعيل الحساب'}
                  </button>
                </div>
              </form>
            )}
          </div>
        ) : user && !isAdmin ? (
          <div className="space-y-2">
            <div className="min-w-0 space-y-0.5">
              <p className="text-xs font-bold text-amber-300 truncate">
                حساب غير مصرح له بالحفظ ({user.email || user.uid})
              </p>
              <p className="text-[11px] text-[#e8d9be]/75 leading-relaxed">
                للتصريح لهذا الحساب: سجّل أولاً بالبريد الرئيسي{' '}
                <span dir="ltr" className="font-semibold text-[#f6df8f]">
                  {BOOTSTRAP_ADMIN_EMAIL}
                </span>{' '}
                أو عبر زر Google أدناه، ثم اضغط «إضافة مدير» لتفعيله.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={authBusy}
                onClick={() => void handleGoogleSignInClick()}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#d4af37] text-[#180816] text-xs font-bold hover:bg-[#e5c14a] disabled:opacity-50 whitespace-nowrap cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>دخول بحساب Google الرئيسي</span>
              </button>
              <button
                type="button"
                onClick={() => void onSignOut()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/15 text-xs text-[#e8d9be] hover:bg-white/10 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>خروج</span>
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleEmailSignInSubmit} noValidate className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[#f6df8f]">
                تسجيل دخول المدير
              </p>
              <span className="text-[11px] text-[#e8d9be]/60">
                بالبريد وكلمة المرور
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <label className="block text-[11px] text-[#e8d9be]/80">
                البريد الإلكتروني
                <input
                  type="email"
                  dir="ltr"
                  autoComplete="email"
                  placeholder="admin@example.com"
                  value={loginEmail}
                  onChange={(e) => {
                    setLoginEmail(e.target.value);
                    if (authError) setAuthError(null);
                  }}
                  className="mt-1 w-full rounded-lg bg-[#220d1f] border border-[#d4af37]/30 px-2.5 py-1.5 text-xs text-white placeholder:text-white/30 focus:border-[#d4af37] focus:outline-none"
                />
              </label>

              <div className="block text-[11px] text-[#e8d9be]/80">
                <label htmlFor="admin-login-password" className="block">
                  كلمة المرور
                </label>
                <div className="relative mt-1">
                  <input
                    id="admin-login-password"
                    type={showPassword ? 'text' : 'password'}
                    dir="ltr"
                    autoComplete="current-password"
                    placeholder="••••••••"
                    value={loginPassword}
                    onChange={(e) => {
                      setLoginPassword(e.target.value);
                      if (authError) setAuthError(null);
                    }}
                    className="w-full rounded-lg bg-[#220d1f] border border-[#d4af37]/30 pl-8 pr-2.5 py-1.5 text-xs text-white placeholder:text-white/30 focus:border-[#d4af37] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                    className="absolute left-2 top-1/2 -translate-y-1/2 text-[#e8d9be]/60 hover:text-white cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-3.5 h-3.5" />
                    ) : (
                      <Eye className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            {authError && (
              <p
                role="alert"
                className="text-[11px] text-rose-200 bg-rose-950/60 border border-rose-500/40 rounded-md px-2.5 py-1.5"
              >
                {authError}
              </p>
            )}

            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={authBusy}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#d4af37] text-[#180816] text-xs font-bold hover:bg-[#e5c14a] disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>{authBusy ? 'جاري الدخول...' : 'تسجيل الدخول'}</span>
              </button>

              <button
                type="button"
                disabled={authBusy}
                onClick={() => void handleGoogleSignInClick()}
                className="inline-flex items-center justify-center px-2.5 py-1.5 rounded-lg border border-[#d4af37]/35 text-[11px] font-semibold text-[#e8d9be] hover:bg-white/10 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                حساب Google
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Segmented Tabs */}
      <div className="px-5 pt-3 pb-2">
        <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#271023] border border-[#d4af37]/20">
          <button
            type="button"
            onClick={() => setActiveTab('items')}
            className={`py-2 px-3 rounded-md text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'items'
                ? 'bg-[#d4af37] text-[#180816]'
                : 'text-[#e8d9be]/80 hover:text-white'
            }`}
          >
            الأصناف والأسعار ({items.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('branding')}
            className={`py-2 px-3 rounded-md text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'branding'
                ? 'bg-[#d4af37] text-[#180816]'
                : 'text-[#e8d9be]/80 hover:text-white'
            }`}
          >
            اللوجو والصورة والمعلومات
          </button>
        </div>
      </div>

      {/* Status Toast inside drawer */}
      {statusMsg && (
        <div
          role="status"
          className={`mx-5 mb-2 px-3 py-2 rounded-lg text-xs flex items-center justify-between gap-2 border ${
            statusMsg.type === 'ok'
              ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200'
              : 'bg-rose-950/60 border-rose-500/40 text-rose-200'
          }`}
        >
          <span>{statusMsg.text}</span>
          <button
            type="button"
            onClick={() => setStatusMsg(null)}
            aria-label="إخفاء الرسالة"
            className="text-current opacity-75 hover:opacity-100 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Drawer Scroll Body */}
      <div ref={scrollBodyRef} className="flex-1 overflow-y-auto px-5 pb-6 space-y-4">
        {activeTab === 'items' ? (
          <>
            {/* Focused Edit Form when an item is selected */}
            {editingId && (
              <form
                onSubmit={handleSaveEdit}
                className="p-3.5 rounded-xl bg-[#2a1126] border-2 border-[#d4af37] shadow-[0_0_20px_rgba(212,175,55,0.2)] space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-[#f6df8f]">تعديل الصنف</h3>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(null);
                      onClearSelectedItem();
                    }}
                    className="text-xs text-[#e8d9be]/70 hover:text-white cursor-pointer"
                  >
                    إلغاء
                  </button>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs text-[#e8d9be]/85">
                    اسم الصنف
                    <input
                      type="text"
                      value={editName}
                      maxLength={MENU_FIELD_LIMITS.itemNameMax}
                      onChange={(e) => setEditName(e.target.value)}
                      className="mt-1 w-full rounded-lg bg-[#140712] border border-[#d4af37]/30 px-3 py-2 text-sm text-white focus:border-[#d4af37] focus:outline-none"
                    />
                  </label>

                  <div className="grid grid-cols-2 gap-2">
                    <label className="block text-xs text-[#e8d9be]/85">
                      السعر
                      <input
                        ref={editPriceInputRef}
                        type="text"
                        inputMode="decimal"
                        value={editPrice}
                        onChange={(e) => setEditPrice(e.target.value)}
                        className="mt-1 w-full rounded-lg bg-[#140712] border border-[#d4af37]/50 px-3 py-2 text-sm text-white tabular-nums focus:border-[#f6df8f] focus:outline-none"
                      />
                    </label>

                    <label className="block text-xs text-[#e8d9be]/85">
                      الترتيب
                      <input
                        type="text"
                        inputMode="numeric"
                        value={editSortOrder}
                        onChange={(e) => setEditSortOrder(e.target.value)}
                        className="mt-1 w-full rounded-lg bg-[#140712] border border-[#d4af37]/30 px-3 py-2 text-sm text-white tabular-nums focus:border-[#d4af37] focus:outline-none"
                      />
                    </label>
                  </div>

                  <label className="block text-xs text-[#e8d9be]/85">
                    القسم
                    <select
                      value={editSection}
                      onChange={(e) => setEditSection(e.target.value as MenuSectionKey)}
                      className="mt-1 w-full rounded-lg bg-[#140712] border border-[#d4af37]/30 px-3 py-2 text-xs text-white focus:border-[#d4af37] focus:outline-none"
                    >
                      {SECTION_META.map((sec) => (
                        <option key={sec.key} value={sec.key}>
                          {sec.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="submit"
                    disabled={busy}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-4 rounded-lg bg-[#d4af37] text-[#180816] text-xs font-bold hover:bg-[#e5c14a] disabled:opacity-50 cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    <span>حفظ التعديل</span>
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      const target = items.find((i) => i.id === editingId);
                      if (target) void handleDelete(target);
                    }}
                    aria-label="حذف الصنف المحدد"
                    className="inline-flex items-center justify-center gap-1 py-2 px-3 rounded-lg bg-rose-900/60 border border-rose-500/40 text-rose-200 text-xs font-bold hover:bg-rose-800/70 disabled:opacity-50 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>حذف</span>
                  </button>
                </div>
              </form>
            )}

            {/* Add New Item Form */}
            <form
              onSubmit={handleAddItem}
              className="p-3.5 rounded-xl bg-[#220d1f] border border-[#d4af37]/25 space-y-2.5"
            >
              <h3 className="text-sm font-bold text-[#f6df8f]">إضافة صنف جديد</h3>

              <div className="grid grid-cols-[1fr_92px] gap-2">
                <label className="block text-xs text-[#e8d9be]/80">
                  اسم الصنف
                  <input
                    type="text"
                    placeholder="مثال: كنافة كراميل"
                    value={newName}
                    maxLength={MENU_FIELD_LIMITS.itemNameMax}
                    onChange={(e) => setNewName(e.target.value)}
                    className="mt-1 w-full rounded-lg bg-[#140712] border border-[#d4af37]/30 px-3 py-2 text-sm text-white placeholder:text-white/30 focus:border-[#d4af37] focus:outline-none"
                  />
                </label>

                <label className="block text-xs text-[#e8d9be]/80">
                  السعر
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="220"
                    value={newPrice}
                    onChange={(e) => setNewPrice(e.target.value)}
                    className="mt-1 w-full rounded-lg bg-[#140712] border border-[#d4af37]/30 px-3 py-2 text-sm text-white placeholder:text-white/30 tabular-nums focus:border-[#d4af37] focus:outline-none"
                  />
                </label>
              </div>

              <div className="flex items-end gap-2">
                <label className="flex-1 block text-xs text-[#e8d9be]/80">
                  القسم
                  <select
                    value={newSection}
                    onChange={(e) => setNewSection(e.target.value as MenuSectionKey)}
                    className="mt-1 w-full rounded-lg bg-[#140712] border border-[#d4af37]/30 px-2.5 py-2 text-xs text-white focus:border-[#d4af37] focus:outline-none"
                  >
                    {SECTION_META.map((sec) => (
                      <option key={sec.key} value={sec.key}>
                        {sec.label}
                      </option>
                    ))}
                  </select>
                </label>

                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#d4af37] text-[#180816] text-xs font-bold hover:bg-[#e5c14a] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>إضافة</span>
                </button>
              </div>
            </form>

            {/* Filter & Search Existing Items */}
            <div className="space-y-2 pt-1">
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#e8d9be]/50 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    aria-label="بحث في أصناف المدير"
                    placeholder="ابحث لتعديل صنف..."
                    value={itemSearch}
                    onChange={(e) => setItemSearch(e.target.value)}
                    className="w-full rounded-lg bg-[#140712] border border-[#d4af37]/25 pr-9 pl-3 py-2 text-xs text-white placeholder:text-white/35 focus:border-[#d4af37] focus:outline-none"
                  />
                </div>
                <select
                  aria-label="تصفية حسب القسم"
                  value={sectionFilter}
                  onChange={(e) =>
                    setSectionFilter(e.target.value as MenuSectionKey | 'all')
                  }
                  className="rounded-lg bg-[#140712] border border-[#d4af37]/25 px-2.5 py-2 text-xs text-white focus:border-[#d4af37] focus:outline-none max-w-[155px]"
                >
                  <option value="all">كل الأقسام</option>
                  {SECTION_META.map((sec) => (
                    <option key={sec.key} value={sec.key}>
                      {sec.label}
                    </option>
                  ))}
                </select>
              </div>

              <ul className="divide-y divide-[#d4af37]/15 rounded-xl border border-[#d4af37]/20 bg-[#140712]">
                {filteredItems.length === 0 ? (
                  <li className="p-4 text-center text-xs text-[#e8d9be]/60">
                    لا توجد أصناف مطابقة للبحث.
                  </li>
                ) : (
                  filteredItems.map((item) => (
                    <li
                      key={item.id}
                      className={`flex items-center justify-between gap-2 px-3 py-2 hover:bg-white/5 ${
                        editingId === item.id ? 'bg-[#d4af37]/15' : ''
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleStartEdit(item)}
                        className="flex-1 flex items-center justify-between gap-2 text-right cursor-pointer min-w-0"
                      >
                        <span className="inline-flex items-center gap-1.5 min-w-0">
                          <span className="text-[11px] font-bold text-[#d4af37]/75 tabular-nums shrink-0">
                            {item.sortOrder}.
                          </span>
                          <span className="text-xs font-semibold text-[#fdf7ea] truncate">
                            {item.name}
                          </span>
                        </span>
                        <span className="text-xs font-bold text-[#f6df8f] tabular-nums shrink-0">
                          {item.price}
                        </span>
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleDelete(item)}
                        aria-label={`حذف ${item.name}`}
                        className="p-1.5 rounded-md text-rose-300/80 hover:text-rose-200 hover:bg-rose-900/40 transition-colors cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </li>
                  ))
                )}
              </ul>
            </div>
          </>
        ) : (
          <form onSubmit={handleSaveBranding} className="space-y-4">
            {/* Logo Controls */}
            <div
              ref={logoBoxRef}
              className="p-3.5 rounded-xl bg-[#220d1f] border border-[#d4af37]/25 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#f6df8f]">تغيير اللوجو</h3>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleClearMediaClick('logo')}
                  className="text-[11px] text-[#e8d9be]/75 hover:text-[#f6df8f] underline cursor-pointer"
                >
                  استعادة اللوجو الأصلي
                </button>
              </div>

              <div className="flex items-center gap-2">
                <label className="flex-1 inline-flex items-center justify-center gap-2 py-2 px-3 rounded-lg border border-[#d4af37]/45 bg-[#140712] text-xs font-semibold text-[#f6df8f] hover:bg-[#d4af37]/15 cursor-pointer">
                  <Upload className="w-4 h-4" />
                  <span>رفع صورة لوجو من الجهاز</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => void handleFileUpload(e, 'logo')}
                    className="sr-only"
                  />
                </label>
              </div>

              <label className="block text-xs text-[#e8d9be]/80">
                أو رابط صورة اللوجو (URL)
                <input
                  ref={logoUrlInputRef}
                  type="text"
                  dir="ltr"
                  placeholder="https://..."
                  value={
                    draftSettings.logoUrl === 'media:logo' ? '' : draftSettings.logoUrl
                  }
                  onChange={(e) =>
                    setDraftSettings((prev) => ({ ...prev, logoUrl: e.target.value }))
                  }
                  className="mt-1 w-full rounded-lg bg-[#140712] border border-[#d4af37]/30 px-3 py-2 text-xs text-white placeholder:text-white/30 focus:border-[#d4af37] focus:outline-none"
                />
              </label>

              <label className="block text-xs text-[#e8d9be]/80">
                حجم اللوجو ({draftSettings.logoSize}px)
                <input
                  type="range"
                  min={MENU_FIELD_LIMITS.logoSizeMin}
                  max={MENU_FIELD_LIMITS.logoSizeMax}
                  value={draftSettings.logoSize}
                  onChange={(e) =>
                    setDraftSettings((prev) => ({
                      ...prev,
                      logoSize: Number(e.target.value),
                    }))
                  }
                  className="mt-1.5 w-full accent-[#d4af37]"
                />
              </label>
            </div>

            {/* Full / Banner Image Controls */}
            <div
              ref={bgBoxRef}
              className="p-3.5 rounded-xl bg-[#220d1f] border border-[#d4af37]/25 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#f6df8f]">تغيير الصورة كلها</h3>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleClearMediaClick('background')}
                  className="text-[11px] text-[#e8d9be]/75 hover:text-[#f6df8f] underline cursor-pointer"
                >
                  استعادة الصورة الأصلية
                </button>
              </div>

              <label className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg border border-[#d4af37]/45 bg-[#140712] text-xs font-semibold text-[#f6df8f] hover:bg-[#d4af37]/15 cursor-pointer">
                <ImageIcon className="w-4 h-4" />
                <span>رفع صورة جديدة للمنيو</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => void handleFileUpload(e, 'background')}
                  className="sr-only"
                />
              </label>

              <label className="block text-xs text-[#e8d9be]/80">
                أو رابط الصورة (URL)
                <input
                  type="text"
                  dir="ltr"
                  placeholder={DEFAULT_MENU_SETTINGS.backgroundUrl}
                  value={
                    draftSettings.backgroundUrl === 'media:background'
                      ? ''
                      : draftSettings.backgroundUrl
                  }
                  onChange={(e) =>
                    setDraftSettings((prev) => ({
                      ...prev,
                      backgroundUrl: e.target.value,
                    }))
                  }
                  className="mt-1 w-full rounded-lg bg-[#140712] border border-[#d4af37]/30 px-3 py-2 text-xs text-white placeholder:text-white/30 focus:border-[#d4af37] focus:outline-none"
                />
              </label>

              <div className="space-y-1.5">
                <span className="block text-xs text-[#e8d9be]/80">طريقة عرض الصورة</span>
                <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#140712] border border-[#d4af37]/20">
                  <button
                    type="button"
                    onClick={() =>
                      setDraftSettings((prev) => ({ ...prev, backgroundMode: 'hero' }))
                    }
                    className={`py-1.5 px-2 rounded text-xs font-semibold cursor-pointer ${
                      draftSettings.backgroundMode === 'hero'
                        ? 'bg-[#d4af37] text-[#180816]'
                        : 'text-[#e8d9be]/75 hover:text-white'
                    }`}
                  >
                    هيدر علوي مدمج
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setDraftSettings((prev) => ({ ...prev, backgroundMode: 'full' }))
                    }
                    className={`py-1.5 px-2 rounded text-xs font-semibold cursor-pointer ${
                      draftSettings.backgroundMode === 'full'
                        ? 'bg-[#d4af37] text-[#180816]'
                        : 'text-[#e8d9be]/75 hover:text-white'
                    }`}
                  >
                    خلفية كاملة للمنيو
                  </button>
                </div>
              </div>

              <label className="block text-xs text-[#e8d9be]/80">
                تعتيم الخلفية لوضوح الخط ({draftSettings.overlayOpacity}%)
                <input
                  type="range"
                  min={MENU_FIELD_LIMITS.overlayOpacityMin}
                  max={MENU_FIELD_LIMITS.overlayOpacityMax}
                  value={draftSettings.overlayOpacity}
                  onChange={(e) =>
                    setDraftSettings((prev) => ({
                      ...prev,
                      overlayOpacity: Number(e.target.value),
                    }))
                  }
                  className="mt-1.5 w-full accent-[#d4af37]"
                />
              </label>
            </div>

            {/* Menu Texts & Section Names */}
            <div className="p-3.5 rounded-xl bg-[#220d1f] border border-[#d4af37]/25 space-y-2.5">
              <h3 className="text-sm font-bold text-[#f6df8f]">نصوص المنيو والعناوين</h3>

              <label className="block text-xs text-[#e8d9be]/80">
                العنوان الرئيسي
                <input
                  ref={titleInputRef}
                  type="text"
                  maxLength={MENU_FIELD_LIMITS.titleMax}
                  value={draftSettings.title}
                  onChange={(e) =>
                    setDraftSettings((prev) => ({ ...prev, title: e.target.value }))
                  }
                  className="mt-1 w-full rounded-lg bg-[#140712] border border-[#d4af37]/30 px-3 py-2 text-xs text-white focus:border-[#d4af37] focus:outline-none"
                />
              </label>

              <div className="grid grid-cols-2 gap-2">
                <label className="block text-xs text-[#e8d9be]/80">
                  نص الفوتر
                  <input
                    ref={footerInputRef}
                    type="text"
                    dir="ltr"
                    maxLength={MENU_FIELD_LIMITS.footerTextMax}
                    value={draftSettings.footerText}
                    onChange={(e) =>
                      setDraftSettings((prev) => ({
                        ...prev,
                        footerText: e.target.value,
                      }))
                    }
                    className="mt-1 w-full rounded-lg bg-[#140712] border border-[#d4af37]/30 px-3 py-2 text-xs text-white focus:border-[#d4af37] focus:outline-none"
                  />
                </label>

                <label className="block text-xs text-[#e8d9be]/80">
                  رقم الهاتف
                  <input
                    ref={phoneInputRef}
                    type="text"
                    dir="ltr"
                    maxLength={MENU_FIELD_LIMITS.phoneMax}
                    value={draftSettings.phone}
                    onChange={(e) =>
                      setDraftSettings((prev) => ({ ...prev, phone: e.target.value }))
                    }
                    className="mt-1 w-full rounded-lg bg-[#140712] border border-[#d4af37]/30 px-3 py-2 text-xs text-white tabular-nums focus:border-[#d4af37] focus:outline-none"
                  />
                </label>
              </div>

              <div className="pt-1 space-y-2">
                <span className="block text-xs font-semibold text-[#f6df8f]">
                  أسماء الأقسام
                </span>
                {SECTION_META.map((sec) => (
                  <label key={sec.key} className="block text-[11px] text-[#e8d9be]/75">
                    {sec.label}
                    <input
                      ref={(el) => {
                        sectionInputRefs.current[sec.key] = el;
                      }}
                      type="text"
                      maxLength={MENU_FIELD_LIMITS.sectionTitleMax}
                      value={draftSettings.sectionTitles[sec.key]}
                      onChange={(e) =>
                        setDraftSettings((prev) => ({
                          ...prev,
                          sectionTitles: {
                            ...prev.sectionTitles,
                            [sec.key]: e.target.value,
                          },
                        }))
                      }
                      className="mt-1 w-full rounded-lg bg-[#140712] border border-[#d4af37]/30 px-3 py-1.5 text-xs text-white focus:border-[#d4af37] focus:outline-none"
                    />
                  </label>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#d4af37] text-[#180816] text-sm font-bold hover:bg-[#e5c14a] disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>حفظ التعديلات</span>
            </button>

            {/* Reset All Menu */}
            <div className="pt-2 border-t border-[#d4af37]/20">
              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-rose-500/35 text-xs text-rose-200 hover:bg-rose-950/50 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>استعادة المنيو الافتراضي بالكامل</span>
                </button>
              ) : (
                <div className="p-3 rounded-lg bg-rose-950/60 border border-rose-500/40 space-y-2 text-center">
                  <p className="text-xs text-rose-100">
                    هل أنت متأكد من استعادة جميع الأسعار والصور الأصلية؟
                  </p>
                  <div className="flex items-center justify-center gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleResetAllClick()}
                      className="px-3 py-1.5 rounded-md bg-rose-600 text-white text-xs font-bold hover:bg-rose-500 cursor-pointer"
                    >
                      تأكيد الاستعادة
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="px-3 py-1.5 rounded-md bg-white/10 text-xs text-white hover:bg-white/20 cursor-pointer"
                    >
                      إلغاء
                    </button>
                  </div>
                </div>
              )}
            </div>
          </form>
        )}
      </div>

      {/* Bottom Sticky Apply-to-Original Action */}
      <div className="px-5 py-3 border-t border-[#d4af37]/25 bg-[#140712]">
        <button
          type="button"
          disabled={busy || isApplyingToOriginal}
          onClick={() => void onApplyToOriginal()}
          className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-[#d4af37]/60 bg-[#2a1126] text-xs sm:text-sm font-bold text-[#f6df8f] hover:bg-[#3a1735] disabled:opacity-50 transition-colors cursor-pointer"
        >
          <Layers className="w-4 h-4" />
          <span>
            {isApplyingToOriginal
              ? 'جاري إنشاء الصورة الأصلية المحدّثة...'
              : 'تطبيق التعديلات على الصورة الأصلية'}
          </span>
        </button>
      </div>
    </aside>
  );
};
