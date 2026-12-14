# Security Policy

## Supported Versions

MarketPulse CRM is an academic B.Tech CSE project actively maintained on the `main` branch.

| Version / Branch | Supported |
|---|---|
| `main` (latest deployed release) | Yes |
| Older commits / unmerged feature branches | No |

## Reporting a Vulnerability

If you discover a security vulnerability in MarketPulse CRM, please report it responsibly rather than disclosing it publicly.

- **Primary Contact:** `[SECURITY_CONTACT_PLACEHOLDER — replace with project maintainer security email before commercial/public release]`
- **Alternative:** Open a private security advisory in the GitHub repository (`Adarshcode04/MarketPulse-CRM` → **Security** → **Advisories**), if enabled.

When reporting a vulnerability, please include:

1. A clear description of the issue and affected component or endpoint.
2. Step-by-step reproduction instructions (without exploiting production user data).
3. Potential security impact (e.g., authentication bypass, privilege escalation, data exposure).
4. Any suggested remediation, if known.

## Responsible Disclosure Guidelines

- Do not access, modify, or delete production CRM records or user accounts belonging to others.
- Do not perform automated denial-of-service (DoS) testing against the deployed Netlify or Render services.
- Do not share credentials, JWT tokens, API keys, or vulnerability details publicly until a fix has been verified.

## Sensitive Information Handling

- Never commit `.env` files, `MONGO_URI` connection strings, `JWT_SECRET`, or `GEMINI_API_KEY` values to the repository.
- Security reports must redact any accidentally observed tokens, cookies, or database URIs.

## Expected Security Response Process

1. **Acknowledgment:** Maintainer reviews and acknowledges receipt of the report.
2. **Triage & Verification:** Reproduce the issue in an isolated local or test environment.
3. **Remediation:** Implement a fix, add regression tests (`backend/tests/`), and verify CI passes.
4. **Release & Disclosure:** Deploy the patched `main` branch and document the resolution if appropriate.
