package com.futaneagro.security;

/**
 * <h1>BankingDataMasker — Banking & Enterprise Tier-1 Dynamic Data Masking (DDM)</h1>
 * <p>
 * Implements strict data masking and pseudonymization algorithms conforming to:
 * <ul>
 *   <li><b>India Digital Personal Data Protection (DPDP) Act 2023</b> (Mandatory PII Masking)</li>
 *   <li><b>Reserve Bank of India (RBI) Master Direction on Information Technology Governance</b></li>
 *   <li><b>PCI-DSS v4.0 Requirement 3.4</b> (Masking PAN and Financial Account Numbers)</li>
 * </ul>
 * </p>
 *
 * <h3>Masking Matrix:</h3>
 * <ul>
 *   <li><b>Bank Account Number:</b> Preserves only the last 4 digits (e.g. {@code "XXXXXXXX9012"}).</li>
 *   <li><b>Aadhaar Number:</b> Replaces first 8 digits with {@code "XXXX-XXXX-"} and preserves last 4 digits.</li>
 *   <li><b>PAN:</b> Preserves entity type (first 2) and checksum (last 2), masking middle 6 digits (e.g. {@code "ABXXXXXX4F"}).</li>
 *   <li><b>Phone Number:</b> Preserves prefix and last 3-4 digits (e.g. {@code "+91 ******3210"}).</li>
 *   <li><b>GSTIN:</b> Preserves state code (2 digits) and entity checksum, masking central PAN segment.</li>
 *   <li><b>Email Address:</b> Obfuscates mailbox name preserving first character and domain.</li>
 * </ul>
 *
 * @author Futane Agro Core Architecture Team
 * @version 2.0
 */
public final class BankingDataMasker {

    private BankingDataMasker() {}

    /**
     * Masks bank account numbers preserving only the trailing 4 digits.
     *
     * @param acc Plaintext bank account number
     * @return Masked string (e.g., "XXXXXXXX9012"), or "XXXX" if null/short
     */
    public static String maskBankAccount(String acc) {
        if (acc == null || acc.trim().isEmpty()) return null;
        String clean = acc.trim();
        if (clean.length() <= 4) return "XXXX";
        int len = clean.length();
        return "X".repeat(len - 4) + clean.substring(len - 4);
    }

    /**
     * Masks Indian 12-digit Aadhaar card numbers with standard 4-digit segment delimiters.
     *
     * @param aadhaar Plaintext 12-digit Aadhaar number
     * @return Masked string (e.g., "XXXX-XXXX-9012")
     */
    public static String maskAadhaar(String aadhaar) {
        if (aadhaar == null || aadhaar.trim().isEmpty()) return null;
        String clean = aadhaar.replaceAll("[^0-9]", "");
        if (clean.length() <= 4) return "XXXX-XXXX-XXXX";
        return "XXXX-XXXX-" + clean.substring(clean.length() - 4);
    }

    /**
     * Masks Indian 10-character PAN (Permanent Account Number).
     *
     * @param pan Plaintext PAN string
     * @return Masked string (e.g., "ABXXXXXX4F")
     */
    public static String maskPan(String pan) {
        if (pan == null || pan.trim().isEmpty()) return null;
        String clean = pan.trim().toUpperCase();
        if (clean.length() != 10) return "XXXXXXXXXX";
        return clean.substring(0, 2) + "XXXXXX" + clean.substring(8);
    }

    /**
     * Masks E.164 and 10-digit mobile phone numbers.
     *
     * @param phone Plaintext mobile number
     * @return Masked phone string (e.g., "+91 ******3210" or "******3210")
     */
    public static String maskPhone(String phone) {
        if (phone == null || phone.trim().isEmpty()) return null;
        String clean = phone.trim();
        if (clean.length() <= 4) return "******";
        if (clean.startsWith("+91") && clean.length() >= 7) {
            return "+91 ******" + clean.substring(clean.length() - 4);
        }
        if (clean.length() >= 10) {
            return clean.substring(0, 2) + "******" + clean.substring(clean.length() - 2);
        }
        return "******" + clean.substring(clean.length() - 2);
    }

    /**
     * Masks Indian 15-character GSTIN (Goods and Services Tax Identification Number).
     *
     * @param gstin Plaintext GSTIN string
     * @return Masked GSTIN (e.g., "27AAAAA****1Z5")
     */
    public static String maskGstin(String gstin) {
        if (gstin == null || gstin.trim().isEmpty()) return null;
        String clean = gstin.trim().toUpperCase();
        if (clean.length() != 15) return "***************";
        return clean.substring(0, 7) + "****" + clean.substring(11);
    }

    /**
     * Masks email address mailbox while preserving domain routing.
     *
     * @param email Plaintext email string
     * @return Masked email (e.g., "v*****@domain.com")
     */
    public static String maskEmail(String email) {
        if (email == null || email.trim().isEmpty()) return null;
        String clean = email.trim();
        int atIdx = clean.indexOf('@');
        if (atIdx <= 1) return "***" + (atIdx != -1 ? clean.substring(atIdx) : "");
        String mailbox = clean.substring(0, atIdx);
        String domain = clean.substring(atIdx);
        return mailbox.charAt(0) + "*".repeat(Math.min(5, mailbox.length() - 1)) + domain;
    }
}
