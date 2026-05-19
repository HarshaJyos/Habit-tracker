# LOAH — MASTER UPGRADE PROMPT
## Production-Grade Full Rebuild from Existing MVP Codebase

---

> **HOW TO USE THIS PROMPT:**
> Paste this entire document into your AI of choice (Claude, Cursor, GPT-4o, etc.), then paste your entire existing codebase after it. The AI will have complete context to upgrade every module without breaking anything.
> Replace all `[FIREBASE_XXX]` placeholders with your actual Firebase config values before pasting.

---

## SECTION 0 — CONTEXT & MISSION

You are upgrading an existing React + TypeScript + Vite + Tailwind CSS application called **LOAH** (Life Organiser & Healer) — a production-grade ADHD productivity platform.

The existing codebase (provided below this prompt) is a working MVP. It uses **localStorage only** for persistence, has **no authentication**, and is **not production-ready**. Your job is to upgrade it to a complete, production-grade application using Firebase as the backend.

**You must:**
- Preserve every existing feature and its behavior exactly as it works today
- Add all new features described in this prompt
- Implement Firebase Auth + Firestore as the data layer, replacing localStorage entirely
- Apply the new design system (colors, fonts, spacing) consistently across all components
- Ensure zero data loss, zero broken flows, zero crashes
- Write production-quality TypeScript with no `any` types where avoidable
- Never remove a feature that exists in the current codebase

**You must NOT:**
- Rewrite working logic from scratch unless explicitly told to
- Change the routing/view architecture (the `ViewState` string-based navigation stays)
- Add npm packages beyond what is listed in this prompt
- Add UI complexity to existing modules unless explicitly described below
- Use `localStorage` for any user data after this upgrade (it becomes session-only cache only)

---

## SECTION 1 — FIREBASE CONFIGURATION

### 1.1 Firebase Project Setup

Replace these placeholders with your actual Firebase config:

```typescript
// src/config/firebase.ts
import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore, enableIndexedDbPersistence } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "[FIREBASE_API_KEY]",
  authDomain: "[FIREBASE_AUTH_DOMAIN]",
  projectId: "[FIREBASE_PROJECT_ID]",
  storageBucket: "[FIREBASE_STORAGE_BUCKET]",
  messagingSenderId: "[FIREBASE_MESSAGING_SENDER_ID]",
  appId: "[FIREBASE_APP_ID]"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();

// Enable offline persistence (critical for ADHD users who lose connectivity)
enableIndexedDbPersistence(db).catch((err) => {
  if (err.code === 'failed-precondition') {
    console.warn('Offline persistence unavailable: multiple tabs open');
  } else if (err.code === 'unimplemented') {
    console.warn('Offline persistence not supported in this browser');
  }
});
```

### 1.2 Firestore Security Rules

Deploy these rules to Firebase Console → Firestore → Rules. These are the COMPLETE rules — do not modify them:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // Helper functions
    function isAuthenticated() {
      return request.auth != null;
    }

    function isOwner(userId) {
      return request.auth.uid == userId;
    }

    function isValidTimestamp(field) {
      return field is number && field > 0;
    }

    function hasRequiredFields(fields) {
      return request.resource.data.keys().hasAll(fields);
    }

    // User profiles
    match /users/{userId} {
      allow read, write: if isAuthenticated() && isOwner(userId);
    }

    // All user data lives under users/{userId}/[collection]
    // This ensures complete data isolation between users
    match /users/{userId}/{collection}/{docId} {
      allow read: if isAuthenticated() && isOwner(userId);
      allow create: if isAuthenticated() && isOwner(userId)
        && hasRequiredFields(['createdAt', 'updatedAt'])
        && isValidTimestamp(request.resource.data.createdAt);
      allow update: if isAuthenticated() && isOwner(userId)
        && request.resource.data.updatedAt > resource.data.updatedAt;
      allow delete: if isAuthenticated() && isOwner(userId);
    }

    // Block all other access
    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```

### 1.3 Firestore Data Architecture

All user data is stored under `users/{uid}/{collection}`. Collections map to existing data types:

```
users/{uid}/tasks/{taskId}
users/{uid}/routines/{routineId}
users/{uid}/habits/{habitId}
users/{uid}/journal/{entryId}
users/{uid}/notes/{noteId}
users/{uid}/projects/{projectId}
users/{uid}/dumps/{dumpId}
users/{uid}/sessions/{sessionId}
users/{uid}/pausedRoutines/{pausedId}
users/{uid}/profile (single document)
```

Each document **must** include:
```typescript
{
  ...existingFields,
  createdAt: number,      // Unix timestamp ms — immutable after creation
  updatedAt: number,      // Unix timestamp ms — updated on every write
  userId: string,         // The owner's UID — denormalized for security rules
  version: number,        // Starts at 1, increments on every update (optimistic concurrency)
}
```

### 1.4 ACID Properties Implementation

**Atomicity:** Use Firestore batch writes for any operation that touches multiple documents. Example: completing a routine must update the routine document AND create a focus session in a single batch — never two separate writes.

**Consistency:** Every document write goes through a `sanitize()` function that strips `undefined` values (Firestore rejects them) and validates required fields before writing.

**Isolation:** All reads use `onSnapshot` listeners scoped to `users/{uid}`. No cross-user queries are ever constructed.

**Durability:** `enableIndexedDbPersistence` ensures writes are persisted locally and synced when connectivity returns. UI must show a sync indicator when offline.

---

## SECTION 2 — AUTHENTICATION SYSTEM

### 2.1 Auth Flow Requirements

Build a new `AuthGate` component that wraps the entire app. The render tree is:

```
<AuthGate>
  ├── [unauthenticated] → <AuthPage> (email/password + Google OAuth)
  └── [authenticated]   → <App> (existing app, unchanged structure)
</AuthGate>
```

### 2.2 AuthPage Design

The AuthPage must match the LOAH design system (Section 3). It must NOT look like a generic Firebase auth form.

**Layout:**
- Left panel (desktop): LOAH brand mark, tagline "Your brain finally has a home.", 3 micro-testimonials from ADHD users
- Right panel: Auth form
- Mobile: Single column, brand mark top, form below

**Functionality:**
- Tab toggle: Sign In / Create Account
- Email + Password fields
- "Continue with Google" button (Google OAuth)
- "Forgot password?" link → sends Firebase password reset email
- Error messages must be human (not Firebase error codes):
  - `auth/email-already-in-use` → "That email already has an account. Try signing in."
  - `auth/wrong-password` → "Incorrect password. Try again or reset it below."
  - `auth/user-not-found` → "No account found with that email."
  - `auth/weak-password` → "Password must be at least 8 characters."
  - `auth/network-request-failed` → "No internet connection. Check your network."
- Loading state on all buttons (spinner, disabled)
- After successful sign-up: trigger onboarding flow (Section 5)
- After successful sign-in: load user data and go to dashboard

### 2.3 Session Management

```typescript
// src/hooks/useAuth.ts
import { useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth } from '../config/firebase';

export const useAuth = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  return { user, loading };
};
```

While `loading === true`, render a centered LOAH logo with a teal pulse animation — not a blank screen, not a spinner widget.

---

## SECTION 3 — DESIGN SYSTEM (APPLY TO ALL COMPONENTS)

### 3.1 Color Palette

Replace ALL existing Tailwind color usage across every component with these exact values. Use CSS custom properties defined in `index.css`. Do not hardcode hex values in components — use the variable names.

```css
/* index.css — add to :root */
:root {
  /* Primary Brand */
  --loah-teal:        #5FA8A3;
  --loah-teal-light:  #DDEBE8;
  --loah-teal-mid:    #A8D4D0;
  --loah-navy:        #2F4858;

  /* Accent */
  --loah-coral:       #FF8A5B;
  --loah-amber:       #F6C177;
  --loah-lavender:    #C7B8EA;
  --loah-sage:        #DDEBE8;

  /* Neutrals */
  --loah-mist:        #F5F7F6;
  --loah-slate:       #7D8A91;
  --loah-white:       #FFFFFF;

  /* Semantic */
  --loah-success:     #10B981;
  --loah-warning:     #F59E0B;
  --loah-error:       #EF4444;
  --loah-info:        #3B82F6;

  /* Text */
  --loah-text-primary:   #111827;
  --loah-text-secondary: #6B7280;
  --loah-text-muted:     #9CA3AF;

  /* Backgrounds */
  --loah-bg-app:      #F5F7F6;
  --loah-bg-card:     #FFFFFF;
  --loah-bg-input:    #F9FAFB;

  /* Borders */
  --loah-border:      #E5E7EB;
  --loah-border-focus:#5FA8A3;
}
```

**Tailwind config — extend with these:**
```javascript
// tailwind.config.js
module.exports = {
  theme: {
    extend: {
      colors: {
        loah: {
          teal:        '#5FA8A3',
          'teal-light':'#DDEBE8',
          'teal-mid':  '#A8D4D0',
          navy:        '#2F4858',
          coral:       '#FF8A5B',
          amber:       '#F6C177',
          lavender:    '#C7B8EA',
          sage:        '#DDEBE8',
          mist:        '#F5F7F6',
          slate:       '#7D8A91',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      borderRadius: {
        'loah': '12px',
        'loah-lg': '20px',
        'loah-xl': '28px',
      }
    }
  }
}
```

### 3.2 Typography

Add to `index.html` head:
```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
```

**Type scale (apply via Tailwind):**
```
Display:    text-4xl font-black   (page titles, hero)
Heading 1:  text-3xl font-bold    (module headers)
Heading 2:  text-xl font-bold     (section headers)
Heading 3:  text-base font-semibold (card titles)
Body:       text-sm font-normal   (default body text)
Caption:    text-xs font-medium   (labels, timestamps)
Mono:       font-mono text-sm     (timers, numbers)
```

**Rules:**
- Page/module titles: `text-loah-navy font-black`
- Section headers: `text-loah-teal font-bold`
- Body text: `text-gray-700`
- Muted/secondary: `text-loah-slate`
- Danger/error: `text-red-500`
- Success: `text-emerald-500`

### 3.3 Component Primitives

Apply these design tokens uniformly. Do not create one-off styles.

**Cards:**
```
bg-white rounded-loah border border-loah-border shadow-sm
hover:shadow-md hover:-translate-y-0.5 transition-all duration-200
```

**Inputs:**
```
bg-loah-bg-input border border-loah-border rounded-loah px-4 py-3
text-sm text-gray-900 placeholder-gray-400
focus:outline-none focus:border-loah-teal focus:ring-2 focus:ring-loah-teal/20
transition-all duration-150
```

**Primary Button:**
```
bg-loah-navy text-white rounded-loah px-5 py-2.5 text-sm font-semibold
hover:bg-loah-teal hover:shadow-md active:scale-95
transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed
```

**Secondary Button:**
```
bg-loah-teal-light text-loah-navy rounded-loah px-5 py-2.5 text-sm font-semibold
hover:bg-loah-teal-mid active:scale-95 transition-all duration-150
```

**Ghost Button:**
```
text-loah-slate hover:text-loah-navy hover:bg-loah-mist
rounded-loah px-3 py-2 text-sm font-medium transition-all duration-150
```

**Danger Button:**
```
bg-red-50 text-red-600 hover:bg-red-100 border border-red-200
rounded-loah px-4 py-2 text-sm font-semibold transition-all duration-150
```

**Tags / Badges:**
```
text-xs font-bold uppercase tracking-wide px-2 py-1 rounded-full
```
- Priority High: `bg-red-50 text-red-600`
- Priority Medium: `bg-amber-50 text-amber-600`
- Priority Low: `bg-blue-50 text-blue-600`
- Active: `bg-loah-teal-light text-loah-teal`
- Archived: `bg-gray-100 text-gray-500`

**Modal overlay:**
```
fixed inset-0 z-[100] bg-black/40 backdrop-blur-sm
flex items-center justify-center p-4
```

**Modal container:**
```
bg-white rounded-loah-xl w-full max-w-lg shadow-2xl
flex flex-col max-h-[90vh] overflow-hidden
```

### 3.4 Spacing & Layout Rules

- Page padding: `px-4 py-4 md:px-8 md:py-8`
- Card padding: `p-5 md:p-6`
- Section gap: `space-y-6`
- Form field gap: `space-y-4`
- Button row: `flex items-center gap-3`
- Grid: `grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5`

### 3.5 Animation Standards

```css
/* index.css additions */
@keyframes fadeIn {
  from { opacity: 0; transform: translateY(8px); }
  to   { opacity: 1; transform: translateY(0); }
}
@keyframes slideUp {
  from { opacity: 0; transform: translateY(24px); }
  to   { opacity: 1; transform: translateY(0); }
}
@keyframes pulse-teal {
  0%, 100% { box-shadow: 0 0 0 0 rgba(95,168,163,0.4); }
  50%       { box-shadow: 0 0 0 8px rgba(95,168,163,0); }
}
.animate-fade-in    { animation: fadeIn  0.2s ease-out forwards; }
.animate-slide-up   { animation: slideUp 0.3s ease-out forwards; }
.animate-pulse-teal { animation: pulse-teal 2s infinite; }
```

**Rules:**
- Page transitions: `animate-fade-in`
- Modal enter: `animate-slide-up`
- Loading states: teal pulse on LOAH logo mark only
- DO NOT add animations to list items, cards, or buttons beyond hover/active states
- Respect `prefers-reduced-motion`: wrap all animations in `@media (prefers-reduced-motion: no-preference)`

---

## SECTION 4 — DATA LAYER (FIREBASE HOOKS)

### 4.1 Universal Firestore Hook Pattern

Create `src/hooks/useFirestoreCollection.ts`. Every data module uses this pattern:

```typescript
import { useEffect, useState, useCallback } from 'react';
import {
  collection, query, orderBy, onSnapshot,
  addDoc, updateDoc, deleteDoc, doc,
  writeBatch, serverTimestamp, Timestamp,
  QueryConstraint
} from 'firebase/firestore';
import { db } from '../config/firebase';

// Sanitize object before writing to Firestore
// Firestore rejects undefined values — replace them with null or delete the key
function sanitize<T extends object>(obj: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(obj)
      .filter(([_, v]) => v !== undefined)
      .map(([k, v]) => [k, v === undefined ? null : v])
  ) as Partial<T>;
}

export function useFirestoreCollection<T extends { id: string }>(
  userId: string | null,
  collectionName: string,
  constraints: QueryConstraint[] = []
) {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    if (!userId) { setLoading(false); return; }

    const ref = collection(db, 'users', userId, collectionName);
    const q = query(ref, ...constraints);

    const unsub = onSnapshot(
      q,
      (snapshot) => {
        const docs = snapshot.docs.map(d => ({
          id: d.id,
          ...d.data()
        })) as T[];
        setData(docs);
        setLoading(false);
        setError(null);
      },
      (err) => {
        console.error(`[Firestore] ${collectionName}:`, err);
        setError('Failed to load data. Check your connection.');
        setLoading(false);
      }
    );

    return unsub;
  }, [userId, collectionName]);

  const add = useCallback(async (item: Omit<T, 'id'>) => {
    if (!userId) return null;
    setSyncing(true);
    try {
      const ref = collection(db, 'users', userId, collectionName);
      const now = Date.now();
      const docRef = await addDoc(ref, sanitize({
        ...item,
        userId,
        createdAt: now,
        updatedAt: now,
        version: 1,
      }));
      return docRef.id;
    } catch (e) {
      console.error('[Firestore add]', e);
      throw e;
    } finally {
      setSyncing(false);
    }
  }, [userId, collectionName]);

  const update = useCallback(async (id: string, updates: Partial<T>) => {
    if (!userId) return;
    setSyncing(true);
    try {
      const ref = doc(db, 'users', userId, collectionName, id);
      await updateDoc(ref, sanitize({
        ...updates,
        updatedAt: Date.now(),
      }) as any);
    } catch (e) {
      console.error('[Firestore update]', e);
      throw e;
    } finally {
      setSyncing(false);
    }
  }, [userId, collectionName]);

  const remove = useCallback(async (id: string) => {
    if (!userId) return;
    setSyncing(true);
    try {
      await deleteDoc(doc(db, 'users', userId, collectionName, id));
    } catch (e) {
      console.error('[Firestore delete]', e);
      throw e;
    } finally {
      setSyncing(false);
    }
  }, [userId, collectionName]);

  return { data, loading, error, syncing, add, update, remove };
}
```

### 4.2 Offline Sync Indicator

Create `src/components/SyncIndicator.tsx`. Show in the sidebar footer:

```typescript
// Shows: green dot (synced) | amber dot + "Saving..." (syncing) | red dot + "Offline" (no connection)
// Listen to window online/offline events
// Listen to syncing state from useFirestoreCollection hooks
```

Display rules:
- Synced: `●  Synced` in `text-emerald-500`
- Syncing: `● Saving...` in `text-amber-500` with pulse
- Offline: `● Offline — changes saved locally` in `text-red-500`

**CRITICAL:** Do NOT block UI interactions when offline. Firestore's offline persistence handles queuing writes. The indicator is informational only.

### 4.3 Data Migration on First Login

When a user signs in for the first time AND localStorage has existing data (from pre-auth MVP usage), offer to migrate:

```typescript
// Show a one-time modal: "We found data from a previous session. Import it to your account?"
// [Import Data] [Start Fresh]
// If Import: write all localStorage data to Firestore, clear localStorage
// If Start Fresh: clear localStorage, do nothing
// Store migration completion in user profile document so it never shows again
```

---

## SECTION 5 — ONBOARDING FLOW (NEW FEATURE)

### 5.1 Trigger

Onboarding runs once, immediately after first account creation. It is stored as `profile.onboardingComplete: boolean` in Firestore. If `true`, skip directly to Dashboard.

### 5.2 Onboarding Screens

**Screen 1 — Welcome (10 seconds max to read)**
- Large LOAH logo in teal
- Headline: "Welcome to your brain's new home."
- Subtext: "Three quick things to set up. Takes 90 seconds."
- Single CTA: "Let's go →"
- No skip option on Screen 1

**Screen 2 — ADHD Context**
- Headline: "How does your ADHD usually show up?"
- Multi-select chips (user can pick multiple):
  - Trouble starting tasks
  - Forgetting what I planned
  - Ideas I never act on
  - Routines I can't maintain
  - Everything feels urgent
  - Low energy, high intent
- Subtext: "This helps us set up the right defaults for you."
- Store selections in `profile.adhdProfile: string[]`
- CTA: "Continue →"

**Screen 3 — First Routine Setup**
- Headline: "Build your first routine."
- Subtext: "Start simple. You can always change this."
- Three preset options as large tap targets:
  - 🌅 Morning Kickstart (Drink water · Breathe · Review today's tasks — 10 min)
  - 🌙 Evening Wind-down (Brain dump · Tomorrow's tasks · Journal — 15 min)
  - ⚡ Focus Block (Single task focus session — 25 min)
- User taps one → it is pre-populated
- "Build my own" option → skips to empty routine editor
- This routine is saved to Firestore immediately
- CTA: "Create Routine →"

**Screen 4 — First Brain Dump**
- Headline: "What's in your head right now?"
- Subtext: "Type anything. It doesn't have to make sense. You can organize it later."
- Large textarea, autofocus, no character limit
- Placeholder: "Work stuff, random ideas, things you're worried about, tasks, anything..."
- CTA: "Dump it →"
- Save to Firestore as a dump document
- "Skip for now" link (small, bottom)

**Screen 5 — Done**
- Headline: "You're set up. 🎉"
- Show what was created: routine name + brain dump preview
- "Let's go to your Dashboard →"
- Set `profile.onboardingComplete: true` in Firestore

**Design rules for onboarding:**
- Full-screen overlay on top of app, `z-[200]`
- Progress dots at bottom (5 dots, current highlighted in teal)
- Back arrow on screens 2-4
- Background: `loah-navy` with subtle teal gradient
- Cards: white with `rounded-loah-xl shadow-2xl`
- No sidebar, no navigation during onboarding

---

## SECTION 6 — HOME PAGE (COMPLETE REWRITE)

**DELETE the current `components/Home.tsx` entirely.** Replace with a conversion-focused landing page.

### 6.1 Design Specification

**Above the fold (viewport height, no scroll required):**
```
Left half (desktop):
  - LOAH wordmark (Inter Black, teal)
  - H1: "Your brain isn't broken."
  - H1 continued: "Your tools were." (navy)
  - Subtext (18px, slate): "The only productivity system designed from inside
    the ADHD experience. Everything connected. Your data always yours."
  - Two CTAs:
    - Primary: "Start free — takes 30 seconds" → opens auth modal
    - Secondary: "See how it works ↓" → smooth scroll to features

Right half (desktop) / Below (mobile):
  - App screenshot or live demo preview showing the Dashboard module
  - Teal gradient frame around it
  - Small caption: "Real app. Not a mockup."
```

**Social proof strip (below fold):**
- Three short quotes (fictional but realistic for launch):
  - "First app that doesn't make me feel stupid for how my brain works."
  - "Brain dump to task in one tap. This is everything."
  - "I've tried 23 apps. LOAH is the one I actually came back to."
- Use initials + ADHD context (e.g., "— A.K., diagnosed at 28")

**Feature showcase (6 cards, 3x2 grid):**
Use the ACTUAL feature names from the app. Each card:
- Icon (lucide)
- Feature name
- One-sentence emotional benefit (not a feature description)

```
Brain Dump   → "Stop losing ideas the moment they appear."
Routines     → "Build sequences your brain will actually start."
Habits       → "Elastic goals that flex to your energy, not against it."
Tasks        → "See exactly what's overdue, today, and tomorrow."
Journal      → "Your thoughts, separate from your work."
Calendar     → "Tasks, habits, and routines in one view. No app-switching."
```

**Privacy section:**
- Headline: "Your data belongs to you. Not us."
- Body: "Every note, journal entry, and task syncs to your own Google account. Not our servers. Not sold. Not analyzed. Yours."
- Google Drive logo + lock icon

**Footer CTA:**
- Headline: "Ready to give your brain a home?"
- Primary CTA button

**Design rules:**
- Background: `loah-mist` (#F5F7F6)
- Sections alternate: mist → white → mist
- NO particle canvas animations (delete the canvas entirely)
- NO purple color anywhere on this page
- NO wellness/healing/spiritual language
- NO "transform", "healing journey", "ancient wisdom"
- Font: Inter throughout
- Hero headline: `text-5xl md:text-7xl font-black leading-tight`

---

## SECTION 7 — DASHBOARD MODULE UPGRADES

Keep all existing Dashboard functionality. Add:

### 7.1 User Profile Display
- Top of sidebar (desktop): Avatar (Google photo or initials), display name, email
- "Sign Out" option in sidebar footer (below zoom controls)
- Tapping avatar opens profile dropdown: name, email, "Account Settings", "Sign Out"

### 7.2 Account Settings Modal (New)
Accessible from avatar dropdown. Single modal with tabs:

**Profile Tab:**
- Display name (editable)
- Email (display only — Firebase email change is complex, link to Firebase Console)
- "Export my data" button → triggers JSON export of all user data
- "Delete my account" → confirmation modal → delete all Firestore data then delete Auth user

**Preferences Tab:**
- Default task duration (15 / 30 / 45 / 60 min)
- Week starts on (Monday / Sunday)
- Timer sound on/off toggle
- Show completed tasks (on/off)

**ADHD Profile Tab:**
- Re-shows the onboarding ADHD context chips
- User can update at any time
- Save to `profile.adhdProfile`

### 7.3 Data Loading States

When the app first loads after auth, data is being fetched from Firestore. Show skeleton loaders — not blank screens — for each module:

```typescript
// Skeleton pattern: use Tailwind animate-pulse with rounded rectangles
// Example for task list:
// 3x rows of: w-full h-16 bg-gray-200 rounded-loah animate-pulse
```

**Rule:** Never show an empty module with "No items found" on first load. Distinguish between "loading" and "empty".

---

## SECTION 8 — BRAIN DUMP MODULE UPGRADES

Keep all existing functionality. Add:

### 8.1 Quick Capture Keyboard Shortcut
- Global keyboard shortcut: `Cmd+Shift+D` (Mac) / `Ctrl+Shift+D` (Windows)
- Opens brain dump modal from anywhere in the app
- Works even when Brain Dump is not the current view

### 8.2 Dump Auto-Save
- As user types in the dump modal, auto-save draft to `sessionStorage` (NOT Firestore)
- If modal is accidentally closed, draft is recovered on next open
- Clear draft after successful save

### 8.3 Convert Flow Improvements
When converting a dump to any type:
1. Mark the dump as `convertedAt: Date.now()` and `convertedTo: 'task' | 'note' | ...` in Firestore
2. Do NOT delete the dump immediately — soft-delete it (set `deletedAt`) after conversion
3. The converted item should pre-populate with the dump's title and description
4. Use a Firestore batch write so the dump update and new item creation are atomic

### 8.4 Design Updates
- Card background: white with `border-l-4 border-loah-teal`
- The lightbulb icon: use `text-loah-amber`
- Convert buttons: use the loah color system (Task → teal, Note → amber, Journal → lavender, Project → navy)
- Empty state headline: "Mind still full? Start here." with teal accent

---

## SECTION 9 — TASKS MODULE UPGRADES

Keep all existing functionality. Add:

### 9.1 Batch Operations
- Checkbox on each task card (appears on hover / always visible on mobile)
- When any checkbox is checked, a "Batch Actions" bar slides up from bottom:
  - Complete all selected
  - Delete all selected
  - Move to project (dropdown)
  - Archive all selected
- Batch operations use Firestore `writeBatch()` — maximum 500 per batch (slice array if needed)

### 9.2 Recurring Task Fix
The existing recurrence code generates all instances client-side. Keep this behavior but:
- Store `seriesId` on all instances
- When updating a recurring task, ask: "Update this task only" or "Update all future tasks in this series"
- "Update all future" → query by `seriesId` and update in batch

### 9.3 Design Updates
- List view: left colored border (`border-l-4`) using task color
- Board view: column headers use loah color system
- Overdue section: `bg-red-50/50` tinted background on the entire group
- Priority indicators: colored dot (not text badge) next to task title
- Quick add input at top of each column/group: simple text input that creates task on Enter

---

## SECTION 10 — HABITS MODULE UPGRADES

Keep all existing functionality. Add:

### 10.1 Streak Recovery (Critical for ADHD)
- When a user misses a day, show a "Recover streak" button for 48 hours
- Tapping it adds a `skippedDays` entry to the habit document — streak is preserved
- Maximum 2 streak recoveries per week per habit
- Recovery days show as a different color (amber, not teal) in any future calendar view
- Copy: "Life happens. Your streak is safe." — this is an emotional design decision, not a UX one

### 10.2 Habit Check-in Reminder Logic
- If a habit has reminders AND the user has not logged it by the reminder time, send a push notification
- Use Firebase Cloud Messaging for this (Phase 2 — mark as TODO in code with comment `// TODO: FCM reminder`)
- For now: in-app reminder banner at the top of the Habits view if today's habits are unlogged by 8pm

### 10.3 Habit Calendar Heatmap
- Add a 12-week heatmap below each habit card (collapsed by default, expand on tap)
- Cells: 7 columns (days), 12 rows (weeks), each cell 8x8px with 2px gap
- Colors: empty=`bg-gray-100`, mini=`bg-loah-teal-light`, plus=`bg-loah-teal-mid`, elite=`bg-loah-teal`, skipped=`bg-amber-100`

### 10.4 Design Updates
- Elastic tier pills (Mini/Plus/Elite): use loah colors — teal-light/teal-mid/teal
- Habit color selector: show as circular swatches, not a dropdown
- Progress bar: rounded full, loah-teal fill with transition-all duration-500

---

## SECTION 11 — ROUTINE PLAYER UPGRADES

Keep all existing functionality (the timer, Web Worker, step progression, mini player). Fix and add:

### 11.1 Session Save to Firestore
The existing `handleRoutineFinish` saves to `focusSessions` in state. Change to:
1. Build the session object
2. Use `writeBatch()` to:
   - Add session to `users/{uid}/sessions`
   - Update routine `completedAt` if applicable
   - Update any linked habit progress
3. All in one atomic write

### 11.2 Timer Audio Fix
The existing sound system uses Google's sound CDN which can fail. Keep the fallback `playFallbackBeep` but load the primary sounds from Firebase Storage instead (upload the audio files):
- `gs://[bucket]/sounds/timer_start.ogg`
- `gs://[bucket]/sounds/timer_end.ogg`
- `gs://[bucket]/sounds/routine_complete.ogg`
- `gs://[bucket]/sounds/overtime_tick.ogg`
- Mark as TODO if Firebase Storage is not yet configured — fallback beeps are production-safe

### 11.3 Keyboard Controls
- `Space`: Play/Pause
- `Enter` / `→`: Complete step / next
- `←`: Previous step (if not started — within first 3 seconds)
- `Escape`: Show "Save & Quit" confirmation dialog
- Show keyboard hint bar at bottom of player: `Space to pause  ·  Enter to complete  ·  Esc to exit`

### 11.4 Design Updates
- Player background: keep `bg-zinc-950` (dark mode only for player — it is intentional)
- Progress ring: `stroke-loah-teal` (use CSS variable in SVG stroke)
- "Done" button: `bg-loah-teal text-white` instead of pure white
- Overtime state: red ring, pulsing — keep existing behavior

---

## SECTION 12 — JOURNAL MODULE UPGRADES

Keep all existing functionality. Add:

### 12.1 AI Prompt Suggestions (Optional Feature — Graceful Degradation)
- When creating a new entry, show 3 tap-to-use journal prompts below the title input
- Prompts rotate daily based on day-of-week + ADHD profile chips
- Tapping a prompt fills the title field
- Examples for "Trouble starting tasks" profile:
  - "What's one thing I kept avoiding today, and what would make it easier tomorrow?"
  - "When did I feel most in flow today? What was different?"
  - "What decision am I postponing that's quietly stressing me?"
- Store prompts as static arrays in `src/data/journalPrompts.ts` — no AI API call needed

### 12.2 Search Improvements
- Search now queries across title, content, AND tags
- Search results highlight matching text (wrap in `<mark>` with `bg-loah-amber/30`)
- Recent searches stored in `sessionStorage` (not Firestore — keep it ephemeral)

### 12.3 Design Updates
- Card mood indicator: colored left border instead of icon-only
  - awesome: `border-l-4 border-emerald-400`
  - good: `border-l-4 border-loah-teal`
  - neutral: `border-l-4 border-gray-300`
  - bad: `border-l-4 border-orange-400`
  - awful: `border-l-4 border-red-400`
- Empty state: "Nothing written yet. That's okay. Start with one sentence." with teal underline CTA

---

## SECTION 13 — NOTES MODULE (NO CHANGES TO FUNCTIONALITY)

Keep `NoteEditorModal` and `NoteCard` exactly as they are. Only apply design system changes:
- Note card background uses the note's stored color (keep this behavior)
- Ensure color picker swatches use loah palette as the first 8 options
- Pin icon: `text-loah-teal` when pinned
- Search input: apply loah input styles

---

## SECTION 14 — PROJECTS MODULE UPGRADES

Keep all existing functionality. Add:

### 14.1 Project Progress Notifications
When a project reaches 100% task completion:
- Show a congratulations toast: "🎉 [Project Name] is complete!"
- Toast style: `bg-loah-navy text-white rounded-loah-lg p-4 shadow-xl`
- Offer one-tap to mark project status as "completed"
- Auto-dismiss after 5 seconds

### 14.2 Design Updates
- Project card: colored top border (4px) using project color — not left border
- Status badge: use loah semantic colors
  - active: `bg-loah-teal-light text-loah-teal`
  - on-hold: `bg-loah-amber/20 text-amber-700`
  - completed: `bg-emerald-50 text-emerald-700`
- Priority dot: 8px circle, `bg-red-500` / `bg-amber-500` / `bg-blue-500`

---

## SECTION 15 — CALENDAR MODULE UPGRADES

Keep all existing functionality. Add:

### 15.1 Drag-to-Reschedule
- Dragging a task card in calendar view to a different day updates `task.startTime` in Firestore
- Visual feedback: opacity-50 on drag, green highlight on valid drop zones
- Use HTML5 drag-and-drop API (already used elsewhere in the codebase)

### 15.2 Design Updates
- Today's date: `bg-loah-teal text-white rounded-full`
- Task chips in calendar: colored dot + title, `bg-white border border-loah-border rounded-lg px-2 py-1`
- Habit entries: `bg-loah-teal-light text-loah-navy rounded px-2 py-1`

---

## SECTION 16 — RESTORE / TRASH MODULE UPGRADES

Keep all existing functionality. Add:

### 16.1 Auto-Delete Policy
- Items in trash for > 30 days are automatically hard-deleted on next app load
- Show "Will be permanently deleted in X days" on each trash item
- Warning: `text-red-500 text-xs`

### 16.2 Export Format
The existing export creates a JSON file. Keep this but add:
- `exportedAt` timestamp
- `appVersion: '2.0'`
- `userId` (not included in import — strip before importing to prevent cross-account contamination)

---

## SECTION 17 — LAYOUT & NAVIGATION UPGRADES

### 17.1 Sidebar Updates (Desktop)
Keep existing nav items and order. Add:

**At top of sidebar (above nav items):**
```
[Avatar / Initials circle] [Display Name]
[email address — truncated]
```
Clicking opens Account Settings modal.

**Sync indicator (between nav and zoom controls):**
```
● Synced  (emerald-500)
● Saving... (amber-500, pulsing)
● Offline (red-500)
```

**Sign out:**
Below zoom controls, above bottom edge:
```
[LogOut icon] Sign out
```
Style: ghost button, `text-loah-slate hover:text-red-500`

### 17.2 Toast Notification System (New)

Create `src/components/ToastProvider.tsx` and `src/hooks/useToast.ts`:

```typescript
// Toast types: 'success' | 'error' | 'warning' | 'info'
// Position: bottom-right on desktop, bottom-center on mobile
// Auto-dismiss: 4 seconds
// Manual dismiss: X button
// Stack up to 3 toasts

// Usage:
const { toast } = useToast();
toast.success('Routine complete! Great work.');
toast.error('Failed to save. Check your connection.');
```

Toast styles:
```
success: bg-loah-navy text-white border-l-4 border-emerald-400
error:   bg-red-50 text-red-800 border-l-4 border-red-500
warning: bg-amber-50 text-amber-800 border-l-4 border-amber-400
info:    bg-loah-teal-light text-loah-navy border-l-4 border-loah-teal
```

Replace all existing `alert()` and `confirm()` calls with toast notifications and custom confirmation modals.

### 17.3 Confirmation Dialogs

Replace ALL `window.confirm()` calls with a custom `ConfirmModal` component:
```typescript
// Props: title, message, confirmLabel, cancelLabel, variant ('danger' | 'warning')
// confirm button: danger variant → red, warning variant → amber
// Animated entrance: animate-slide-up
```

---

## SECTION 18 — PERFORMANCE & PRODUCTION REQUIREMENTS

### 18.1 React Performance Rules

**MANDATORY — Apply to ALL components:**
```typescript
// Wrap expensive computations in useMemo
const filteredTasks = useMemo(() => 
  tasks.filter(t => !t.deletedAt && !t.archivedAt),
  [tasks]
);

// Wrap callbacks in useCallback
const handleDelete = useCallback((id: string) => {
  // ...
}, [userId]);

// Use React.memo on list item components that render frequently
export const TaskCard = React.memo(({ task, onToggle, onDelete }: TaskCardProps) => {
  // ...
});
```

**List virtualization:** If any list renders > 50 items, use windowing. Add `@tanstack/react-virtual` to dependencies. Apply to: Tasks list, Journal entries, Activity module.

**Image optimization:** All user-uploaded images must be compressed before storing:
```typescript
// Use canvas to resize to max 1200px width before converting to base64
// Max file size: 500KB per image
// Show error if file > 5MB
```

### 18.2 Error Boundaries

Wrap each major module in an `ErrorBoundary`:
```typescript
// src/components/ErrorBoundary.tsx
class ErrorBoundary extends React.Component {
  // Standard error boundary
  // Fallback UI: white card with LOAH logo, "Something went wrong in this section."
  // "Refresh this section" button → resets error state
  // "Report issue" link (mailto or form)
  // Log error to console in development, to a logging service in production
}
```

Wrap: `<Dashboard>`, `<TaskModule>`, `<HabitModule>`, `<RoutinePlayer>`, `<JournalModule>`.

### 18.3 TypeScript Strictness

Add to `tsconfig.json`:
```json
{
  "compilerOptions": {
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noImplicitReturns": true,
    "exactOptionalPropertyTypes": false
  }
}
```

Fix ALL TypeScript errors that arise. Do not use `@ts-ignore` or `any` unless there is no alternative, and comment why.

### 18.4 Environment Variables

Create `.env.local` (gitignored) and `.env.example` (committed):
```
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
VITE_APP_VERSION=2.0.0
VITE_APP_ENV=development
```

Access via `import.meta.env.VITE_FIREBASE_API_KEY`. Never hardcode keys in source files.

### 18.5 Required New Dependencies

Add ONLY these to `package.json`. Do not add others without explicit instruction:

```json
{
  "dependencies": {
    "firebase": "^10.12.0",
    "@tanstack/react-virtual": "^3.0.0"
  },
  "devDependencies": {
    "vite-plugin-pwa": "^0.19.0"
  }
}
```

### 18.6 PWA Configuration

Add to `vite.config.ts`:
```typescript
import { VitePWA } from 'vite-plugin-pwa';

plugins: [
  react(),
  VitePWA({
    registerType: 'autoUpdate',
    manifest: {
      name: 'LOAH — Your Brain\'s Home',
      short_name: 'LOAH',
      theme_color: '#5FA8A3',
      background_color: '#F5F7F6',
      display: 'standalone',
      icons: [
        { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      ]
    },
    workbox: {
      globPatterns: ['**/*.{js,css,html,ico,png,svg}'],
      runtimeCaching: [
        {
          urlPattern: /^https:\/\/fonts\.googleapis\.com/,
          handler: 'CacheFirst',
          options: { cacheName: 'google-fonts', expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365 } }
        }
      ]
    }
  })
]
```

This makes LOAH installable as a PWA on mobile — critical for ADHD users who need home screen access.

---

## SECTION 19 — WHAT MUST NOT CHANGE

These things work in the current codebase. **Do not touch them:**

1. **ViewState string routing system** — the `currentView` state + `onViewChange` prop pattern. Do not add React Router. Do not change view names.
2. **Web Worker timer in RoutinePlayer** — the inlined worker blob approach works around cross-origin restrictions. Keep it exactly as-is.
3. **Drag-and-drop implementation** — all existing DnD logic in Routines, Projects, Notes, RoutinePlayer uses HTML5 drag API. Keep it. Do not swap for a library.
4. **Elastic habit tier logic** — `calculateHabitStreak`, the Mini/Plus/Elite system, and `handleUpdateHabitProgress` math. Keep exactly.
5. **Brain dump → convert flow** — the `convertingDump` + `onConvertComplete` prop chain through App.tsx. Keep the architecture.
6. **Soft delete pattern** — `deletedAt: number | undefined` on all data types. Keep this. Do not hard-delete unless user explicitly chooses "Delete Forever" from Trash.
7. **Archive pattern** — `archivedAt: number | undefined`. Keep this.
8. **Import/Export JSON** — keep the existing export shape, but add `userId: null` (stripped) to exports.
9. **UI Scale / Zoom** — the `uiScale` state + CSS `zoom` property in Layout. Keep exactly.
10. **Reminder system** — the `Reminder` type, `reminders` array on Tasks/Routines/Projects, and the reminder interval in App.tsx. Keep. Add Firebase Cloud Messaging as a TODO comment, do not implement yet.

---

## SECTION 20 — WHAT MUST BE DELETED

Remove these entirely:

1. **Canvas particle animation in Home.tsx** — delete the `canvasRef`, the `useEffect` that draws particles, and all canvas-related code
2. **Mouse position tracking in Home.tsx** — delete `mousePosition` state and `handleMouseMove`
3. **All purple/pink gradient styling on Home.tsx** — the entire color scheme of the current Home page
4. **Wellness/spiritual language** — find and delete every instance of: "healing", "healer", "transformation", "holistic", "ancient wisdom", "seekers", "mind body soul" from all copy
5. **`window.alert()` calls** — replace with toast notifications
6. **`window.confirm()` calls** — replace with `ConfirmModal` component
7. **The GEMINI_API_KEY references** — the existing codebase references Gemini. Remove all Gemini-related code and environment variables

---

## SECTION 21 — FILE STRUCTURE (AFTER UPGRADE)

```
src/
├── config/
│   └── firebase.ts              # Firebase initialization
├── hooks/
│   ├── useAuth.ts               # Auth state hook
│   ├── useFirestoreCollection.ts # Universal Firestore hook
│   ├── useToast.ts              # Toast notification hook
│   └── useOnlineStatus.ts       # Network status hook
├── components/
│   ├── auth/
│   │   ├── AuthGate.tsx         # Auth wrapper
│   │   └── AuthPage.tsx         # Sign in / Sign up page
│   ├── onboarding/
│   │   └── OnboardingFlow.tsx   # 5-screen onboarding
│   ├── ui/
│   │   ├── ToastProvider.tsx    # Toast system
│   │   ├── ConfirmModal.tsx     # Replaces window.confirm
│   │   ├── ErrorBoundary.tsx    # Module error boundaries
│   │   ├── SyncIndicator.tsx    # Online/sync status
│   │   ├── SkeletonLoader.tsx   # Loading state primitives
│   │   └── AccountSettings.tsx  # Profile/preferences modal
│   ├── [all existing components — unchanged structure]
├── data/
│   └── journalPrompts.ts        # Static prompt library
├── utils/
│   ├── sanitize.ts              # Firestore data sanitizer
│   ├── imageCompress.ts         # Image compression utility
│   └── sounds.ts                # Existing — keep as-is
└── types.ts                     # Existing — add userId, updatedAt, version fields
```

---

## SECTION 22 — IMPLEMENTATION ORDER

When implementing, follow this exact order to avoid dependency issues:

```
1. Firebase config + environment variables
2. Firestore security rules (deploy to Firebase Console)
3. useAuth hook + AuthGate component
4. AuthPage (sign in / sign up)
5. useFirestoreCollection hook
6. Update types.ts to add userId, updatedAt, version
7. Migrate App.tsx data state to Firestore hooks
8. ToastProvider + useToast (replace all alerts/confirms)
9. ConfirmModal (replace all window.confirm)
10. SyncIndicator
11. ErrorBoundary components
12. AccountSettings modal
13. Onboarding flow
14. Home page rewrite
15. Module-specific upgrades (Sections 8-16)
16. Design system application (Section 3) — do last to avoid conflicts
17. PWA config
18. Performance pass (useMemo, useCallback, React.memo)
19. TypeScript strict mode pass
20. Final: delete everything in Section 20
```

---

## SECTION 23 — QUALITY CHECKLIST

Before declaring the upgrade complete, verify every item:

**Authentication:**
- [ ] Sign up with email works
- [ ] Sign in with email works
- [ ] Google OAuth works
- [ ] Password reset email sends
- [ ] Sign out works
- [ ] Refreshing page preserves auth state
- [ ] Unauthenticated users see AuthPage, not the app

**Data:**
- [ ] Creating a task saves to Firestore
- [ ] Editing a task updates Firestore
- [ ] Deleting a task sets deletedAt (soft delete) in Firestore
- [ ] Going offline and creating a task — it syncs when back online
- [ ] Opening app in two browser tabs — data stays in sync (real-time)
- [ ] Data migration from localStorage works on first login
- [ ] Export downloads valid JSON
- [ ] Import from JSON restores all data

**Performance:**
- [ ] First meaningful paint < 2 seconds on 4G
- [ ] No re-renders on timer tick in components that don't use timer state
- [ ] No console errors in production build
- [ ] No TypeScript errors (`tsc --noEmit` passes)

**UX:**
- [ ] Onboarding shows only on first login
- [ ] Onboarding can be navigated back
- [ ] Skeleton loaders show while data loads (never blank)
- [ ] Toast notifications replace all alerts
- [ ] Confirm modals replace all window.confirm
- [ ] All modals are dismissible with Escape key
- [ ] Mobile layout tested at 375px width (iPhone SE)
- [ ] All interactive elements have accessible focus states

**Design:**
- [ ] No purple/pink colors anywhere in the app (only loah palette)
- [ ] No wellness/spiritual language in any copy
- [ ] Inter font loaded and applied globally
- [ ] All buttons use design system classes
- [ ] Consistent border-radius across all cards and inputs

---

## SECTION 24 — COPY RULES (APPLY EVERYWHERE)

Replace any instance of these phrases in ALL components, tooltips, empty states, and button labels:

| Replace | With |
|---------|------|
| "Life Organiser & Healer" | "Your brain's home." |
| "healing journey" | (delete — do not replace) |
| "holistic" | (delete) |
| "transform" / "transformation" | "build" / "improve" |
| "seekers" | "users" or (delete) |
| "mind, body and soul" | (delete) |
| "ancient wisdom" | (delete) |
| "Begin Your Journey" | "Get started — it's free" |
| "Start Your Healing Journey" | "Set up your system" |
| "Log Mood" (quick action) | "Journal" |
| "Flow" (tab label) | "Routine Player" |

Empty state copy rules (replace existing):
- Tasks empty: "Nothing due yet. Add your first task →"
- Habits empty: "No habits tracked yet. Start with one. →"
- Journal empty: "Nothing written yet. One sentence is enough. →"
- Brain Dump empty: "Mind full? Get it out here. →"
- Routines empty: "No routines yet. Build your first sequence. →"

---

## SECTION 25 — FIREBASE KEYS PLACEHOLDER BLOCK

When you paste this prompt into your AI assistant, replace the block below with your actual Firebase config:

```
╔══════════════════════════════════════════════════════════=====================╗
║  PASTE YOUR FIREBASE CONFIG HERE IN THIS FORMAT:                              ║
║                                                                               ║
║  FIREBASE_API_KEY = "AIzaSyBFXEnmOL7Kou80armm4239DbEgyKBUwy8"                 ║
║  FIREBASE_AUTH_DOMAIN = "loah-aa5f1.firebaseapp.com"                          ║
║  FIREBASE_PROJECT_ID = "loah-aa5f1"                                           ║
║  FIREBASE_STORAGE_BUCKET = "loah-aa5f1.firebasestorage.app"                   ║
║  FIREBASE_MESSAGING_SENDER_ID = "160178558249"                                ║
║  FIREBASE_APP_ID = "1:160178558249:web:b4bb299fb19b4286d99338"                ║
║  FIREBASE_MEASUREMENT_ID = "G-KX2406DY18"                                     ║
╚══════════════════════════════════════════════════════════=====================╝
```

---

## FINAL INSTRUCTION TO THE AI

You now have:
1. This complete upgrade specification
2. The full existing LOAH codebase (pasted below)
3. The Firebase configuration (pasted in Section 25)

**Your task:** Upgrade the codebase according to every specification in this document. Output the complete, production-ready upgraded code. Do not summarize what you are doing — write the actual code. Do not skip files — output every modified and new file in full.

Start with: `src/config/firebase.ts`, then `src/hooks/useAuth.ts`, then `src/components/auth/AuthGate.tsx`, then `src/components/auth/AuthPage.tsx`, then `App.tsx` (migrated to Firestore hooks), then all other files in the order specified in Section 22.

If any instruction is ambiguous, choose the implementation that:
1. Preserves existing user-visible behavior
2. Minimizes new complexity
3. Follows the design system in Section 3

--- END OF UPGRADE PROMPT ---