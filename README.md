# Bro-GLOMO — Demo del Ecosistema GLOMO / Open Cells

Demo compacta de arquitectura bancaria móvil construida por **Andrés Brochero** sobre **Open Cells** (`@open-cells/core`), **Lit 3** y **TypeScript (strict)**, replicando los patrones reales del ecosistema **GLOMO (Global Mobile) de BBVA**.

## Mapeo al Ecosistema GLOMO Real

| Pieza en `Bro-GLOMO` | Equivalente en GLOMO / BBVA | Ubicación |
| :--- | :--- | :--- |
| **App Shell & Router** | Core SPA, `startApp()`, guards de sesión | `src/app-index.ts`, `src/router/routes.ts` |
| **Canales RxJS Pub/Sub** | Comunicación reactiva desacoplada (`publish` / `subscribe`) | `src/config/channels.ts` |
| **Pages (`PageMixin` & `PageController`)** | Páginas orquestadoras con `onPageEnter` / `onPageLeave` | `src/pages/` |
| **UI Components (`*-ui`)** | Design System en Web Components (Lit 3 + Shadow DOM) | `src/components/ui/` |
| **Data Managers (`*-dm`)** | Capa de negocio, caché y mapeo DTO → Dominio | `src/components/dm/` |
| **Contratos ASO Mock** | Backend estilo ASO (`tsec`, `X-Country`, `Idempotency-Key`) | `src/mocks/aso-server.ts` |
| **Native Bridge Adapter** | Puente WebView iOS/Android + Simulador Biométrico Web | `src/bridge/native-bridge.ts` |
| **Multi-País & i18n** | Localización `@open-cells/localize` y feature flags (`CO`/`MX`/`ES`) | `src/config/countries.ts`, `public/locales/locales.json` |

## Decisiones de Seguridad

- **Cero persistencia en Web Storage:** El token de sesión `tsec` vive exclusivamente en un closure privado en memoria (`src/security/session-vault.ts`). Nunca se escribe en `localStorage`, `sessionStorage`, cookies ni URLs.
- **Redacción de trazas:** El canal `ch_session` y el panel `glomo-inspector-ui` enmascaran `tsec` (`•••••••• (in-memory)`) y números de cuenta (`•••• 4821`).
- **Idempotencia:** Todas las transferencias envían `Idempotency-Key` (`crypto.randomUUID()`), validado en el servidor mock ASO para evitar débitos duplicados.
- **Headers HTTP de seguridad:** Las respuestas `/aso/v1/*` incluyen `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY` y `Referrer-Policy: no-referrer`.

## Comandos

```bash
pnpm install
pnpm dev          # Levanta Vite + ASO Mock Middleware
pnpm typecheck    # TypeScript strict
pnpm lint         # ESLint 9
pnpm build        # Build de producción
pnpm test:unit    # Web Test Runner + OpenWC A11y
pnpm test:e2e     # Playwright en viewport móvil (390x844)
pnpm analyze      # Genera custom-elements.json
```
