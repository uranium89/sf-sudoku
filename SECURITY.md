# Security Policy

## Supported Versions

Security fixes are applied only to the latest published release series and the `main` branch.

| Version | Supported |
| :--- | :--- |
| `main` (development) | Yes |
| `0.2.x` (latest release: `0.2.0`) | Yes |
| `< 0.2.0` | No |

## Reporting a Vulnerability

Please report security vulnerabilities privately through **GitHub Private Vulnerability Reporting**:

1. Open the repository's **Security** tab at <https://github.com/uranium89/sf-sudoku/security>.
2. Click **Report a vulnerability** (or go directly to <https://github.com/uranium89/sf-sudoku/security/advisories/new>).
3. Provide as much detail as possible to help us reproduce and triage the issue:
   - Affected component (`src/core/`, `src/ui/`, build/release scripts, or GitHub Actions workflows) and version/commit
   - Clear reproduction steps or proof of concept
   - Potential impact and any suggested remediation

**Please do not report security vulnerabilities in public GitHub issues, pull requests, or discussions.**

## Response Timeline & Coordinated Disclosure

- **Acknowledgment:** We aim to acknowledge new vulnerability reports within **3 business days**.
- **Triage & Updates:** We will evaluate severity and impact and provide status updates at least every **7 days** until a resolution is ready.
- **Coordinated Disclosure:** We follow coordinated disclosure. Once a fix is prepared and validated (using a private advisory fork when appropriate), we will release a patched version, publish release notes in `CHANGELOG.md`, and coordinate public advisory disclosure with the reporter (with optional credit).
