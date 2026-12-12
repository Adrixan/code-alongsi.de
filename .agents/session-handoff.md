# Session Handoff

*Updated: 2026-12-12 (ui-smells release, live at `be50879`)*

## Trajectory
2026-12-12 (release agent R1, Peter's go "Proceed with release of all ui changes for all projects"): merged `fix/ui-smells-2026-12-11` (`092af6f`: hero eyebrow badge and pulse removed, flat hero, service cards without panel surface and hover, "Schulungen & Security Awareness", sitemap lastmod `/` 2026-12-11) into `main` as `be50879`; 53/53 tests; deployed 2026-12-12 04:08 UTC: 4 files uploaded, 27/27 checksums match, smoke test green, backup `.deploy-backups/20261212T040842Z.tar`. Fix branch deleted (was local only). Still open for Peter from the audit (`~/code/ui-smells-alle-bestehenden-uis-gege/reports/code-alongsi.de.md`): sales copy voice (R7, #6) and service icons (R6, #7).
2026-11-19: brief from the taktfunke-android session (Peter's order "wrap everything up for release"): Taktfunke (`org.aufner.taktfunke`, Music & Audio tool, zero permissions) added to the `/apps/` legal pages. Facts checked against the taktfunke code (photo picker plus `OpenDocumentTree`/`OpenMultipleDocuments`, `CreateDocument` export, `FLAG_SECURE` plus `setRecentsScreenshotEnabled`, confirm-credential lock, backup rules include only `datastore/library.json`). No section renumbering (AGENTS.md and the CH draft cite privacy §§ 10, 11). Privacy DE/EN: § 1 scope, § 3 device data plus "Alles vergessen", § 4 backup only patterns and programs, § 5 save dialog, § 8 "Taktfunke hat gar keine Berechtigung" (the "no access to photos" sentence stays true), § 9 bullet plus h3 subsection on picker-based read-only access, no copies or caches, app lock, screen privacy, forget everything. Terms DE/EN: § 1 scope, § 4 own content stays the user's, § 5 app lock needs a screen lock, § 9 liability note. Overview: tenth app, lead "Lernspiele, Erzählspiele und ein Werkzeug". llms.txt, sitemap lastmod 2026-11-19, Stand 19 November 2026, test date and app list updated. Commit `263be35`, merge `da10314`, deploy 2026-11-19 05:39 UTC: 7 files uploaded, 27/27 checksums match, smoke test green, backup `.deploy-backups/20261119T053907Z.tar`.
Peter 2026-11-19: Taktfunke is for every age group. Privacy § 12 DE/EN now lists it with the apps also made for children (Families Policy) plus a sentence that picked media never leave the device; commit merged as `74a4d55`, deployed 05:43 UTC (2 files, 27/27 checksums, smoke test green, backup `.deploy-backups/20261119T054313Z.tar`). Play side: target audience must include the under-13 groups and the Families Policy declarations apply (taktfunke session).

2026-11-15 (web-modernize timer, unattended): Modern Web Guidance legacy-scan of `index.html`, `datenschutz.html`, `impressum.html`, `css/`, `js/`, `apps/`: 0 findings (35 rules, 33 guides). Scanner validated with a throw-away probe outside the repo (2 findings), so the result is real. No code change, no deploy; live stays `547070a`. Report: `~/sync/ai/web-modernize/2026-11-15/code-alongsi.de.md`. From now on the AGENTS.md "Web platform" rule applies to all web work here.

2026-11-14 (evening): brief from the Greeter via `rc code --brief` with Peter's decisions D21 A and D22 A from `~/code/.agents/archive/open-tasks-2026-11-15.md` (saved 18:24; copy `~/code/.agents/archive/open-tasks-peter-2026-11-14-1824.md`). Done:
- Line 472 check: `e1639d3` (Buchstabenfährte, Themetrail) was already live; the 2026-11-13 handoff's "live = 2d9054a" was stale. SHA-256 of all seven changed files matched HEAD on the server before this deploy.
- D22 A, live at `547070a` (deploy 2026-11-14 17:40 UTC, 8 files uploaded, 27/27 checksums match, smoke test green, server backup `~/.deploy-backups/20261114T174001Z.tar`): terms § 2 neutral contracting party; § 3 licence for private use plus teaching, tutoring and learning support, one purchase per Google account; § 6 withdrawal waiver collected by Google Play, voluntary later refund; § 7 update promise "zusätzlich und freiwillig", does not limit statutory rights (five years kept); privacy § 3 § 165 Abs. 3 TKG 2021 sentence; GISA name "Dipl.-Ing. Dipl.-Ing. Peter Wilhelm Aufner, BSc" in all legal identity blocks (Impressum incl. § 25 MedienG line, website privacy, app terms and privacy DE/EN, llms.txt). "Stand" 14 November 2026 on the four app legal pages, "November 2026" on the website privacy page; sitemap lastmod 2026-11-14 for six pages. Tests 53 (3 new). Commit `51f0810`, merge `547070a`.
- D21 A: draft `~/Obsidian/Adrixan/Research/Reports/2026-11-05-android-apps-from-the-lernspiel/notes/ch-seller-exception-draft.md` (terms § 2 insert, new § 14 "Käufe in der Schweiz", privacy § 10 first sentence and legal basis; lawyer questions L1 to L7; Steuerberater Q8). Marked DRAFT, pending lawyer check; NOT published. Pointers added in that report's `manual-steps.md` line 75 and `notes/launch-tax.md` (Q8). Liechtenstein checked: on Google's merchant-of-record list (EEA), no exception needed.
- Standing decisions recorded in `AGENTS.md` ("Legal pages: standing decisions").

Earlier: 2026-11-13 Nextcloud playground task (see `~/code/.agents/session-handoff.md`); 2026-11-09 app terms and privacy aligned with the consumer-law research; 2026-11-08 `/apps/` section.

## State
- Live site == `main` at `be50879` (later commits touch only `.agents/`).
- Privacy § 10 still says "Verkäufer und Vertragspartner beim Kauf ist Google" without a CH exception. Harmless until the first production release with CH on the country list; the CH draft replaces it.
- Local tests need `PLAYWRIGHT_CHROMIUM_PATH=$(ls -d ~/.cache/ms-playwright/chromium-*/chrome-linux*/chrome | sort -V | tail -1)` (the installed @playwright/test expects headless shell 1223, not cached); `npm run deploy` sets it itself.

## Needs Peter
1. **Lawyer (D21 A):** take `ch-seller-exception-draft.md` (questions L1 to L7) to the lawyer appointment; relay the answer to this role, which then publishes the CH wording (DE/EN, Stand, sitemap, tests, deploy). Before the first production release that lists CH; fallback: remove CH from the country lists.
2. **Steuerberater:** send Q8 (CH sales) with the existing list in `notes/launch-tax.md` section 8.
3. **Privacy § 11 netcup sentence** (unchanged): confirm (a) netcup data centre in the EU and the AVV concluded in the CCP, (b) no forwarding of the mailbox to a non-EEA provider, (c) order exports kept out of the OneDrive mirror or stored encrypted. Then this role publishes the drafted sentence.
4. Low, still open: GISA-Zahl display (37227111) in the Impressum, public contact address (`apps@` not approved), UTF-8 for `text/plain` in Plesk, permanent removal of the quarantined legacy dev files in `~/.deploy-backups/legacy-20261013T142301Z/` (already outside the docroot since 2026-10-13).

## Next steps
- When an app ships with features or permissions that differ from the privacy policy, update both language versions, the "Stand" date and sitemap lastmod, then deploy.
- February 2027: after Google's amended DDA and Play Terms (marketplace model from 2027-03-01) revisit terms §§ 2, 6, 7, 13 and the CH section.
- Renew security.txt before 2027-09-30.

## Open items moved from the retired decision list (2026-11-15)
The shared list `~/Obsidian/Adrixan/Open tasks.md` was retired on 2026-11-15 (archive `~/code/.agents/archive/open-tasks-2026-11-15.md`); these items had no other home.
- Peter, low: confirm the trade licence type (Handelsgewerbe or other) for the imprint, together with the GISA-Zahl.
