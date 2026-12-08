# XSS, CSRF, CORS and HTTP Security Headers

## 1. Purpose

This document establishes browser-facing application and HTTP security requirements for DriveOptima Global.

It covers:

- Cross-Site Scripting (XSS).
- Cross-Site Request Forgery (CSRF).
- Cross-Origin Resource Sharing (CORS).
- Content Security Policy (CSP).
- Clickjacking.
- MIME-type confusion.
- Insecure transport.
- Browser storage.
- Redirect validation.
- HTTP response security.
- WebSocket origin validation.

These controls apply to web applications, administrative interfaces, browser-based APIs and embedded operational dashboards.

## 2. Security Principles

DriveOptima must:

1. Treat browser input as untrusted.
2. Encode output according to its context.
3. Avoid unsafe DOM manipulation.
4. Protect cookie-authenticated requests against CSRF.
5. Restrict cross-origin access.
6. Enforce HTTPS.
7. Apply restrictive security headers.
8. Avoid exposing authentication secrets to JavaScript.
9. Validate redirects and embedded resources.
10. Test browser security continuously.

## 3. Cross-Site Scripting

XSS occurs when attacker-controlled content executes as script within a trusted application origin.

Potential consequences include:

- Session compromise.
- Unauthorized user actions.
- Data theft.
- Account takeover.
- Administrative privilege abuse.
- Malicious content injection.

DriveOptima must defend against reflected, stored and DOM-based XSS.

## 4. Input Validation

Validate all untrusted input on the server.

Validation should cover:

- Data type.
- Maximum length.
- Allowed values.
- Expected structure.
- Encoding.
- File metadata.
- URL formats.
- Rich-text content.

Use allowlists wherever practical.

Input validation reduces attack surface but does not replace output encoding.

## 5. Output Encoding

Encode untrusted content according to the destination context.

Contexts include:

- HTML text.
- HTML attributes.
- JavaScript values.
- CSS values.
- URL parameters.

Use framework-provided safe rendering mechanisms.

Do not manually construct executable HTML or JavaScript using untrusted values.

## 6. DOM Security

Frontend code must avoid unsafe DOM operations.

Avoid:

- `innerHTML` with untrusted values.
- `outerHTML` with untrusted values.
- `document.write`.
- Dynamic script construction.
- Unsafe URL assignment.
- Untrusted event-handler attributes.

Prefer framework-managed rendering and safe DOM APIs.

Where rich HTML is genuinely required, use a maintained sanitizer with a narrowly defined allowlist.

## 7. Stored XSS Protection

Stored content may originate from:

- Driver notes.
- Shipment descriptions.
- Customer records.
- Uploaded documents.
- Support messages.
- Vehicle annotations.
- External integration payloads.
- AI-generated content.

Treat stored content as untrusted when it is displayed.

Sanitize approved rich-text content at the appropriate trust boundary and encode output at rendering time.

Never assume database storage makes content safe.

## 8. Content Security Policy

Deploy a restrictive Content Security Policy.

The policy should control:

- Script sources.
- Style sources.
- Image sources.
- Font sources.
- Connection destinations.
- Frame sources.
- Form submission destinations.
- Base URL behavior.
- Object embedding.

Use nonces or hashes for scripts where appropriate.

Avoid unrestricted `unsafe-inline` and `unsafe-eval` directives.

A deployment may initially use report-only mode to identify legitimate dependencies before enforcement.

CSP reports must be processed without logging sensitive request data.

## 9. Recommended CSP Baseline

The following is an illustrative baseline. It must be adapted to actual application assets, API endpoints, maps, identity providers and approved integrations.

```http
Content-Security-Policy:
  default-src 'self';
  base-uri 'self';
  object-src 'none';
  frame-ancestors 'none';
  form-action 'self';
  script-src 'self' 'nonce-{RANDOM_NONCE}';
  style-src 'self' 'nonce-{RANDOM_NONCE}';
  img-src 'self' data: blob: https:;
  font-src 'self' data:;
  connect-src 'self' https://api.example.com wss://api.example.com;
  frame-src 'self';
  upgrade-insecure-requests
Replace example domains with explicitly approved production origins.

Generate a cryptographically random nonce for each response where nonce-based policies are used.

Do not reuse static nonces.
10. Cross-Site Request Forgery
CSRF occurs when an attacker causes an authenticated browser to submit an unwanted request to DriveOptima.

The risk is especially relevant when authentication relies on automatically attached cookies.

Protect state-changing operations.
11. CSRF Protection Strategy
Use layered controls:
- Secure session cookies.
- Appropriate SameSite policy.
- CSRF tokens.
- Origin validation.
- Referer validation where appropriate.
- Restricted CORS.
- Reauthentication for sensitive actions.
- Idempotency controls for relevant operations.
Do not rely on SameSite cookies as the only CSRF defense for sensitive workflows.
12. CSRF Token Handling
For cookie-authenticated applications, use a well-established CSRF protection pattern.

The implementation must:
1. Generate unpredictable tokens.
2. Associate tokens with the authenticated session or approved token context.
3. Deliver tokens through a protected application mechanism.
4. Require tokens for state-changing requests.
5. Validate tokens server-side.
6. Reject missing or invalid tokens.
7. Rotate tokens when session security context changes.
Do not place CSRF tokens in URLs.

CSRF tokens are not substitutes for authentication.
13. Safe HTTP Methods
Use HTTP methods according to their semantics.

GET and HEAD must not perform state-changing operations.

Use POST, PUT, PATCH or DELETE for appropriate mutations.

Sensitive operations must not be triggered through image URLs, link previews or ordinary navigation requests.
14. Origin Validation
For sensitive browser requests, validate the request origin against the expected application origin.

Reject unexpected origins where the request requires same-origin authorization.

Referer validation may provide an additional signal when the Origin header is unavailable, but must account for legitimate privacy-related header suppression.

Do not trust arbitrary client-supplied origin information.
15. Cross-Origin Resource Sharing
CORS determines whether browser JavaScript may access responses from another origin.

CORS is not an authentication or authorization mechanism.

DriveOptima must define explicit origin policies for every environment.
16. CORS Configuration
Production CORS should:
- Allow only approved origins.
- Restrict HTTP methods.
- Restrict request headers.
- Expose only required response headers.
- Limit preflight caching appropriately.
- Avoid unnecessary wildcard permissions.
- Separate development and production policies.
Example policy:
allowed_origins = [    "https://app.driveoptima.com",    "https://admin.driveoptima.com",]



The actual configuration must use deployment-specific trusted origins.
17. Credentialed CORS
When browser requests include cookies or other credentials:
- Specify exact allowed origins.
- Enable credentials only where required.
- Never combine credentialed requests with wildcard origins.
- Validate the origin before returning credentialed responses.
- Apply CSRF protection independently.
Do not reflect arbitrary Origin headers into Access-Control-Allow-Origin.
18. HTTP Security Headers
Production responses should include appropriate security headers.

Recommended controls:
Strict-Transport-Security: max-age=31536000; includeSubDomains
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
X-Frame-Options: DENY
Permissions-Policy: camera=(), microphone=(), geolocation=()


The Permissions-Policy must be adapted to legitimate application features.

DriveOptima may require camera, microphone or geolocation permissions for approved driver and telematics workflows. Grant only the permissions necessary for the relevant application origin.

Do not enable HSTS with includeSubDomains until all affected subdomains support HTTPS reliably.

X-Frame-Options is a legacy fallback; CSP frame-ancestors should be the primary framing control.
19. HTTPS Enforcement
All production application and API traffic must use HTTPS.

Requirements:
- Redirect HTTP to HTTPS.
- Use valid certificates.
- Enable secure cookies.
- Configure trusted reverse proxies correctly.
- Reject insecure authentication endpoints.
- Monitor certificate expiration.
- Prevent mixed content.
HSTS should be enabled after HTTPS deployment has been validated.
20. Cookie Security
Authentication cookies should use:
- Secure.
- HttpOnly.
- Appropriate SameSite.
- Restricted Path.
- Minimal Domain scope.
- Explicit expiration.
Prefer host-only cookies where practical.

Do not expose session secrets through JavaScript-accessible cookies.

Cookie configuration is defined further in authentication-and-sessions.md.
21. Browser Storage
Do not store long-lived authentication secrets in:
- localStorage.
- sessionStorage.
- IndexedDB without an explicitly approved security design.
- Browser-readable application configuration.
These stores are accessible to JavaScript executing in the application origin.

Use secure server-managed sessions where appropriate.

If short-lived tokens are required by a particular architecture, document the threat model and apply additional protections.
22. Clickjacking Protection
Prevent unauthorized framing of authenticated application pages.

Use CSP:
Content-Security-Policy: frame-ancestors 'none'


If a legitimate embedding integration is required, allow only explicitly approved origins.

Do not permit arbitrary third-party framing of administrative or financial workflows.
23. MIME-Type Security
Set correct Content-Type headers.

Use:
X-Content-Type-Options: nosniff


Uploaded files must not be served as executable content from the primary authenticated application origin unless explicitly required and securely controlled.

Use separate origins for untrusted user-uploaded content where practical.
24. Redirect Security
Validate all redirect destinations.

Requirements:
- Prefer relative internal paths.
- Allowlist trusted external destinations.
- Reject dangerous URL schemes.
- Prevent protocol-relative redirect abuse.
- Normalize and validate URLs.
- Do not trust client-provided redirect parameters.
Authentication callbacks must use exact registered redirect URIs.
25. WebSocket Security
WebSocket connections must enforce:
- HTTPS-based secure WebSocket transport.
- Origin validation.
- Authentication.
- Authorization for each subscription.
- Tenant isolation.
- Message-size limits.
- Rate limits.
- Connection limits.
- Session expiration handling.
Do not assume a successfully authenticated WebSocket connection authorizes every channel or topic.

Revalidate access when subscriptions or sensitive operations change.
26. Server-Sent Events
SSE endpoints must enforce:
- Authentication.
- Tenant authorization.
- Subscription scope.
- Connection limits.
- Appropriate cache headers.
- Session expiration handling.
- Safe event serialization.
Never send sensitive information to a stream solely because the client knows an event identifier.
27. File Upload and Download Security
File endpoints must:
- Validate ownership.
- Enforce authorization.
- Limit file size.
- Validate content type.
- Inspect file content where appropriate.
- Prevent path traversal.
- Avoid executable storage.
- Use controlled download headers.
- Apply malware scanning where justified.
Sensitive downloads should use short-lived, narrowly scoped access mechanisms.
28. Third-Party Resource Restrictions
External scripts, fonts, maps and widgets introduce supply-chain and data-leakage risks.

Requirements:
- Approve external origins.
- Minimize third-party scripts.
- Prefer self-hosted dependencies where practical.
- Use Subresource Integrity for eligible external static resources.
- Restrict connection destinations.
- Review provider privacy practices.
- Avoid exposing sensitive data in third-party requests.
29. Error Handling
Error responses must not expose:
- Stack traces.
- Internal file paths.
- Session identifiers.
- Authentication tokens.
- Database credentials.
- Secret configuration.
- Internal network topology.
Return structured, safe error responses.

Record diagnostic details in appropriately protected server-side logs.
30. Environment-Specific Policies
Maintain separate browser-security configurations for:
- Local development.
- Automated testing.
- Staging.
- Production.
- Regional production deployments.
Development exceptions must never silently become production defaults.

CORS origins, CSP destinations and cookie settings must be reviewed during deployment.
31. Security Testing
Required tests include:
- Reflected XSS.
- Stored XSS.
- DOM-based XSS.
- CSP enforcement.
- CSRF token validation.
- Origin validation.
- Credentialed CORS behavior.
- Unauthorized cross-origin access.
- Clickjacking protection.
- MIME-type sniffing.
- Open redirects.
- WebSocket origin validation.
- SSE authorization.
- Secure cookie attributes.
- Mixed-content detection.
Use automated security testing and manual review for sensitive workflows.
32. Monitoring and Detection
Monitor:
- CSP violation reports.
- Repeated CSRF failures.
- Unexpected CORS requests.
- Suspicious redirect attempts.
- Authentication cookie anomalies.
- WebSocket authorization failures.
- Unusual browser-origin patterns.
- Security-header regressions.
Avoid storing sensitive request bodies or authentication material in security reports.
33. Production Acceptance Criteria
- [ ] Reflected, stored and DOM XSS protections are tested.
- [ ] Output encoding is enforced.
- [ ] Unsafe DOM operations are controlled.
- [ ] CSP is deployed and validated.
- [ ] CSRF protection is enabled where required.
- [ ] State-changing GET operations are prohibited.
- [ ] CORS uses explicit trusted origins.
- [ ] Credentialed CORS is restricted.
- [ ] HTTPS is enforced.
- [ ] HSTS is configured appropriately.
- [ ] Secure cookie attributes are verified.
- [ ] Clickjacking protections are active.
- [ ] MIME-type protections are active.
- [ ] Redirect destinations are validated.
- [ ] WebSocket origins and subscriptions are authorized.
- [ ] SSE streams enforce tenant permissions.
- [ ] Uploads and downloads are protected.
- [ ] Security monitoring is operational.
34. Implementation Status
This document defines the target browser and HTTP security requirements for DriveOptima Global.

Actual CSP directives, CORS origins, cookie attributes and browser permissions must be validated against the deployed frontend, authentication architecture and approved integrations.

A security header being present does not prove the application is protected. Its configuration and behavior must be tested against realistic attack scenarios.
