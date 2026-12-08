# Security Summary

**Reviewed Files**: 7 (`server.ts`, `src/server-auth.ts`, `public/mmc-store.js`, `index.html`, `admin.html`, `vite.config.ts`, `package.json`)  
**Issues Resolved**: 4  
**Dependency Audit**: Clean (`bun audit` checked 261 packages against `bun.lock` — 0 vulnerabilities found)

### Issues Resolved

| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Untrusted Link & Image URI Handling | `public/mmc-store.js`, `index.html` | 426, 4610 | Imported JSON or admin contact/image fields accepted unvalidated URI schemes (such as scriptable links or inline SVG/HTML data URIs) before rendering links and images. | High | Fixed | Added `sanitizeExternalHttpUrl` (strictly `http:` / `https:`) and `sanitizeMediaSrc` (strictly local `img/` without `..`, HTTP/HTTPS, or raster `webp`/`jpeg`/`png` base64) in shared normalization and DOM rendering. |
| Internal Data & Source Exposure in Dev Server | `server.ts` | 59, 106 | Requests targeting dotfiles or workspace root files (such as `.data/admin-auth.json` or `server.ts`) reached the development file middleware if not blocked beforehand. | High | Fixed | Added `isBlockedInternalPath` middleware before Vite and static serving to block dotfiles, `.data/`, `/src/`, traversal sequences, and server config/source files with `404`. |
| Active Token Retention After Password Change | `src/server-auth.ts`, `server.ts` | 200, 324 | Changing the admin password left older Bearer tokens from other sessions active until expiry. | Medium | Fixed | Added `revokeAllExcept(keepJti)` to the session manager and invoked it after `POST /api/admin/auth/password` updates the `scrypt` password hash. |
| Attribute Escaping Edge Case | `admin.html` | 1247 | The HTML attribute helper coerced `0` to an empty string and did not escape single quotes (`'`). | Low | Fixed | Preserved numeric `0` via explicit `null`/`undefined` checks and added `&#39;` escaping. |

### Safeguards Verified

| Area | File | How It's Protected |
|---|---|---|
| Credential Storage & Hashing | `src/server-auth.ts` | Admin passwords are never stored in plaintext; passwords are hashed with unique 16-byte random salts using Node `scrypt` and verified with `crypto.timingSafeEqual`. Environment credentials (`ADMIN_USERNAME` / `ADMIN_PASSCODE`) override local storage when set. |
| First-Run Setup vs. Hardcoded Secrets | `src/server-auth.ts`, `.env.example` | No hardcoded demo passwords exist in source code. When environment secrets are empty, `/admin.html` presents a one-time atomic bootstrap form (`flag: 'wx'`, file mode `0600`) so the tester can initialize `admin` / `admin` cleanly on the server. |
| Session Isolation & Access Control | `server.ts`, `admin.html` | Admin tokens are HMAC-SHA256 signed `Bearer` tokens tracked in server memory (`activeTokens`) and held exclusively in JavaScript runtime memory in the browser (never in `localStorage`, `sessionStorage`, or cookies). All content mutations (`PUT /api/admin/content`, `POST /api/admin/reset`, `POST /api/admin/auth/password`) require `requireAdminAuth`. |
| Brute-Force Protection & Headers | `server.ts`, `src/server-auth.ts` | Auth endpoints enforce IP-keyed sliding-window rate limiting (`429`), set `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, and `X-Robots-Tag: noindex, nofollow` on `/admin.html` and `/api/admin/*`. |
| Visitor Site Compliance | `index.html` | Public site contains zero `<form>`, `<input>`, `<iframe>`, `document.cookie`, or third-party font/tracker CDN requests; external map/social/booking links use `rel="noopener noreferrer"` and HTTP(S) sanitization. |

## PoC Verification

### 1. Malicious Link & SVG Data-URI Injection via Content Normalization

#### Summary
| Field | Value |
|---|---|
| Issue Type | Unsafe Link / Image Scheme Handling |
| Impact | High |
| Affected File | `public/mmc-store.js:426`, `index.html:4610` |
| Test Scenario | Supply `telegramUrl: "javascript:alert(document.cookie)"` and `masters[0].img: "data:image/svg+xml;base64,PHN2Zz4="` to `normalizeData` / `PUT /api/admin/content`. |

#### How It Was Fixed
Added `sanitizeExternalHttpUrl` and `sanitizeMediaSrc` inside `MMC_STORE`, invoked both on server save (`contentStore.save` -> `mmcStore.normalizeData`) and client hydration (`applyContactsFromStore`).

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Payload arrives at `mmcStore.normalizeData(dirty)` (`public/mmc-store.js:535`) | Enters `normalizeContacts` & `normalizeMaster` |
| 2 | `sanitizeExternalHttpUrl("javascript:alert(document.cookie)")` parses URL protocol (`public/mmc-store.js:431`) | Protocol is not `http:` or `https:` → returns `""` |
| 3 | `sanitizeMediaSrc("data:image/svg+xml;base64,PHN2Zz4=")` validates against `img/` and raster `webp`/`jpeg`/`png` patterns (`public/mmc-store.js:450`) | Rejects SVG data URI → resets to safe `'img/master-ivan.webp'` |
| 4 | Final rendered DOM element in `index.html:4616` (`safeUrl === ""`) hides element and removes `href` | **Handled Safely** |

#### Conclusion
**Fix Verified** - Neither tampered JSON imports nor edited social/photo fields can inject executable `javascript:` links or SVG script payloads.

### 2. Direct HTTP Access to `.data/admin-auth.json` or Server Source

#### Summary
| Field | Value |
|---|---|
| Issue Type | Sensitive File Exposure via Middleware |
| Impact | High |
| Affected File | `server.ts:59`, `server.ts:106` |
| Test Scenario | Request `GET /.data/admin-auth.json`, `GET /server.ts`, or `GET /%2e%2e/.env` against running Express + Vite server. |

#### How It Was Fixed
Registered `isBlockedInternalPath` middleware ahead of Vite and static asset handlers, decoding the path and rejecting dot-segments, `..`, `/src/`, and server source/config filenames with `404`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Request `GET /.data/admin-auth.json` enters Express app (`server.ts:106`) | Enters early guard middleware before `vite.middlewares` |
| 2 | `isBlockedInternalPath('/.data/admin-auth.json')` splits segments and sees `.data` starts with `.` (`server.ts:73`) | Returns `true` |
| 3 | Middleware responds `res.status(404).send('Not Found')` and returns without calling `next()` | **Handled Safely** |

#### Conclusion
**Fix Verified** - Credential hashes, site database JSON, environment files, and server source files cannot be fetched over HTTP.
