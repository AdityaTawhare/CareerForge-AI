# CareerForge AI — Security Checklist (OWASP Top 10)

> Last reviewed: Phase 18 (November 2026)

## OWASP Top 10 (2021) Status

| # | Category | Status | Implementation |
|---|----------|--------|----------------|
| A01 | **Broken Access Control** | ✅ PASS | JWT auth middleware on all protected routes; role-based `authorize()` guard; users can only read their own data (userId scoped queries); admin routes require `role: admin` |
| A02 | **Cryptographic Failures** | ✅ PASS | Passwords hashed with bcryptjs (10 rounds); JWT signed with HS256 + secret from env; HTTPS enforced in production via reverse proxy; no sensitive data logged |
| A03 | **Injection** | ✅ PASS | Mongoose ORM prevents NoSQL injection; Zod schema validation on all API inputs; express-validator used on auth routes; no raw query string concatenation |
| A04 | **Insecure Design** | ✅ PASS | Privacy-by-design: data export & delete endpoints; consent log; password re-verify before account delete; principle of least privilege in role design |
| A05 | **Security Misconfiguration** | ✅ PASS | Helmet.js sets secure HTTP headers; CORS restricted to known origins; env secrets never committed (`.env` in `.gitignore`); MongoDB not exposed publicly |
| A06 | **Vulnerable & Outdated Components** | ⚠️ REVIEW | Run `npm audit` regularly; no known high/critical issues at time of Phase 18. See [Audit Notes](#audit-notes) |
| A07 | **Identification & Authentication Failures** | ✅ PASS | JWT expiry (1d); refresh token rotation (server-side); bcrypt for passwords; no default credentials; account lockout not yet implemented (future phase) |
| A08 | **Software & Data Integrity Failures** | ✅ PASS | No `eval()` usage; dependencies pinned in package-lock.json; no unsigned deserialization |
| A09 | **Security Logging & Monitoring** | ✅ PASS | Morgan HTTP logger; error middleware logs stack traces server-side; auth failures logged; sensitive fields excluded from logs |
| A10 | **Server-Side Request Forgery (SSRF)** | ✅ PASS | No user-controlled URLs fetched server-side; external AI calls are to known endpoints with fixed URLs only |

---

## Security Measures Summary

### Authentication & Authorization
- JWT Bearer tokens; 1-day expiry
- Role-based access: `user`, `admin`
- Password hashing: `bcryptjs` with 10 salt rounds
- Password re-verification required to delete account

### Input Validation
- Zod schemas on all API route bodies
- Mongoose schema type enforcement
- File upload validation (type + size limits)

### HTTP Security Headers (Helmet.js)
- `Content-Security-Policy`
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `Strict-Transport-Security` (HSTS)
- `X-XSS-Protection`

### Privacy & Data Protection
- GDPR-style data export (JSON download)
- Account deletion with cascade across all collections
- Consent log tracking
- PII masking in logs

### CORS Policy
- Allowed origins: `http://localhost:5173` (dev), production domain
- Credentials allowed only from known origins

---

## Audit Notes

### npm audit (Server)
Run: `cd server && npm audit --audit-level=high`

### npm audit (Client)
Run: `cd client && npm audit --audit-level=high`

### Python pip audit
Run: `cd ai-service && pip-audit` (install: `pip install pip-audit`)

---

## Recommended Future Improvements

- [ ] Rate limiting per IP (express-rate-limit)
- [ ] Account lockout after N failed login attempts
- [ ] 2FA / MFA support
- [ ] Security audit by third-party tool (Snyk / Semgrep)
- [ ] Regular automated dependency updates (Dependabot)

