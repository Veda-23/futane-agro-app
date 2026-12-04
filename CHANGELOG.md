# Changelog

All notable releases for **Futane Agro ERP** follow [Conventional Commits](https://www.conventionalcommits.org/) and Semantic Versioning.

## [6.1.0] - 2026-12-03

### What Changed for Users (Plain English)
- Unified sidebar footer and Settings > Governance with real build version, Git commit, and build timestamp.
- Added an automatic "New version available, click to reload" banner so users never stay on a stale UI after a release.
- Added a Super Admin Maintenance Mode banner ("Update in progress, please save your work") that safely blocks new writes during upgrades.

### वापरकर्त्यांसाठी बदल (Marathi — *needs native review*)
- साइडबार आणि सेटिंग्ज > गव्हर्नन्समध्ये अ‍ॅपची खरी आवृत्ती (Version), गिट कमिट आणि बिल्ड वेळ दाखवली आहे.
- नवीन आवृत्ती उपलब्ध झाल्यावर वरच्या बाजूला रीलोड सूचना दिसेल, ज्यामुळे जुनी स्क्रीन वापरली जाणार नाही.
- अपडेट सुरू असताना सुपर अ‍ॅडमिन मेंटेनन्स बॅनर चालू करू शकतात ("Update in progress, please save your work"), ज्यामुळे नवीन नोंदी तात्पुरत्या थांबवल्या जातात.

### उपयोगकर्ताओं के लिए बदलाव (Hindi — *needs native review*)
- साइडबार और सेटिंग्स > गवर्नेंस में ऐप का वास्तविक वर्ज़न, गिट कमिट और बिल्ड समय दिखाया गया है।
- नया वर्ज़न उपलब्ध होने पर ऊपर रीलोड संदेश दिखेगा ताकि उपयोगकर्ता पुराना UI न चलाएँ।
- अपडेट के दौरान सुपर एडमिन मेंटेनेंस बैनर चालू कर सकते हैं ("Update in progress, please save your work"), जिससे नई एंट्री अस्थायी रूप से रुक जाती है।

### Technical Commits (Recent)
#### Features
- feat: initialize full-stack agro application with spring boot backend and angular frontend (`67f66b54`)
- feat: add backend architecture, database changelogs, and frontend components for agro app (`aa7ae2a5`)
- feat: add CSS stylesheet components and automated test suites for frontend enterprise features (`9f995957`)
- feat(security): implement adaptive threat tarpit penalty box and gateway real-time telemetry (`6f55b48f`)
- feat(security): add enterprise WAF deep inspection, idempotency replay engine, and HTTP 304 ETag caching (`480cc582`)
- feat(security): eliminate unsafe-eval from CSP and restrict frame-src to PowerBI and Razorpay (`41c0c3a2`)
- feat(analytics): certified 7-subtab BI suite with dynamic slicers, interactive shift filtering, and zero-clipping responsive layout (`19291734`)
- feat(analytics): eliminate data clipping with 100% responsive fluid grid, expand 7 executive subtabs, and audit all ERP views (`a08e72ff`)
- feat(studio): enforce login gate on http://localhost:5433 with HttpOnly cookies, sliding rate limiter, and security headers (`3c4b1ac8`)

#### Fixes
- fix(server): exempt loopback from rate limiting and increase general limit for burst static assets (`7f5231e8`)
- fix(tabs): enforce strict single-tab isolation with dynamic active bindings and [hidden] display:none !important rules (`aa26edbe`)
- fix(analytics,party): resolve shift metrics label truncation, unify multi-selection checkbox reactivity, and permit Power BI iframe CSP (`dd05b377`)
- fix(billing-hub): resolve trackByRecordId scope error and certify 23 primary ERP modules with zero horizontal overflow and responsive button interactions (`7e665299`)
- fix(analytics): replace blocked external Grafana embed with native Executive Power BI Boardroom Dashboard powered by authentic ERP data with multi-dimensional period, shift, and crate model cross-filtering (`cced895e`)

#### Operations & Other
- chore: remove obsolete test scripts and temporary benchmark JSON (`1a9440d8`)
- chore: purge 27,000 temporary test profiles, chrome caches, and stray screenshots (`d47b2d3c`)
- chore: remove 3D architecture presentation diagram as requested by user (`6feac739`)
- docs: add 3D interactive enterprise architecture presentation diagram (`23160885`)
- perf: add mouseenter tab prefetching, SWR 15s revalidation, and content-visibility optimization (`0febeb0f`)
- perf: enable prefetch on idle for all module chunks, progressive tab hydration, and font optimization (`25803063`)
- perf: enable persistent SWR sessionStorage snapshot, deep nested zero-allocation search, and crash-proof stream error guards (`3a82ec7e`)
- docs: add master responsive bi and data orchestration prompt (`c89a62df`)
- security(banking): implement DPDP Act 2023 dynamic data masking, transactional read-only query paths, and automated audit trails (`f04f32b0`)
- docs: add banking-tier database read security specification and master autonomous prompt (`fa4cc654`)

