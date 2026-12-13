# Runbook 08: PDF or Print Layout Wrong

## Symptoms
- Invoice PDF or thermal/A4 print clips columns, scales poorly, or renders Marathi/Hindi characters as boxes.

## Steps
1. **Browser Print Scaling**:
   - In Chrome Print dialog (`Ctrl+P`), set **Paper size = A4**, **Margins = Default**, **Scale = 100%** (or Fit to page width), and enable **Background graphics**.
2. **Marathi / Hindi Font Rendering**:
   - Ensure `Noto Sans Devanagari` / system Devanagari fonts are installed on the client OS and `jsPDF` font assets are reachable.
3. **Fallback Check**:
   - Download the PDF directly via the **Download PDF** button in the Invoice modal and open in Chrome/Edge to rule out printer driver scaling.
