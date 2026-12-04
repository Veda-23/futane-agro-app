#!/usr/bin/env node
import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

const rootDir = process.cwd();
const version = fs.readFileSync(path.join(rootDir, 'VERSION'), 'utf8').trim();
const today = new Date().toISOString().slice(0, 10);

let logLines = [];
try {
  const raw = execSync('git log -n 25 --pretty=format:"%h|%s"', { cwd: rootDir, stdio: ['ignore', 'pipe', 'ignore'] }).toString();
  logLines = raw.split(/\r?\n/).filter(Boolean);
} catch {
  logLines = [];
}

const features = [];
const fixes = [];
const ops = [];
for (const line of logLines) {
  const [hash, ...rest] = line.split('|');
  const msg = rest.join('|').trim();
  if (/^feat(\(|:)/i.test(msg)) features.push(`- ${msg} (\`${hash}\`)`);
  else if (/^fix(\(|:)/i.test(msg)) fixes.push(`- ${msg} (\`${hash}\`)`);
  else ops.push(`- ${msg} (\`${hash}\`)`);
}

const md = `# Changelog

All notable releases for **Futane Agro ERP** follow [Conventional Commits](https://www.conventionalcommits.org/) and Semantic Versioning.

## [${version}] - ${today}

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
${features.length ? '#### Features\n' + features.join('\n') + '\n' : ''}
${fixes.length ? '#### Fixes\n' + fixes.join('\n') + '\n' : ''}
${ops.length ? '#### Operations & Other\n' + ops.slice(0, 10).join('\n') + '\n' : ''}
`;

fs.writeFileSync(path.join(rootDir, 'CHANGELOG.md'), md, 'utf8');
console.log(`Generated CHANGELOG.md for v${version}`);
