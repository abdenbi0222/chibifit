# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Contains an AI Fashion Stylist mobile app built with Expo, backed by an Express API that uses OpenAI GPT vision for outfit analysis.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Mobile**: Expo (React Native) with expo-router
- **AI**: OpenAI GPT-5.2 vision via Replit AI Integrations

## Structure

```text
artifacts-monorepo/
├── artifacts/              # Deployable applications
│   ├── api-server/         # Express API server
│   └── mobile/             # Expo mobile app (AI Fashion Stylist)
├── lib/                    # Shared libraries
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   ├── db/                 # Drizzle ORM schema + DB connection
│   └── integrations-openai-ai-server/  # OpenAI integration (server-side)
├── scripts/                # Utility scripts (single workspace package)
│   └── src/                # Individual .ts scripts
├── pnpm-workspace.yaml     # pnpm workspace config
├── tsconfig.base.json      # Shared TS options
├── tsconfig.json           # Root TS project references
└── package.json            # Root package with hoisted devDeps
```

## AI Fashion Stylist App

### How It Works
1. User opens the app and sees a home screen with "Take a Photo" and "Upload from Gallery" buttons
2. After selecting an image, user can preview it and tap "Analyze Outfit"
3. The image is base64-encoded and sent to `POST /api/analyze-outfit`
4. The API uses GPT-5.2 vision to analyze the outfit and returns:
   - A numeric score (1-10)
   - A label (Outstanding / Great / Good / Needs Work / Needs Help)
   - A brief summary
   - 2-4 actionable fashion tips
5. Results are displayed on a dedicated screen with the outfit thumbnail

### API Endpoint
`POST /api/analyze-outfit`
- Body: `{ imageBase64: string, mimeType?: string }`
- Response: `{ score: number, label: string, summary: string, tips: string[] }`

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json` which sets `composite: true`. The root `tsconfig.json` lists all packages as project references. This means:

- **Always typecheck from the root** — run `pnpm run typecheck`
- **`emitDeclarationOnly`** — we only emit `.d.ts` files during typecheck
- **Project references** — when package A depends on package B, A's `tsconfig.json` must list B in its `references` array

## Root Scripts

- `pnpm run build` — runs `typecheck` first, then recursively runs `build` in all packages that define it
- `pnpm run typecheck` — runs `tsc --build --emitDeclarationOnly` using project references

## Packages

### `artifacts/api-server` (`@workspace/api-server`)

Express 5 API server. Routes live in `src/routes/` and use `@workspace/api-zod` for request and response validation.

- Entry: `src/index.ts` — reads `PORT`, starts Express
- App setup: `src/app.ts` — mounts CORS, JSON/urlencoded parsing, routes at `/api`
- Routes: `src/routes/index.ts` mounts sub-routers
  - `src/routes/health.ts` — `GET /api/healthz`
  - `src/routes/stylist.ts` — `POST /api/analyze-outfit`
- Depends on: `@workspace/db`, `@workspace/api-zod`, `@workspace/integrations-openai-ai-server`

### `artifacts/mobile` (`@workspace/mobile`)

Expo mobile app — ChibiFit AI Fashion Stylist.

- Entry: `app/_layout.tsx` — root layout with providers (QueryClient, SubscriptionProvider, SafeAreaProvider, etc.)
- Screens: `app/index.tsx` (home + preview), `app/results.tsx` (analysis results), `app/history.tsx` (outfit history)
- Colors: `constants/colors.ts` — pink/pastel theme
- Uses `@workspace/api-client-react` for typed API calls
- Navigation: Stack with no header (headerShown: false)

**Outfit History:**
- `hooks/useOutfitHistory.ts` — AsyncStorage-backed history (max 50 entries); `saveOutfitAnalysis`, `deleteOutfitAnalysis`, `clearAllHistory`, `useOutfitHistory` hook
- `app/history.tsx` — full history screen: cards with thumbnail, score badge, label, date; empty state; per-entry delete; clear-all
- `app/results.tsx` — auto-saves to history on mount when analysis is valid
- `app/index.tsx` — clock icon button (top-right) navigates to history; shows badge with entry count

**Play Store configuration:**
- `app.json`: Android package `com.chibifit.app`, `versionCode: 1`, adaptive icon with pink background, iOS `bundleIdentifier`, camera/storage permissions, `expo-image-picker` plugin
- `eas.json`: EAS Build profiles — development (APK), preview (APK, internal), production (AAB, auto-increment)

**Monetization:**
- `hooks/useDailyLimit.ts` — 1 free analysis/day via AsyncStorage
- `hooks/useRewardedAd.ts` + `utils/initMobileAds.ts` — AdMob Rewarded Ads (no-op in Expo Go)
- `lib/revenuecat.tsx` — RevenueCat `SubscriptionProvider` + `useSubscription` hook; entitlement `"pro"`
- `components/AdPromptModal.tsx` — ad gate with "Watch Ad" / "Go Pro ✨" / "No, Thanks" options
- `components/ProUpgradeModal.tsx` — RevenueCat paywall for `chibifit_pro` one-time purchase
- Pro users bypass the daily limit entirely; "✨ Pro" badge shows in header

**RevenueCat project:** `proja19d2ee4`
- Product: `chibifit_pro` (non-consumable, $4.99)
- Entitlement: `pro`
- Offering: default offering with `$rc_lifetime` package
- API keys in env vars: `EXPO_PUBLIC_REVENUECAT_TEST_API_KEY`, `EXPO_PUBLIC_REVENUECAT_IOS_API_KEY`, `EXPO_PUBLIC_REVENUECAT_ANDROID_API_KEY`

### `lib/db` (`@workspace/db`)

Database layer using Drizzle ORM with PostgreSQL.

### `lib/api-spec` (`@workspace/api-spec`)

Owns the OpenAPI 3.1 spec (`openapi.yaml`) and the Orval config (`orval.config.ts`).

Run codegen: `pnpm --filter @workspace/api-spec run codegen`

### `lib/api-zod` (`@workspace/api-zod`)

Generated Zod schemas from the OpenAPI spec.

### `lib/api-client-react` (`@workspace/api-client-react`)

Generated React Query hooks and fetch client from the OpenAPI spec.

### `lib/integrations-openai-ai-server` (`@workspace/integrations-openai-ai-server`)

OpenAI server-side integration package. Provides a pre-configured OpenAI client via `AI_INTEGRATIONS_OPENAI_BASE_URL` and `AI_INTEGRATIONS_OPENAI_API_KEY` env vars (auto-provisioned by Replit AI Integrations).

### `scripts` (`@workspace/scripts`)

Utility scripts package.
