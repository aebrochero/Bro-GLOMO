<div align="center">

# Bro-GLOMO · Open Cells Banking Demo

**Arquitectura de Banca Móvil estilo BBVA GLOMO construida con Open Cells, Lit 3, TypeScript Strict y Motion**

*Autoría y diseño de arquitectura: **Andrés Brochero***

![Open Cells](https://img.shields.io/badge/Open_Cells-1.3.0--rc.0-072146?style=flat-square)
![Lit 3](https://img.shields.io/badge/Lit-3.3.3-1464A5?style=flat-square)
![TypeScript](https://img.shields.io/badge/TypeScript-Strict-028484?style=flat-square)
![Motion](https://img.shields.io/badge/Motion-GPU_Micro--interactions-0f4e82?style=flat-square)
![Tests](https://img.shields.io/badge/Tests-Web_Test_Runner_%2B_Playwright-15803d?style=flat-square)

</div>

---

## Capturas de Pantalla (Flujo Móvil Real `430×840`)

<table>
  <tr>
    <td align="center" width="33%">
      <img src="docs/screenshots/01-login-co.png" alt="Login multi-país Bro-GLOMO" width="240" />
      <br />
      <strong>1. Acceso &amp; Multi-País</strong><br />
      <sub>Selector CO/MX/ES, i18n reactivo y sesión <code>tsec</code> en memoria.</sub>
    </td>
    <td align="center" width="33%">
      <img src="docs/screenshots/02-dashboard-co.png" alt="Posición Global Colombia" width="240" />
      <br />
      <strong>2. Posición Global (CO)</strong><br />
      <sub>Saldo consolidado, cuentas enmascaradas y flag <em>Bre-B / Transfiya</em>.</sub>
    </td>
    <td align="center" width="33%">
      <img src="docs/screenshots/03-transfer-biometric.png" alt="Simulador Native Bridge Biométrico" width="240" />
      <br />
      <strong>3. Native Bridge (Biometría)</strong><br />
      <sub>Confirmación 2FA simulando aprobación o rechazo nativo.</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="docs/screenshots/04-receipt-inspector.png" alt="Comprobante y Bro-GLOMO Inspector" width="240" />
      <br />
      <strong>4. Comprobante + Inspector ASO</strong><br />
      <sub>Trazas en vivo con <code>tsec</code> enmascarado e <code>Idempotency-Key</code>.</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/screenshots/05-dashboard-es-bizum.png" alt="Cambio en vivo a España EUR y Bizum" width="240" />
      <br />
      <strong>5. Cambio Multi-País (ES)</strong><br />
      <sub>Moneda <code>EUR</code>, locale <code>es-ES</code> y feature flag <em>Bizum</em> en tiempo real.</sub>
    </td>
  </tr>
</table>

---

## Bases para Principiantes: ¿Qué es Open Source, GLOMO y Open Cells?

Si estás empezando o vienes de otros frameworks (como React o Angular), aquí tienes los fundamentos clave detrás de este proyecto:

### 1. ¿Qué es el Open Source (Código Abierto)?
Es software cuyo código fuente es público bajo una licencia abierta (por ejemplo, Apache 2.0 o MIT). Cualquier persona puede leerlo, auditar su seguridad, aprender de su arquitectura real, reutilizarlo en sus proyectos y proponer mejoras. Gracias a que BBVA liberó el núcleo de su framework web como **Open Source**, hoy podemos estudiar cómo opera una plataforma bancaria global sin cajas negras.

### 2. ¿Qué es GLOMO?
**GLOMO** (*Global Mobile*) es la plataforma y aplicación de banca móvil global de **BBVA**. Su propósito es que países como Colombia, México, España o Perú compartan una misma base tecnológica, estándares de seguridad y componentes visuales reutilizables, adaptando solo las reglas locales (moneda, límites, traducciones y medios de pago como *Bre-B*, *CoDi* o *Bizum*).

### 3. ¿Qué es Open Cells?
**Open Cells** (`@open-cells/core`) es la versión *open source* del motor frontend que impulsa ese ecosistema. En lugar de atarse a un framework propietario pesado, se apoya en **estándares nativos del navegador**:
* **Web Components (Lit 3) + Shadow DOM:** Piezas visuales encapsuladas que funcionan en cualquier navegador.
* **Canales Reactivos Pub/Sub (RxJS):** Un bus de mensajes donde los componentes publican y escuchan cambios sin acoplarse entre sí.
* **Arquitectura en 3 capas (`Pages` / `UI` / `DM`):**
  * **UI (`*-ui`):** Componentes "tontos" puramente visuales. No hacen `fetch` ni tienen lógica de negocio.
  * **DM (*Data Managers*, `*-dm`):** Se comunican con las APIs del banco, transforman datos y publican resultados en los canales.
  * **Pages (`*-page`):** Orquestan la vista, reaccionan a `onPageEnter` / `onPageLeave` y conectan UI con DMs.
* **ASO + `tsec`:** Convención de servicios backend orientados a contratos uniformes (`{ data, pagination, messages }`) autenticados con un token de sesión llamado `tsec`.
* **Native Bridge:** Puente tipado que permite que la web embebida en una app móvil invoque funciones nativas del teléfono (FaceID, huella, vibración háptica, compartir comprobantes).

---

## Arquitectura de `Bro-GLOMO`

```mermaid
flowchart TB
    subgraph Shell["App Shell — @open-cells/core"]
        R["Router + Auth Interceptor (tsec)"]
        Bus["Canales RxJS Pub/Sub\n(ch_session | ch_country_config | ch_accounts | ch_toast | ch_bridge_log | ch_aso_log)"]
        I18N["@open-cells/localize (es-CO · es-MX · es-ES · en-US)"]
    end

    subgraph Pages["Pages Layer (PageMixin & PageController)"]
        P1["login-page (PageMixin)"]
        P2["dashboard-page (PageController)"]
        P3["account-detail-page (PageController)"]
        P4["transfer-page (PageController)"]
    end

    subgraph UI["UI Layer — Lit 3 + Shadow DOM"]
        U1["glomo-button-ui · glomo-account-card-ui\nglomo-transaction-item-ui · glomo-biometric-modal-ui\nglomo-toast-ui · glomo-inspector-ui"]
    end

    subgraph DM["Data Managers (Lógica y Mapeo ASO)"]
        D1["glomo-auth-dm · glomo-accounts-dm · glomo-transfers-dm"]
    end

    subgraph Infra["Infraestructura & Seguridad"]
        VAULT["session-vault.ts (tsec en memoria)"]
        ASO["ASO Mock Middleware (/aso/v1/*)"]
        BR["Native Bridge (WebView <-> Simulador)"]
    end

    R --> Pages
    Pages <--> Bus
    Pages --> UI
    UI -- "CustomEvent (composed: true)" --> Pages
    Pages --> DM
    DM <--> Bus
    DM --> VAULT
    DM --> ASO
    Pages --> BR
    BR --> Bus
```

### Mapeo al Ecosistema GLOMO Real

| Pieza en `Bro-GLOMO` | Equivalente en GLOMO / BBVA | Ubicación |
| :--- | :--- | :--- |
| **App Shell & Router** | Core SPA, `startApp()`, guards de sesión | `src/app-index.ts`, `src/router/routes.ts` |
| **Canales RxJS Pub/Sub** | Estado reactivo desacoplado (`publish` / `subscribe`) | `src/config/channels.ts` |
| **Pages (`PageMixin` & `PageController`)** | Vistas orquestadoras (`onPageEnter` / `onPageLeave`) | `src/pages/` |
| **UI Components (`*-ui`)** | Design System en Web Components (Lit 3 + Shadow DOM) | `src/components/ui/` |
| **Data Managers (`*-dm`)** | Capa de negocio, caché y mapeo DTO → Dominio | `src/components/dm/` |
| **Contratos ASO Mock** | Backend estilo ASO (`tsec`, `X-Country`, `Idempotency-Key`) | `src/mocks/aso-server.ts` |
| **Native Bridge Adapter** | Puente WebView iOS/Android + Simulador Biométrico | `src/bridge/native-bridge.ts` |
| **Multi-País & i18n** | Localización `@open-cells/localize` y feature flags | `src/config/countries.ts`, `public/locales/locales.json` |

---

## Seguridad Primero

* **Cero persistencia de tokens en Web Storage:** El token `tsec` vive exclusivamente en un *closure* privado en memoria ([`src/security/session-vault.ts`](src/security/session-vault.ts)). Nunca se guarda en `localStorage`, `sessionStorage`, cookies ni parámetros de URL.
* **Redacción automática:** Tanto `ch_session` como el **Bro-GLOMO Inspector** enmascaran el token (`•••••••• (in-memory)`) y los números de cuenta (`•••• 4821`).
* **Idempotencia transaccional:** Cada transferencia envía un `Idempotency-Key` único (`crypto.randomUUID()`), validado en el servidor mock ASO para impedir débitos duplicados.
* **Headers HTTP de seguridad:** Todas las respuestas `/aso/v1/*` incluyen `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY` y `Referrer-Policy: no-referrer`.

---

## Plus Visual con Motion (`motion`)

> [!NOTE]
> **Motion (`motion`) no forma parte del estándar oficial de GLOMO / Open Cells.** Se integró en [`src/utils/motion.ts`](src/utils/motion.ts) como un plus visual opcional para pulir la experiencia móvil (entradas suaves de tarjetas, *stagger* en listas de cuentas/movimientos, modal biométrico y toast) usando únicamente propiedades GPU (`opacity` y `transform`) y respetando automáticamente `prefers-reduced-motion: reduce`.

---

## Cómo Ejecutar y Probar

```bash
pnpm install
pnpm dev          # Servidor Vite + ASO Mock Middleware
pnpm typecheck    # Verificación TypeScript strict
pnpm lint         # ESLint 9
pnpm build        # Bundle de producción
pnpm test:unit    # Web Test Runner + OpenWC A11y (axe-core)
pnpm test:e2e     # Playwright en viewport móvil (390x844)
pnpm analyze      # Genera custom-elements.json
```

<div align="center">
  <sub>Construido por <strong>Andrés Brochero</strong> · <a href="https://github.com/aebrochero/Bro-GLOMO">github.com/aebrochero/Bro-GLOMO</a></sub>
</div>
