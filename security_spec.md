# Security Specification: New Cookies Pastry Menu

## 1. Data Invariants
1. **Menu Settings (`/menus/{menuId}`)**: Publicly readable by document ID only (`get`, never `list`). Only authenticated administrators (bootstrapped admin email or `/admins/{uid}`, supporting email/password sign-in without email verification) may create or update menu settings. Every field is strictly type-checked, length-bounded, and stamped with `request.time`.
2. **Menu Items (`/menus/{menuId}/items/{itemId}`)**: Every item belongs to an existing (or atomically batch-created) parent `/menus/{menuId}` document (`existsAfter`). Prices are strictly numeric `>= 0` and `<= 1000000`. Section keys are restricted to the 5 valid menu sections. Only authenticated administrators may create, update, or delete items.
3. **Menu Media (`/menus/{menuId}/media/{mediaId}`)**: Stores compressed custom logo or background images separately from `MenuSettings`. Strictly bounded to `<= 350000` bytes and readable by exact ID (`logo` or `background`), writable only by authenticated administrators.
4. **Admins (`/admins/{userId}`)**: Contains admin emails (PII). Strictly forbidden from public reads or `list` queries; only the owner UID or another administrator may `get` a record, and only an existing administrator may create or delete records.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Item Create**: Anonymous client attempts `create` on `/menus/main/items/item1`.
2. **Non-Admin Email Spoof**: Signed-in user with a different non-admin email attempts `update` on `/menus/main`.
3. **Non-Admin Authenticated Write**: Regular signed-in user (`user@example.com`) attempts `update` on `/menus/main/items/item1`.
4. **Shadow Field Injection on Settings**: Admin attempts `update` on `/menus/main` with extra ghost field `{ isVerified: true }`.
5. **Shadow Field Injection on Item**: Admin attempts `create` on `/menus/main/items/item1` with `{ role: 'admin' }`.
6. **Negative Price Poisoning**: Admin attempts `create` on `/menus/main/items/item1` with `{ price: -50 }`.
7. **Invalid Section Enum**: Admin attempts `create` on `/menus/main/items/item1` with `{ section: 'hacked' }`.
8. **1MB String Exhaustion on Item Name**: Admin attempts `create` with `name` of 5,000 characters (`> 80`).
9. **Client-Forged Timestamp**: Admin attempts `update` on `/menus/main` with `updatedAt: new Date(0)` instead of `request.time`.
10. **ID Poisoning**: Client attempts `get` or `create` on `/menus/invalid$id!` with non-alphanumeric characters.
11. **PII Leak via Admins List**: Regular signed-in user attempts `list` on `/admins`.
12. **Self-Assigned Admin Escalation**: Regular user attempts `create` on `/admins/<ownUid>` to promote themselves.
