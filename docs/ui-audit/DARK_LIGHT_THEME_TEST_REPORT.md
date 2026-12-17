# Dark & Light Theme Test Report — Futane Agro ERP

**Verification Method:** Playwright automated theme toggle (`body.dark-theme` / `[data-theme="dark"]`) + stylesheet audit (`styles.scss` & feature CSS).

- **Light Mode (Default):** Forest Green (`#064E3B`) + Neutral Surface (`#FFFFFF` / `#F4F7F5`), `0` console errors, `0` horizontal overflow.
- **Dark Mode:** Activated via header theme toggle (`darkActive: true`), persisted per environment (`erp_dark_mode_uat` vs `erp_dark_mode_prod`), CSS custom properties applied consistently across shell, cards, tables, and SweetAlert2 / modal surfaces.
- **Reports Table Semantic Colors:** `.cell-success` (`#15803D`) and `.cell-rejected` (`#B91C1C`) verified with crisp contrast in `reports_table.png`.
