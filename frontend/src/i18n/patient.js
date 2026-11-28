export const patientText = {
  en: {
    "pat.title": "Patient details",
    "pat.name": "Patient name",
    "pat.phone": "Phone number",
    "pat.age": "Age (optional)",
    "pat.consent":
      "The patient has agreed to have their name, phone number and screening result stored for follow-up.",
    "pat.privacy":
      "Personal data is stored on this system's server. Share reports only with the patient and their treating doctors.",

    "hist.subtitle": "Saved screenings with patient details. Search by name, phone or ID.",
    "hist.search": "Search by name, phone or ID",
    "hist.name": "Patient",
    "hist.phone": "Phone",
    "hist.report": "Report",
    "hist.delete": "Delete",
    "hist.confirmDelete": "Delete this record permanently, including the saved images?",
    "hist.noMatch": "No matching records.",
    "hist.noName": "(no name saved)",

    "res.printReport": "Open printable report",

    "rep.title": "Diabetic Retinopathy Screening Report",
    "rep.patient": "Patient",
    "rep.age": "Age",
    "rep.phone": "Phone",
    "rep.date": "Date and time",
    "rep.id": "Screening ID",
    "rep.images": "Retinal image and AI heatmap",
    "rep.result": "Screening result",
    "rep.advice": "Suggested follow-up",
    "rep.print": "Print / Save as PDF",
    "rep.back": "Back to history",
    "rep.loading": "Loading report...",
    "rep.notFound": "Record not found. It may have been deleted.",
    "rep.reviewed": "Reviewed by (doctor's name and signature)",
    "rep.note":
      "This report was produced by an AI screening-support prototype that has not been clinically validated. It is not a diagnosis. A qualified eye specialist must confirm all findings.",
    "rep.why": "Why the AI gave this result (for the reviewing doctor)",
    "rep.whyOld":
      "No explanation was saved for this record, because it was created before this feature was added.",
    "rep.whyPoints": "Points to review",

    "err.no_consent": "Please confirm that the patient has agreed to storing their details.",
    "err.bad_name": "Please enter the patient's name (2 to 80 characters).",
    "err.bad_phone": "Please enter a valid phone number (10 to 13 digits).",
    "err.bad_age": "Age must be a number between 1 and 120.",
    "err.not_found": "Record not found.",
  },
  hi: {
    "pat.title": "मरीज़ का विवरण",
    "pat.name": "मरीज़ का नाम",
    "pat.phone": "फ़ोन नंबर",
    "pat.age": "उम्र (वैकल्पिक)",
    "pat.consent":
      "मरीज़ ने फ़ॉलो-अप के लिए अपना नाम, फ़ोन नंबर और स्क्रीनिंग परिणाम सहेजे जाने की सहमति दी है।",
    "pat.privacy":
      "व्यक्तिगत जानकारी इस सिस्टम के सर्वर पर सहेजी जाती है। रिपोर्ट केवल मरीज़ और उनके इलाज करने वाले डॉक्टरों के साथ साझा करें।",

    "hist.subtitle": "मरीज़ विवरण के साथ सहेजी गई स्क्रीनिंग। नाम, फ़ोन या आईडी से खोजें।",
    "hist.search": "नाम, फ़ोन या आईडी से खोजें",
    "hist.name": "मरीज़",
    "hist.phone": "फ़ोन",
    "hist.report": "रिपोर्ट",
    "hist.delete": "हटाएँ",
    "hist.confirmDelete": "क्या इस रिकॉर्ड को सहेजी गई तस्वीरों समेत हमेशा के लिए हटाना है?",
    "hist.noMatch": "कोई मेल खाता रिकॉर्ड नहीं मिला।",
    "hist.noName": "(नाम सहेजा नहीं गया)",

    "res.printReport": "प्रिंट योग्य रिपोर्ट खोलें",

    "rep.title": "मधुमेह रेटिनोपैथी स्क्रीनिंग रिपोर्ट",
    "rep.patient": "मरीज़",
    "rep.age": "उम्र",
    "rep.phone": "फ़ोन",
    "rep.date": "तारीख और समय",
    "rep.id": "स्क्रीनिंग आईडी",
    "rep.images": "रेटिना की तस्वीर और AI हीटमैप",
    "rep.result": "स्क्रीनिंग परिणाम",
    "rep.advice": "सुझाया गया फ़ॉलो-अप",
    "rep.print": "प्रिंट करें / PDF में सहेजें",
    "rep.back": "इतिहास पर वापस जाएँ",
    "rep.loading": "रिपोर्ट लोड हो रही है...",
    "rep.notFound": "रिकॉर्ड नहीं मिला। हो सकता है उसे हटा दिया गया हो।",
    "rep.reviewed": "समीक्षक (डॉक्टर का नाम और हस्ताक्षर)",
    "rep.note":
      "यह रिपोर्ट एक AI स्क्रीनिंग-सहायता प्रोटोटाइप ने बनाई है, जिसका चिकित्सकीय सत्यापन नहीं हुआ है। यह निदान नहीं है। सभी निष्कर्षों की पुष्टि योग्य नेत्र विशेषज्ञ को करनी चाहिए।",
    "rep.why": "AI ने यह परिणाम क्यों दिया (समीक्षा करने वाले डॉक्टर के लिए)",
    "rep.whyOld":
      "इस रिकॉर्ड के लिए कोई स्पष्टीकरण सहेजा नहीं गया, क्योंकि यह इस सुविधा से पहले बना था।",
    "rep.whyPoints": "जाँचने योग्य बिंदु",

    "err.no_consent": "कृपया पुष्टि करें कि मरीज़ ने विवरण सहेजे जाने की सहमति दी है।",
    "err.bad_name": "कृपया मरीज़ का नाम दर्ज करें (2 से 80 अक्षर)।",
    "err.bad_phone": "कृपया सही फ़ोन नंबर दर्ज करें (10 से 13 अंक)।",
    "err.bad_age": "उम्र 1 से 120 के बीच की संख्या होनी चाहिए।",
    "err.not_found": "रिकॉर्ड नहीं मिला।",
  },
};