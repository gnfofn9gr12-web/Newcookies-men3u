import { getApps, initializeApp } from 'firebase/app';
import { createUserWithEmailAndPassword, getAuth, signOut, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  DEFAULT_MENU_ITEMS,
  DEFAULT_MENU_SETTINGS,
  MENU_FIELD_LIMITS,
  applyItemOrderUpdate,
  normalizeLegacyTenStepSortOrders,
  sanitizeMenuItemInput,
  sanitizeMenuSettingsInput,
} from '../data/defaultMenu';
import firebaseConfig from '../../firebase-applet-config.json';
import { OperationType, db, handleFirestoreError } from '../firebase';
import type { MenuItemData, MenuSectionKey, MenuSettingsData } from '../types/menu';

export const MENU_DOC_ID = 'main';
export const BOOTSTRAP_ADMIN_EMAIL = 'gnfofn9gr12@gmail.com';

const menuDocRef = () => doc(db, 'menus', MENU_DOC_ID);
const itemsColRef = () => collection(db, 'menus', MENU_DOC_ID, 'items');
const itemDocRef = (itemId: string) => doc(db, 'menus', MENU_DOC_ID, 'items', itemId);
export type MenuMediaId = 'logo' | 'background' | 'original';

const mediaDocRef = (mediaId: MenuMediaId) =>
  doc(db, 'menus', MENU_DOC_ID, 'media', mediaId);

const EMAIL_REGEX = /^[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}$/;

export async function checkUserIsAdmin(user: User | null): Promise<boolean> {
  if (!user) return false;
  const email = (user.email ?? user.providerData?.[0]?.email ?? '').trim().toLowerCase();
  if (email === BOOTSTRAP_ADMIN_EMAIL.toLowerCase()) {
    return true;
  }
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    if (snap.exists()) return true;
  } catch (error) {
    if (!email) {
      handleFirestoreError(error, OperationType.GET, `admins/${user.uid}`);
    }
  }
  if (!email || !EMAIL_REGEX.test(email)) return false;

  const invitePath = `adminInvites/${email}`;
  try {
    const inviteSnap = await getDoc(doc(db, 'adminInvites', email));
    return inviteSnap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, invitePath);
  }
}

export async function authorizeAdminAccount(input: {
  email: string;
  password?: string;
  addedByUid: string;
}): Promise<{ createdAuthUser: boolean }> {
  const cleanEmail = input.email.trim().toLowerCase();
  if (!EMAIL_REGEX.test(cleanEmail)) {
    throw new Error('صيغة البريد الإلكتروني غير صحيحة.');
  }

  const password = input.password ?? '';
  if (password && password.length < 6) {
    throw new Error('كلمة المرور يجب أن تكون 6 أحرف على الأقل.');
  }

  const inviteRef = doc(db, 'adminInvites', cleanEmail);
  const existingInvite = await getDoc(inviteRef);
  if (!existingInvite.exists()) {
    try {
      await setDoc(inviteRef, {
        email: cleanEmail,
        addedBy: input.addedByUid,
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `adminInvites/${cleanEmail}`);
    }
  }

  if (!password) {
    return { createdAuthUser: false };
  }

  const secondaryApp =
    getApps().find((app) => app.name === 'adminHelper') ??
    initializeApp(firebaseConfig, 'adminHelper');
  const secondaryAuth = getAuth(secondaryApp);

  try {
    const cred = await createUserWithEmailAndPassword(secondaryAuth, cleanEmail, password);
    try {
      await setDoc(doc(db, 'admins', cred.user.uid), {
        email: cleanEmail,
        addedBy: input.addedByUid,
        createdAt: serverTimestamp(),
      });
    } finally {
      await signOut(secondaryAuth);
    }
    return { createdAuthUser: true };
  } catch (error: unknown) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code ?? '')
        : '';
    if (code === 'auth/email-already-in-use') {
      return { createdAuthUser: false };
    }
    if (code === 'auth/operation-not-allowed') {
      throw new Error(
        'تم تفعيل البريد في القائمة، لكن يجب تفعيل خيار Email/Password من Firebase Console لإنشاء كلمة مرور.'
      );
    }
    throw error;
  }
}

export function subscribeToMenuSettings(
  onData: (settings: MenuSettingsData, existsInCloud: boolean) => void
): Unsubscribe {
  const path = `menus/${MENU_DOC_ID}`;
  return onSnapshot(
    menuDocRef(),
    (snap) => {
      if (!snap.exists()) {
        onData(DEFAULT_MENU_SETTINGS, false);
        return;
      }
      const d = snap.data();
      const parsed: MenuSettingsData = {
        title: typeof d.title === 'string' ? d.title : DEFAULT_MENU_SETTINGS.title,
        brandTopScript:
          typeof d.brandTopScript === 'string'
            ? d.brandTopScript
            : DEFAULT_MENU_SETTINGS.brandTopScript,
        brandMainText:
          typeof d.brandMainText === 'string'
            ? d.brandMainText
            : DEFAULT_MENU_SETTINGS.brandMainText,
        footerText:
          typeof d.footerText === 'string'
            ? d.footerText
            : DEFAULT_MENU_SETTINGS.footerText,
        phone: typeof d.phone === 'string' ? d.phone : DEFAULT_MENU_SETTINGS.phone,
        logoUrl: typeof d.logoUrl === 'string' ? d.logoUrl : '',
        logoSize:
          typeof d.logoSize === 'number' ? d.logoSize : DEFAULT_MENU_SETTINGS.logoSize,
        backgroundUrl:
          typeof d.backgroundUrl === 'string'
            ? d.backgroundUrl
            : DEFAULT_MENU_SETTINGS.backgroundUrl,
        backgroundMode: d.backgroundMode === 'full' ? 'full' : 'hero',
        overlayOpacity:
          typeof d.overlayOpacity === 'number'
            ? d.overlayOpacity
            : DEFAULT_MENU_SETTINGS.overlayOpacity,
        sectionTitles: {
          easternRight:
            d.sectionTitles?.easternRight ||
            DEFAULT_MENU_SETTINGS.sectionTitles.easternRight,
          easternMiddle:
            d.sectionTitles?.easternMiddle ||
            DEFAULT_MENU_SETTINGS.sectionTitles.easternMiddle,
          easternMixed:
            d.sectionTitles?.easternMixed ||
            DEFAULT_MENU_SETTINGS.sectionTitles.easternMixed,
          western:
            d.sectionTitles?.western || DEFAULT_MENU_SETTINGS.sectionTitles.western,
          tortes: d.sectionTitles?.tortes || DEFAULT_MENU_SETTINGS.sectionTitles.tortes,
        },
      };
      onData(parsed, true);
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export function subscribeToMenuItems(
  onData: (items: MenuItemData[], hasCloudItems: boolean) => void
): Unsubscribe {
  const path = `menus/${MENU_DOC_ID}/items`;
  const q = query(itemsColRef(), where('price', '>=', 0), limit(250));
  return onSnapshot(
    q,
    (snapshot) => {
      if (snapshot.empty) {
        onData(DEFAULT_MENU_ITEMS, false);
        return;
      }
      const items: MenuItemData[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          name: String(d.name ?? ''),
          price: Number(d.price ?? 0),
          section: d.section as MenuSectionKey,
          sortOrder: Number(d.sortOrder ?? 0),
        };
      });
      onData(normalizeLegacyTenStepSortOrders(items), true);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeToMenuMedia(
  mediaId: MenuMediaId,
  onData: (dataUrl: string | null) => void
): Unsubscribe {
  const path = `menus/${MENU_DOC_ID}/media/${mediaId}`;
  return onSnapshot(
    mediaDocRef(mediaId),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      const dataUrl = snap.data()?.dataUrl;
      onData(typeof dataUrl === 'string' ? dataUrl : null);
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export async function ensureCloudSeeded(
  uid: string,
  currentSettings: MenuSettingsData,
  currentItems: MenuItemData[]
): Promise<void> {
  const menuSnap = await getDoc(menuDocRef());
  const itemsSnap = await getDocs(query(itemsColRef(), limit(1)));
  if (menuSnap.exists() && !itemsSnap.empty) return;

  const validatedSettings = sanitizeMenuSettingsInput(currentSettings);
  if (!validatedSettings.ok) {
    throw new Error(validatedSettings.error);
  }

  const batch = writeBatch(db);
  if (!menuSnap.exists()) {
    batch.set(menuDocRef(), {
      ...validatedSettings.data,
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
  }

  if (itemsSnap.empty) {
    for (const item of currentItems.slice(0, 250)) {
      const validItem = sanitizeMenuItemInput(item);
      if (validItem.ok) {
        batch.set(itemDocRef(item.id), {
          ...validItem.data,
          updatedAt: serverTimestamp(),
        });
      }
    }
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `menus/${MENU_DOC_ID}`);
  }
}

export async function saveMenuSettingsToCloud(
  settings: MenuSettingsData,
  uid: string,
  currentItems: MenuItemData[]
): Promise<void> {
  const validated = sanitizeMenuSettingsInput(settings);
  if (!validated.ok) {
    throw new Error(validated.error);
  }

  await ensureCloudSeeded(uid, validated.data, currentItems);

  const path = `menus/${MENU_DOC_ID}`;
  try {
    await setDoc(menuDocRef(), {
      ...validated.data,
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function upsertMenuItemToCloud(
  item: MenuItemData,
  uid: string,
  currentSettings: MenuSettingsData,
  currentItems: MenuItemData[]
): Promise<void> {
  const validated = sanitizeMenuItemInput(item);
  if (!validated.ok) {
    throw new Error(validated.error);
  }

  await ensureCloudSeeded(uid, currentSettings, currentItems);

  const normalizedItem: MenuItemData = { id: item.id, ...validated.data };
  const { changedItems } = applyItemOrderUpdate(currentItems, normalizedItem);

  if (changedItems.length <= 1) {
    const target = changedItems[0] ?? normalizedItem;
    const path = `menus/${MENU_DOC_ID}/items/${target.id}`;
    try {
      await setDoc(itemDocRef(target.id), {
        name: target.name,
        price: target.price,
        section: target.section,
        sortOrder: target.sortOrder,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
    return;
  }

  const batch = writeBatch(db);
  for (const changed of changedItems) {
    batch.set(itemDocRef(changed.id), {
      name: changed.name,
      price: changed.price,
      section: changed.section,
      sortOrder: changed.sortOrder,
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `menus/${MENU_DOC_ID}/items`);
  }
}

export async function deleteMenuItemFromCloud(
  itemId: string,
  uid: string,
  currentSettings: MenuSettingsData,
  currentItems: MenuItemData[]
): Promise<void> {
  await ensureCloudSeeded(uid, currentSettings, currentItems);

  const path = `menus/${MENU_DOC_ID}/items/${itemId}`;
  try {
    await deleteDoc(itemDocRef(itemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveMenuMediaToCloud(
  mediaId: 'logo' | 'background',
  dataUrl: string,
  mimeType: string,
  uid: string,
  currentSettings: MenuSettingsData,
  currentItems: MenuItemData[]
): Promise<void> {
  if (dataUrl.length > MENU_FIELD_LIMITS.mediaDataUrlMax) {
    throw new Error('حجم الصورة يتجاوز الحد المسموح به.');
  }

  await ensureCloudSeeded(uid, currentSettings, currentItems);

  const path = `menus/${MENU_DOC_ID}/media/${mediaId}`;
  try {
    await setDoc(mediaDocRef(mediaId), {
      dataUrl,
      mimeType: mimeType.slice(0, 60),
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });

    const nextSettings: MenuSettingsData = {
      ...currentSettings,
      logoUrl: mediaId === 'logo' ? 'media:logo' : currentSettings.logoUrl,
      backgroundUrl:
        mediaId === 'background' ? 'media:background' : currentSettings.backgroundUrl,
    };
    await saveMenuSettingsToCloud(nextSettings, uid, currentItems);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function clearMenuMediaInCloud(
  mediaId: 'logo' | 'background',
  uid: string,
  currentSettings: MenuSettingsData,
  currentItems: MenuItemData[]
): Promise<void> {
  const path = `menus/${MENU_DOC_ID}/media/${mediaId}`;
  try {
    await deleteDoc(mediaDocRef(mediaId));
    const nextSettings: MenuSettingsData = {
      ...currentSettings,
      logoUrl: mediaId === 'logo' ? '' : currentSettings.logoUrl,
      backgroundUrl:
        mediaId === 'background'
          ? DEFAULT_MENU_SETTINGS.backgroundUrl
          : currentSettings.backgroundUrl,
    };
    await saveMenuSettingsToCloud(nextSettings, uid, currentItems);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveGeneratedOriginalToCloud(
  dataUrl: string,
  mimeType: string,
  uid: string,
  currentSettings: MenuSettingsData,
  currentItems: MenuItemData[]
): Promise<void> {
  if (dataUrl.length > MENU_FIELD_LIMITS.mediaDataUrlMax) {
    throw new Error('حجم الصورة يتجاوز الحد المسموح به للحفظ السحابي.');
  }

  await ensureCloudSeeded(uid, currentSettings, currentItems);

  const path = `menus/${MENU_DOC_ID}/media/original`;
  try {
    await setDoc(mediaDocRef('original'), {
      dataUrl,
      mimeType: mimeType.slice(0, 60),
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function clearGeneratedOriginalInCloud(): Promise<void> {
  const path = `menus/${MENU_DOC_ID}/media/original`;
  try {
    await deleteDoc(mediaDocRef('original'));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function resetMenuInCloud(uid: string): Promise<void> {
  const path = `menus/${MENU_DOC_ID}`;
  try {
    const existingItems = await getDocs(query(itemsColRef(), limit(250)));
    const batch = writeBatch(db);

    for (const docSnap of existingItems.docs) {
      batch.delete(docSnap.ref);
    }
    batch.delete(mediaDocRef('logo'));
    batch.delete(mediaDocRef('background'));
    batch.delete(mediaDocRef('original'));

    batch.set(menuDocRef(), {
      ...DEFAULT_MENU_SETTINGS,
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });

    for (const item of DEFAULT_MENU_ITEMS) {
      batch.set(itemDocRef(item.id), {
        name: item.name,
        price: item.price,
        section: item.section,
        sortOrder: item.sortOrder,
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
