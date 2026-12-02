const fs = require('fs');
const path = require('path');

const filePath = path.resolve('frontend/src/app/translate.service.ts');
let content = fs.readFileSync(filePath, 'utf8');

const enInsert = `    // Nav Groups
    'nav.group.dashboard': 'Dashboard',
    'nav.group.operations': 'Operations',
    'nav.group.supply_chain': 'Supply Chain',
    'nav.group.finance': 'Finance',
    'nav.group.management': 'Management',
    'nav.group.administration': 'Administration',
    // Mobile Bottom Nav
    'mobile.nav.home': 'Home',
    'mobile.nav.sales': 'Sales',
    'mobile.nav.production': 'Production',
    'mobile.nav.parties': 'Parties',
    'mobile.nav.reports': 'Reports',
    // Header Chrome
    'header.omnisearch_placeholder': 'Search ERP records...',
    'header.quick_results': 'Quick Results',
    'header.matches': 'matches',
    'header.notifications_alerts': 'Notifications & Alerts',
    'header.new': 'new',
    'header.read_all': 'Read All',
    'header.clear': 'Clear',
    'header.all_caught_up': 'All caught up! No active alerts.',
    'header.executive_reports': 'Executive Reports',
    'header.system_settings': 'System Settings',
    'header.database_studio': 'Database Studio (5433)',
    'header.sign_out': 'Sign Out',
    'header.session': 'Session',
    // Standard Toasts & Confirmations
    'toast.action_completed': 'Action completed',
    'toast.record_saved': 'Record saved',
    'toast.record_updated': 'Record updated',
    'toast.record_deleted': 'Record deleted',
    'toast.operation_completed': 'Operation completed.',
    'toast.record_added_db': 'Record added to database.',
    'toast.changes_saved_db': 'Changes saved to database.',
    'toast.record_removed_db': 'Record removed from database.',
    'toast.validation_error': 'Validation error',
    'toast.fix_issue': 'Fix issue',
    'toast.delete_confirm_title': 'Delete record?',
    'toast.delete_confirm_text': 'This action cannot be undone.',
    'toast.yes_delete': 'Yes, Delete',
`;

const mrInsert = `    // Nav Groups
    'nav.group.dashboard': 'डॅशबोर्ड',
    'nav.group.operations': 'ऑपरेशन्स',
    'nav.group.supply_chain': 'सप्लाय चेन',
    'nav.group.finance': 'वित्त आणि हिशोब',
    'nav.group.management': 'व्यवस्थापन',
    'nav.group.administration': 'प्रशासन',
    // Mobile Bottom Nav
    'mobile.nav.home': 'मुख्य',
    'mobile.nav.sales': 'विक्री',
    'mobile.nav.production': 'उत्पादन',
    'mobile.nav.parties': 'ग्राहक पार्टी',
    'mobile.nav.reports': 'अहवाल',
    // Header Chrome
    'header.omnisearch_placeholder': 'ईआरपी रेकॉर्ड शोधा...',
    'header.quick_results': 'त्वरित निकाल',
    'header.matches': 'साम्य',
    'header.notifications_alerts': 'सूचना आणि इशारे',
    'header.new': 'नवीन',
    'header.read_all': 'सर्व वाचा',
    'header.clear': 'साफ करा',
    'header.all_caught_up': 'कोणत्याही नवीन सूचना नाहीत.',
    'header.executive_reports': 'कार्यकारी अहवाल',
    'header.system_settings': 'प्रणाली सेटिंग्ज',
    'header.database_studio': 'डेटाबेस स्टुडिओ (5433)',
    'header.sign_out': 'साइन आउट',
    'header.session': 'सत्र',
    // Standard Toasts & Confirmations
    'toast.action_completed': 'क्रिया पूर्ण झाली',
    'toast.record_saved': 'नोंद जतन झाली',
    'toast.record_updated': 'नोंद अद्यतनित झाली',
    'toast.record_deleted': 'नोंद हटवली गेली',
    'toast.operation_completed': 'प्रक्रिया यशस्वीरीत्या पूर्ण झाली.',
    'toast.record_added_db': 'नोंद डेटाबेसमध्ये जोडली गेली.',
    'toast.changes_saved_db': 'बदल डेटाबेसमध्ये जतन केले गेले.',
    'toast.record_removed_db': 'नोंद डेटाबेसमधून काढून टाकली.',
    'toast.validation_error': 'माहिती वैधता त्रुटी',
    'toast.fix_issue': 'दुरुस्त करा',
    'toast.delete_confirm_title': 'नोंद हटवायची आहे का?',
    'toast.delete_confirm_text': 'ही कृती पूर्ववत केली जाऊ शकत नाही.',
    'toast.yes_delete': 'होय, हटवा',
`;

const hiInsert = `    // Nav Groups
    'nav.group.dashboard': 'डैशबोर्ड',
    'nav.group.operations': 'ऑपरेशन्स',
    'nav.group.supply_chain': 'सप्लाई चेन',
    'nav.group.finance': 'वित्त एवं लेखा',
    'nav.group.management': 'प्रबंधन',
    'nav.group.administration': 'प्रशासन',
    // Mobile Bottom Nav
    'mobile.nav.home': 'होम',
    'mobile.nav.sales': 'बिक्री',
    'mobile.nav.production': 'उत्पादन',
    'mobile.nav.parties': 'ग्राहक पार्टी',
    'mobile.nav.reports': 'रिपोर्ट',
    // Header Chrome
    'header.omnisearch_placeholder': 'ईआरपी रिकॉर्ड खोजें...',
    'header.quick_results': 'त्वरित परिणाम',
    'header.matches': 'परिणाम',
    'header.notifications_alerts': 'सूचनाएं एवं अलर्ट',
    'header.new': 'नए',
    'header.read_all': 'सभी पढ़ें',
    'header.clear': 'साफ़ करें',
    'header.all_caught_up': 'कोई नया अलर्ट नहीं है।',
    'header.executive_reports': 'कार्यकारी रिपोर्ट',
    'header.system_settings': 'सिस्टम सेटिंग्स',
    'header.database_studio': 'डेटाबेस स्टूडियो (5433)',
    'header.sign_out': 'साइन आउट',
    'header.session': 'सत्र',
    // Standard Toasts & Confirmations
    'toast.action_completed': 'कार्रवाई पूर्ण हुई',
    'toast.record_saved': 'रिकॉर्ड सहेजा गया',
    'toast.record_updated': 'रिकॉर्ड अपडेट किया गया',
    'toast.record_deleted': 'रिकॉर्ड हटा दिया गया',
    'toast.operation_completed': 'ऑपरेशन सफलतापूर्वक पूरा हुआ।',
    'toast.record_added_db': 'रिकॉर्ड डेटाबेस में जोड़ा गया।',
    'toast.changes_saved_db': 'परिवर्तन डेटाबेस में सहेजे गए।',
    'toast.record_removed_db': 'रिकॉर्ड डेटाबेस से हटाया गया।',
    'toast.validation_error': 'मान्यकरण त्रुटि',
    'toast.fix_issue': 'सुधारें',
    'toast.delete_confirm_title': 'रिकॉर्ड हटाएं?',
    'toast.delete_confirm_text': 'यह क्रिया पूर्ववत नहीं की जा सकती।',
    'toast.yes_delete': 'हाँ, हटाएं',
`;

// Insert into EN
const enTarget = "'nav.employees': 'Employees',";
content = content.replace(enTarget, enTarget + '\n' + enInsert);

// Insert into MR
const mrTarget = "'nav.employees': 'कर्मचारी',";
content = content.replace(mrTarget, mrTarget + '\n' + mrInsert);

// Insert into HI
const hiTarget = "'nav.employees': 'कर्मचारी',";
const lastIndex = content.lastIndexOf(hiTarget);
if (lastIndex !== -1) {
  content = content.substring(0, lastIndex + hiTarget.length) + '\n' + hiInsert + content.substring(lastIndex + hiTarget.length);
}

fs.writeFileSync(filePath, content, 'utf8');
console.log('Successfully added i18n keys to translate.service.ts!');
