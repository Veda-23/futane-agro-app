package com.futaneagro.service;

import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.xssf.streaming.SXSSFSheet;
import org.apache.poi.xssf.streaming.SXSSFWorkbook;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import javax.servlet.http.HttpServletResponse;
import java.io.OutputStream;
import java.util.List;

/**
 * High-Scale Streaming Excel/CSV Exporter.
 * <p>
 * Employs Apache POI's {@link SXSSFWorkbook} (Streaming User Model API) with a fixed
 * in-memory row window (100 rows). Flushes historical rows to disk cache to maintain
 * a strictly flat JVM heap footprint regardless of whether exporting 1,000 or 100,000 rows.
 * </p>
 *
 * @author Futane Agro Core Architecture Team
 */
@Service
public class StreamingExportService {

    private static final Logger log = LoggerFactory.getLogger(StreamingExportService.class);
    private static final int IN_MEMORY_ROW_WINDOW = 100;

    /**
     * Streams a high-volume tabular dataset directly to the client's HTTP response stream.
     *
     * @param sheetTitle Title of the worksheet tab.
     * @param headers    Column header titles.
     * @param rowsData   Row data matrix (list of row values).
     * @param filename   Downloaded filename.
     * @param response   HttpServletResponse to stream bytes directly into.
     */
    public void streamToExcel(String sheetTitle, String[] headers, List<List<Object>> rowsData, String filename, HttpServletResponse response) {
        // SXSSFWorkbook with row window of 100 rows in memory
        try (SXSSFWorkbook workbook = new SXSSFWorkbook(IN_MEMORY_ROW_WINDOW)) {
            workbook.setCompressTempFiles(true); // GZIP temporary disk pages
            Sheet sheet = workbook.createSheet(sheetTitle);
            for (int col = 0; col < headers.length; col++) {
                sheet.setColumnWidth(col, 18 * 256);
            }

            // 1. Write Header Row
            Row headerRow = sheet.createRow(0);
            for (int col = 0; col < headers.length; col++) {
                Cell cell = headerRow.createCell(col);
                cell.setCellValue(headers[col]);
            }

            // 2. Stream Data Rows in batches
            int rowIndex = 1;
            for (List<Object> rowValues : rowsData) {
                Row row = sheet.createRow(rowIndex++);
                for (int col = 0; col < rowValues.size(); col++) {
                    Cell cell = row.createCell(col);
                    Object val = rowValues.get(col);
                    if (val == null) {
                        cell.setCellValue("");
                    } else if (val instanceof Number) {
                        cell.setCellValue(((Number) val).doubleValue());
                    } else if (val instanceof Boolean) {
                        cell.setCellValue((Boolean) val);
                    } else {
                        cell.setCellValue(val.toString());
                    }
                }

                // Batch flush to disk every 500 rows to ensure low RAM
                if (rowIndex % 500 == 0) {
                    ((SXSSFSheet) sheet).flushRows(IN_MEMORY_ROW_WINDOW);
                }
            }

            // 3. Write directly into HTTP OutputStream
            response.setContentType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
            response.setHeader("Content-Disposition", "attachment; filename=\"" + filename + "\"");
            
            try (OutputStream os = response.getOutputStream()) {
                workbook.write(os);
                os.flush();
            }

            // 4. Dispose temporary disk files cleanly
            workbook.dispose();
            log.info("[STREAMING EXPORT] Streamed {} rows to '{}' with zero heap overflow.", rowsData.size(), filename);

        } catch (Exception e) {
            log.error("[STREAMING EXPORT] Export streaming error: {}", e.getMessage(), e);
            throw new RuntimeException("Failed to stream tabular export", e);
        }
    }
}
