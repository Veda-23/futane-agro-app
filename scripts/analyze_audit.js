const fs = require('fs');

const report = JSON.parse(fs.readFileSync('C:/Users/Vedant/.gemini/antigravity/brain/a07bb350-16bb-49e7-b564-eb2f002fdd0d/comprehensive_ui_audit_report.json', 'utf8'));

console.log('Total Tabs Audited:', report.length);
let totalIssues = 0;
const issueSummaryByType = {};
const tabsWithIssues = [];

report.forEach((t) => {
  const issues = t.issues || [];
  totalIssues += issues.length;
  if (issues.length > 0) {
    tabsWithIssues.push({ tab: t.tab, tabId: t.tabId, count: issues.length, issues });
    issues.forEach(iss => {
      issueSummaryByType[iss.type] = (issueSummaryByType[iss.type] || 0) + 1;
    });
  }
});

console.log('Total Issues Detected:', totalIssues);
console.log('Issues by Type:', JSON.stringify(issueSummaryByType, null, 2));
console.log('\nDetailed Breakdown by Tab:');
tabsWithIssues.forEach(t => {
  console.log(`\n--- [${t.tab} (${t.tabId})] : ${t.count} issue(s) ---`);
  t.issues.forEach(iss => console.log(`  [${iss.severity}] ${iss.type}: ${iss.desc}`));
});
