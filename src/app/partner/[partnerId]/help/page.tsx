import { AppShell } from "@/components/AppShell";
import { registerPage } from "@/lib/designer/registry";
import { HelpAccordion } from "./HelpAccordion";
import { TutorialVideoGrid } from "./TutorialVideoGrid";
import { getTutorialVideosForPartner, type TutorialVideo } from "@/lib/tutorialVideosData";
import { env } from "@/lib/env";
import type { SupportLanguage } from "@/lib/i18n/supportLanguages";

/** `en` required, other languages optional — falls back to English per item until translated. Same pattern as supportAutoReply.ts's rules. */
type LocalizedText = Partial<Record<SupportLanguage, string>> & { en: string };

registerPage({
  id: "platform.partner-help",
  moduleSlug: "platform",
  title: "Help & Tutorials",
  path: "/partner/[partnerId]/help",
  kind: "other",
  superAdminOnly: false,
  customizableRegions: [],
  explanation:
    "Written help center (accordion of Q&A entries grouped by topic, HelpAccordion.tsx) covering this app's own features (Workorders/Service Centre, Brands/Models/Solutions, Service Centre BOM, Customers, Billing & Invoices, Settings, Telegram Alerts), PLUS YouTube tutorial videos pulled from the shared `tutorial_videos` table (src/lib/tutorialVideosData.ts), managed from My-Biz-Flow-Admin's /admin/tutorials. Each partner only sees videos tagged with a module they're actually subscribed to (or untagged/general ones) via getVisibleModuleSlugs — general videos show in a grid at the top, section-pinned videos render inline inside that accordion section. Written fresh for My Biz Flow's actual feature set; not a port of any other AN Group product's help content. Reached from the Partner Admin nav group (buildPartnerAdminNavGroups, src/lib/designer/partnerAdminNav.ts) alongside Settings and Subscription.",
  sourceFile: "src/app/partner/[partnerId]/help/page.tsx",
});

export type HelpSection = {
  title: string;
  items: { q: LocalizedText; a: LocalizedText }[];
};

const HELP_SECTIONS: HelpSection[] = [
  {
    title: "Getting started",
    items: [
      {
        q: {
          en: "What's the overall shape of this app?",
          hi: "इस ऐप की पूरी बनावट क्या है?",
          te: "ఈ యాప్ యొక్క మొత్తం నిర్మాణం ఏమిటి?",
          ta: "இந்த ஆப்பின் ஒட்டுமொத்த அமைப்பு என்ன?",
          kn: "ಈ ಆ್ಯಪ್‌ನ ಒಟ್ಟಾರೆ ರಚನೆ ಏನು?",
        },
        a: {
          en: "You pick which modules you use (Service Centre, Billing, and whatever else you've enabled) from the Common/Partner Admin nav on the left. Each module has its own records — workorders, invoices, customers — and its own list/detail/document pages, but they all share one Settings, one numbering scheme, and one Telegram alert channel underneath.",
          hi: "आप बाईं ओर के Common/Partner Admin नेविगेशन से चुनते हैं कि कौन-कौन से मॉड्यूल इस्तेमाल करने हैं (Service Centre, Billing, और जो भी आपने चालू किया है)। हर मॉड्यूल के अपने रिकॉर्ड होते हैं — workorders, invoices, customers — और अपने list/detail/document पेज, लेकिन नीचे सबकी एक ही Settings, एक ही numbering scheme, और एक ही Telegram अलर्ट चैनल होती है।",
          te: "మీరు ఉపయోగించే మాడ్యూళ్లను (Service Centre, Billing, మీరు ఎనేబుల్ చేసిన మరేవైనా) ఎడమవైపు Common/Partner Admin నావ్ నుండి ఎంచుకుంటారు. ప్రతి మాడ్యూల్‌కి దాని సొంత రికార్డులు ఉంటాయి — workorders, invoices, customers — మరియు దాని సొంత list/detail/document పేజీలు, కానీ అన్నీ కింద ఒకే Settings, ఒకే numbering scheme, మరియు ఒకే Telegram అలర్ట్ ఛానెల్‌ను పంచుకుంటాయి.",
          ta: "நீங்கள் பயன்படுத்தும் மாட்யூல்களை (Service Centre, Billing, நீங்கள் இயக்கிய வேறு எதுவும்) இடதுபுறம் உள்ள Common/Partner Admin நாவிலிருந்து தேர்ந்தெடுக்கிறீர்கள். ஒவ்வொரு மாட்யூலுக்கும் அதன் சொந்த பதிவுகள் உள்ளன — workorders, invoices, customers — மற்றும் அதன் சொந்த list/detail/document பக்கங்கள், ஆனால் அனைத்தும் அடியில் ஒரே Settings, ஒரே numbering scheme, ஒரே Telegram alert channel-ஐ பகிர்கின்றன.",
          kn: "ನೀವು ಬಳಸುವ ಮಾಡ್ಯೂಲ್‌ಗಳನ್ನು (Service Centre, Billing, ಮತ್ತು ನೀವು ಸಕ್ರಿಯಗೊಳಿಸಿದ ಇತರ ಯಾವುದೇ) ಎಡಭಾಗದ Common/Partner Admin ನ್ಯಾವ್‌ನಿಂದ ಆಯ್ಕೆ ಮಾಡುತ್ತೀರಿ. ಪ್ರತಿ ಮಾಡ್ಯೂಲ್‌ಗೂ ತನ್ನದೇ ದಾಖಲೆಗಳಿವೆ — workorders, invoices, customers — ಮತ್ತು ತನ್ನದೇ list/detail/document ಪುಟಗಳು, ಆದರೆ ಎಲ್ಲವೂ ಕೆಳಗೆ ಒಂದೇ Settings, ಒಂದೇ numbering scheme, ಮತ್ತು ಒಂದೇ Telegram ಅಲರ್ಟ್ ಚಾನೆಲ್ ಅನ್ನು ಹಂಚಿಕೊಳ್ಳುತ್ತವೆ.",
        },
      },
      {
        q: {
          en: "Where do I set up my business details before printing anything?",
          hi: "कुछ भी प्रिंट करने से पहले अपनी बिज़नेस डिटेल्स कहाँ सेट करूँ?",
          te: "ఏదైనా ప్రింట్ చేయడానికి ముందు నా బిజినెస్ వివరాలను ఎక్కడ సెటప్ చేయాలి?",
          ta: "எதையும் அச்சிடும் முன் எனது வணிக விவரங்களை எங்கு அமைப்பது?",
          kn: "ಏನನ್ನಾದರೂ ಮುದ್ರಿಸುವ ಮೊದಲು ನನ್ನ ವ್ಯಾಪಾರ ವಿವರಗಳನ್ನು ಎಲ್ಲಿ ಹೊಂದಿಸುವುದು?",
        },
        a: {
          en: "Settings > Business Profile. Fill in your business name, address, GSTIN, phone, and upload your logo there — every printed Job Card, Estimate, Service Record, and Invoice pulls those fields (and your uploaded logo, once set) directly, so this is worth doing before your first print.",
          hi: "Settings > Business Profile में। वहाँ अपना बिज़नेस नाम, पता, GSTIN, फ़ोन भरें और लोगो अपलोड करें — हर प्रिंट होने वाला Job Card, Estimate, Service Record, और Invoice इन्हीं फ़ील्ड्स (और लोगो, सेट होने पर) को सीधे इस्तेमाल करता है, इसलिए पहला प्रिंट लेने से पहले यह कर लेना बेहतर है।",
          te: "Settings > Business Profile లో. మీ బిజినెస్ పేరు, చిరునామా, GSTIN, ఫోన్ నింపి, మీ లోగోను అక్కడ అప్‌లోడ్ చేయండి — ప్రింట్ అయ్యే ప్రతి Job Card, Estimate, Service Record, మరియు Invoice ఆ ఫీల్డ్‌లను (సెట్ చేసిన మీ లోగోతో సహా) నేరుగా వాడుకుంటాయి, కాబట్టి మీ మొదటి ప్రింట్ కంటే ముందే ఇది చేయడం మంచిది.",
          ta: "Settings > Business Profile-இல். உங்கள் வணிகப் பெயர், முகவரி, GSTIN, தொலைபேசி எண்ணை நிரப்பி, உங்கள் லோகோவை அங்கு பதிவேற்றவும் — அச்சிடப்படும் ஒவ்வொரு Job Card, Estimate, Service Record, மற்றும் Invoice-உம் அந்தத் தகவல்களை (அமைத்த லோகோவையும்) நேரடியாகப் பயன்படுத்துகின்றன, எனவே உங்கள் முதல் அச்சிடலுக்கு முன் இதைச் செய்வது நல்லது.",
          kn: "Settings > Business Profile ನಲ್ಲಿ. ನಿಮ್ಮ ವ್ಯಾಪಾರದ ಹೆಸರು, ವಿಳಾಸ, GSTIN, ಫೋನ್ ಅನ್ನು ಭರ್ತಿ ಮಾಡಿ ಮತ್ತು ನಿಮ್ಮ ಲೋಗೋವನ್ನು ಅಲ್ಲಿ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ — ಮುದ್ರಿತವಾಗುವ ಪ್ರತಿ Job Card, Estimate, Service Record, ಮತ್ತು Invoice ಆ ಫೀಲ್ಡ್‌ಗಳನ್ನು (ಸೆಟ್ ಮಾಡಿದ ನಿಮ್ಮ ಲೋಗೋ ಸಹಿತ) ನೇರವಾಗಿ ಬಳಸುತ್ತವೆ, ಆದ್ದರಿಂದ ನಿಮ್ಮ ಮೊದಲ ಮುದ್ರಣಕ್ಕೂ ಮೊದಲು ಇದನ್ನು ಮಾಡುವುದು ಉತ್ತಮ.",
        },
      },
      {
        q: {
          en: "Can I add my own bank details or UPI ID so customers can pay me directly?",
          hi: "क्या मैं अपने बैंक डिटेल्स या UPI ID जोड़ सकता हूँ ताकि कस्टमर सीधे भुगतान कर सकें?",
          te: "కస్టమర్లు నేరుగా చెల్లించేలా నా బ్యాంక్ వివరాలు లేదా UPI ID జోడించవచ్చా?",
          ta: "வாடிக்கையாளர்கள் நேரடியாகச் செலுத்த எனது வங்கி விவரங்கள் அல்லது UPI ID-ஐச் சேர்க்க முடியுமா?",
          kn: "ಗ್ರಾಹಕರು ನೇರವಾಗಿ ಪಾವತಿಸಲು ನನ್ನ ಬ್ಯಾಂಕ್ ವಿವರಗಳು ಅಥವಾ UPI ID ಸೇರಿಸಬಹುದೇ?",
        },
        a: {
          en: "Yes — Settings > Bank Details for account/IFSC info, and Settings > Config for your UPI VPA. Once a UPI ID is set, invoices print a scannable payment QR automatically; bank details print in a dedicated block on the invoice when filled in.",
          hi: "हाँ — अकाउंट/IFSC जानकारी के लिए Settings > Bank Details, और UPI VPA के लिए Settings > Config। एक बार UPI ID सेट हो जाए तो इनवॉइस पर स्कैन करने योग्य पेमेंट QR अपने आप प्रिंट होता है; बैंक डिटेल्स भरने पर इनवॉइस पर एक अलग ब्लॉक में प्रिंट होते हैं।",
          te: "అవును — ఖాతా/IFSC సమాచారం కోసం Settings > Bank Details, మరియు మీ UPI VPA కోసం Settings > Config. UPI ID సెట్ చేసిన తర్వాత, ఇన్వాయిస్‌లు స్కాన్ చేయదగిన పేమెంట్ QRని ఆటోమేటిక్‌గా ప్రింట్ చేస్తాయి; బ్యాంక్ వివరాలు నింపినప్పుడు ఇన్వాయిస్‌పై ప్రత్యేక బ్లాక్‌లో ప్రింట్ అవుతాయి.",
          ta: "ஆம் — கணக்கு/IFSC தகவலுக்கு Settings > Bank Details, உங்கள் UPI VPA-க்கு Settings > Config. ஒரு UPI ID அமைக்கப்பட்டதும், இன்வாய்ஸ்கள் ஸ்கேன் செய்யக்கூடிய பேமெண்ட் QR-ஐ தானாகவே அச்சிடும்; வங்கி விவரங்கள் நிரப்பப்பட்டால் இன்வாய்ஸில் ஒரு தனி பிரிவில் அச்சிடப்படும்.",
          kn: "ಹೌದು — ಖಾತೆ/IFSC ಮಾಹಿತಿಗಾಗಿ Settings > Bank Details, ಮತ್ತು ನಿಮ್ಮ UPI VPA ಗಾಗಿ Settings > Config. UPI ID ಸೆಟ್ ಮಾಡಿದ ನಂತರ, ಇನ್‌ವಾಯ್ಸ್‌ಗಳು ಸ್ಕ್ಯಾನ್ ಮಾಡಬಹುದಾದ ಪಾವತಿ QR ಅನ್ನು ಸ್ವಯಂಚಾಲಿತವಾಗಿ ಮುದ್ರಿಸುತ್ತವೆ; ಬ್ಯಾಂಕ್ ವಿವರಗಳನ್ನು ಭರ್ತಿ ಮಾಡಿದಾಗ ಇನ್‌ವಾಯ್ಸ್‌ನಲ್ಲಿ ಪ್ರತ್ಯೇಕ ಬ್ಲಾಕ್‌ನಲ್ಲಿ ಮುದ್ರಿತವಾಗುತ್ತವೆ.",
        },
      },
    ],
  },
  {
    title: "Workorders (Service Centre)",
    items: [
      {
        q: {
          en: "How do I create a new repair job?",
          hi: "नई रिपेयर जॉब कैसे बनाऊँ?",
          te: "నేను కొత్త రిపేర్ జాబ్‌ను ఎలా సృష్టించాలి?",
          ta: "புதிய பழுதுபார்ப்பு வேலையை எப்படி உருவாக்குவது?",
          kn: "ಹೊಸ ರಿಪೇರಿ ಕೆಲಸವನ್ನು ಹೇಗೆ ರಚಿಸುವುದು?",
        },
        a: {
          en: "Service Centre > New. Enter the customer's details and the device (Brand/Model — pick from your saved list or type a new one on the fly), then save. The workorder record stays open on one detail page through intake, repair, and closure — you don't move between separate screens for each stage.",
          hi: "Service Centre > New में जाएँ। कस्टमर की डिटेल्स और डिवाइस (Brand/Model — अपनी सेव लिस्ट से चुनें या नया टाइप करें) भरें, फिर सेव करें। इनटेक, रिपेयर और क्लोज़र — तीनों के लिए workorder record एक ही डिटेल पेज पर खुला रहता है, हर स्टेज के लिए अलग स्क्रीन पर जाने की ज़रूरत नहीं।",
          te: "Service Centre > New కి వెళ్లండి. కస్టమర్ వివరాలు మరియు డివైజ్ (Brand/Model — మీ సేవ్ చేసిన లిస్ట్ నుండి ఎంచుకోండి లేదా కొత్తది టైప్ చేయండి) నమోదు చేసి సేవ్ చేయండి. ఇన్‌టేక్, రిపేర్, క్లోజర్ — మూడింటికీ workorder రికార్డ్ ఒకే డిటెయిల్ పేజీలో తెరిచి ఉంటుంది, ప్రతి దశకు వేరే స్క్రీన్‌కి వెళ్లాల్సిన అవసరం లేదు.",
          ta: "Service Centre > New-க்குச் செல்லவும். வாடிக்கையாளர் விவரங்கள் மற்றும் சாதனத்தை (Brand/Model — உங்கள் சேமித்த பட்டியலிலிருந்து தேர்ந்தெடுக்கவும் அல்லது புதிதாகத் தட்டச்சு செய்யவும்) உள்ளிட்டு சேமிக்கவும். intake, repair, closure — மூன்றிற்கும் workorder பதிவு ஒரே விவரப் பக்கத்தில் திறந்திருக்கும், ஒவ்வொரு நிலைக்கும் தனித் திரைக்குச் செல்ல வேண்டியதில்லை.",
          kn: "Service Centre > New ಗೆ ಹೋಗಿ. ಗ್ರಾಹಕರ ವಿವರಗಳು ಮತ್ತು ಸಾಧನವನ್ನು (Brand/Model — ನಿಮ್ಮ ಉಳಿಸಿದ ಪಟ್ಟಿಯಿಂದ ಆಯ್ಕೆಮಾಡಿ ಅಥವಾ ಹೊಸದನ್ನು ಟೈಪ್ ಮಾಡಿ) ನಮೂದಿಸಿ ಉಳಿಸಿ. ಇನ್‌ಟೇಕ್, ರಿಪೇರಿ, ಮತ್ತು ಕ್ಲೋಸರ್ — ಮೂರಕ್ಕೂ workorder ದಾಖಲೆ ಒಂದೇ ವಿವರ ಪುಟದಲ್ಲಿ ತೆರೆದಿರುತ್ತದೆ, ಪ್ರತಿ ಹಂತಕ್ಕೂ ಬೇರೆ ಪರದೆಗೆ ಹೋಗಬೇಕಿಲ್ಲ.",
        },
      },
      {
        q: {
          en: "What's the difference between the Job Card, Estimate, and Service Record documents?",
          hi: "Job Card, Estimate, और Service Record डॉक्यूमेंट्स में क्या फ़र्क़ है?",
          te: "Job Card, Estimate, మరియు Service Record డాక్యుమెంట్ల మధ్య తేడా ఏమిటి?",
          ta: "Job Card, Estimate, மற்றும் Service Record ஆவணங்களுக்கு இடையேயான வேறுபாடு என்ன?",
          kn: "Job Card, Estimate, ಮತ್ತು Service Record ದಾಖಲೆಗಳ ನಡುವಿನ ವ್ಯತ್ಯಾಸವೇನು?",
        },
        a: {
          en: "All three print from the same workorder but serve different moments: the Job Card is the intake receipt (what was handed in, and its condition). The Estimate is a pre-repair quote for the customer to approve before work starts. The Service Record is the post-repair summary of exactly what was done. Each has its own print page (buttons on the workorder detail screen) and its own document number.",
          hi: "तीनों एक ही workorder से प्रिंट होते हैं लेकिन अलग-अलग मौकों पर काम आते हैं: Job Card इनटेक रसीद है (क्या जमा हुआ और किस हालत में)। Estimate काम शुरू होने से पहले कस्टमर से मंज़ूरी के लिए दिया गया अनुमानित रेट है। Service Record रिपेयर के बाद यह बताता है कि वास्तव में क्या किया गया। हर एक का अपना प्रिंट पेज (workorder डिटेल स्क्रीन पर बटन) और अपना डॉक्यूमेंट नंबर होता है।",
          te: "మూడూ ఒకే workorder నుండి ప్రింట్ అవుతాయి కానీ వేర్వేరు సందర్భాలలో ఉపయోగపడతాయి: Job Card అనేది ఇన్‌టేక్ రసీదు (ఏమి అందించారు, ఏ స్థితిలో). Estimate అనేది పని ప్రారంభానికి ముందు కస్టమర్ ఆమోదించాల్సిన అంచనా రేటు. Service Record అనేది రిపేర్ తర్వాత ఖచ్చితంగా ఏమి చేశారో సారాంశం. ప్రతి దానికి దాని సొంత ప్రింట్ పేజీ (workorder డిటెయిల్ స్క్రీన్‌పై బటన్లు) మరియు దాని సొంత డాక్యుమెంట్ నంబర్ ఉంటుంది.",
          ta: "மூன்றும் ஒரே workorder-இலிருந்து அச்சிடப்படுகின்றன, ஆனால் வெவ்வேறு தருணங்களுக்குப் பயன்படுகின்றன: Job Card என்பது intake ரசீது (என்ன ஒப்படைக்கப்பட்டது, எந்த நிலையில்). Estimate என்பது வேலை தொடங்குவதற்கு முன் வாடிக்கையாளர் ஒப்புதல் அளிக்க வேண்டிய மதிப்பீட்டு விலை. Service Record என்பது பழுதுபார்த்த பிறகு சரியாக என்ன செய்யப்பட்டது என்பதன் சுருக்கம். ஒவ்வொன்றுக்கும் அதன் சொந்த அச்சுப் பக்கம் (workorder விவரத் திரையில் பொத்தான்கள்) மற்றும் சொந்த ஆவண எண் உள்ளது.",
          kn: "ಮೂರೂ ಒಂದೇ workorder ನಿಂದ ಮುದ್ರಿಸಲ್ಪಡುತ್ತವೆ ಆದರೆ ವಿಭಿನ್ನ ಸಂದರ್ಭಗಳಿಗೆ ಬಳಸಲಾಗುತ್ತದೆ: Job Card ಎಂದರೆ ಇನ್‌ಟೇಕ್ ರಸೀದಿ (ಏನನ್ನು ಒಪ್ಪಿಸಲಾಯಿತು, ಯಾವ ಸ್ಥಿತಿಯಲ್ಲಿ). Estimate ಎಂದರೆ ಕೆಲಸ ಪ್ರಾರಂಭವಾಗುವ ಮೊದಲು ಗ್ರಾಹಕರು ಅನುಮೋದಿಸಬೇಕಾದ ಅಂದಾಜು ದರ. Service Record ಎಂದರೆ ರಿಪೇರಿ ನಂತರ ನಿಖರವಾಗಿ ಏನು ಮಾಡಲಾಯಿತು ಎಂಬುದರ ಸಾರಾಂಶ. ಪ್ರತಿಯೊಂದಕ್ಕೂ ತನ್ನದೇ ಮುದ್ರಣ ಪುಟ (workorder ವಿವರ ಪರದೆಯಲ್ಲಿ ಬಟನ್‌ಗಳು) ಮತ್ತು ತನ್ನದೇ ದಾಖಲೆ ಸಂಖ್ಯೆ ಇದೆ.",
        },
      },
      {
        q: {
          en: "Where do parts and labour charges on a job come from?",
          hi: "जॉब पर पार्ट्स और लेबर चार्ज कहाँ से आते हैं?",
          te: "జాబ్‌పై పార్ట్స్ మరియు లేబర్ ఛార్జీలు ఎక్కడ నుండి వస్తాయి?",
          ta: "வேலையின் மீதான பாகங்கள் மற்றும் தொழிலாளர் கட்டணங்கள் எங்கிருந்து வருகின்றன?",
          kn: "ಕೆಲಸದ ಮೇಲಿನ ಬಿಡಿಭಾಗಗಳು ಮತ್ತು ಕಾರ್ಮಿಕ ಶುಲ್ಕಗಳು ಎಲ್ಲಿಂದ ಬರುತ್ತವೆ?",
        },
        a: {
          en: "From your Service Centre BOM (Bill of Materials) price list — a catalog of parts/services with rate, HSN code, and tax rate you maintain per Brand/Model (or mark Universal to apply to every device). When you add a line item to a workorder, it suggests entries from that list, or lets you type a brand-new one that gets saved back to the BOM.",
          hi: "आपकी Service Centre BOM (Bill of Materials) प्राइस लिस्ट से — पार्ट्स/सर्विसेज़ का एक कैटलॉग जिसमें रेट, HSN कोड, और टैक्स रेट होता है, जिसे आप हर Brand/Model के लिए मेंटेन करते हैं (या Universal मार्क करके हर डिवाइस पर लागू करें)। जब आप workorder में लाइन आइटम जोड़ते हैं, तो यह उस लिस्ट से सुझाव देता है, या नया टाइप करने पर वह BOM में वापस सेव हो जाता है।",
          te: "మీ Service Centre BOM (Bill of Materials) ధరల జాబితా నుండి — ప్రతి Brand/Model కి మీరు నిర్వహించే రేటు, HSN కోడ్, మరియు టాక్స్ రేటుతో కూడిన పార్ట్స్/సర్వీసుల కేటలాగ్ (లేదా అన్ని డివైజ్‌లకు వర్తించేలా Universal గా మార్క్ చేయవచ్చు). మీరు workorder కి లైన్ ఐటెమ్ జోడించినప్పుడు, అది ఆ లిస్ట్ నుండి సూచనలు ఇస్తుంది, లేదా కొత్తది టైప్ చేస్తే అది తిరిగి BOM లో సేవ్ అవుతుంది.",
          ta: "உங்கள் Service Centre BOM (Bill of Materials) விலைப் பட்டியலிலிருந்து — ஒவ்வொரு Brand/Model-க்கும் நீங்கள் பராமரிக்கும் விகிதம், HSN குறியீடு, மற்றும் வரி விகிதத்துடன் கூடிய பாகங்கள்/சேவைகளின் பட்டியல் (அல்லது எல்லா சாதனங்களுக்கும் பொருந்துமாறு Universal எனக் குறிக்கலாம்). நீங்கள் ஒரு வேலைக்கு வரி உருப்படியைச் சேர்க்கும்போது, அது அந்தப் பட்டியலிலிருந்து பரிந்துரைக்கும், அல்லது புதிதாகத் தட்டச்சு செய்தால் அது BOM-க்குத் திரும்பச் சேமிக்கப்படும்.",
          kn: "ನಿಮ್ಮ Service Centre BOM (Bill of Materials) ಬೆಲೆ ಪಟ್ಟಿಯಿಂದ — ಪ್ರತಿ Brand/Model ಗೆ ನೀವು ನಿರ್ವಹಿಸುವ ದರ, HSN ಕೋಡ್, ಮತ್ತು ತೆರಿಗೆ ದರದೊಂದಿಗೆ ಬಿಡಿಭಾಗಗಳು/ಸೇವೆಗಳ ಕ್ಯಾಟಲಾಗ್ (ಅಥವಾ ಎಲ್ಲಾ ಸಾಧನಗಳಿಗೆ ಅನ್ವಯಿಸಲು Universal ಎಂದು ಗುರುತಿಸಿ). ನೀವು workorder ಗೆ ಲೈನ್ ಐಟಂ ಸೇರಿಸಿದಾಗ, ಅದು ಆ ಪಟ್ಟಿಯಿಂದ ಸಲಹೆ ನೀಡುತ್ತದೆ, ಅಥವಾ ಹೊಸದನ್ನು ಟೈಪ್ ಮಾಡಿದರೆ ಅದು BOM ಗೆ ಮರಳಿ ಉಳಿಸಲ್ಪಡುತ್ತದೆ.",
        },
      },
      {
        q: {
          en: "How do I close a job and turn it into an invoice?",
          hi: "जॉब को बंद करके इनवॉइस में कैसे बदलूँ?",
          te: "జాబ్‌ను క్లోజ్ చేసి ఇన్వాయిస్‌గా ఎలా మార్చాలి?",
          ta: "வேலையை மூடி இன்வாய்ஸாக மாற்றுவது எப்படி?",
          kn: "ಕೆಲಸವನ್ನು ಮುಚ್ಚಿ ಇನ್‌ವಾಯ್ಸ್ ಆಗಿ ಪರಿವರ್ತಿಸುವುದು ಹೇಗೆ?",
        },
        a: {
          en: "Once repair is complete and the customer has been informed, use the Close action on the workorder. It generates a GST tax invoice (or a plain Bill, if the job carried no tax) from the same parts/labour lines already on the record — you don't re-enter anything.",
          hi: "जब रिपेयर पूरी हो जाए और कस्टमर को बता दिया जाए, तो workorder पर Close एक्शन इस्तेमाल करें। यह उसी रिकॉर्ड पर मौजूद पार्ट्स/लेबर लाइनों से GST टैक्स इनवॉइस (या अगर टैक्स नहीं है तो सादा Bill) बना देता है — दोबारा कुछ भरने की ज़रूरत नहीं।",
          te: "రిపేర్ పూర్తయి కస్టమర్‌కి తెలియజేసిన తర్వాత, workorder పై Close చర్యను ఉపయోగించండి. ఇది రికార్డ్‌పై ఇప్పటికే ఉన్న అదే పార్ట్స్/లేబర్ లైన్‌ల నుండి GST టాక్స్ ఇన్వాయిస్ (లేదా టాక్స్ లేకపోతే సాధారణ Bill) ను రూపొందిస్తుంది — మళ్లీ ఏమీ నమోదు చేయాల్సిన అవసరం లేదు.",
          ta: "பழுது நீக்கம் முடிந்து வாடிக்கையாளருக்குத் தெரிவிக்கப்பட்டதும், workorder-இல் Close செயலைப் பயன்படுத்தவும். இது பதிவில் ஏற்கனவே உள்ள அதே பாகங்கள்/தொழிலாளர் வரிகளிலிருந்து GST வரி இன்வாய்ஸை (அல்லது வரி இல்லையென்றால் சாதாரண Bill) உருவாக்குகிறது — எதையும் மீண்டும் உள்ளிட வேண்டியதில்லை.",
          kn: "ರಿಪೇರಿ ಪೂರ್ಣಗೊಂಡು ಗ್ರಾಹಕರಿಗೆ ತಿಳಿಸಿದ ನಂತರ, workorder ನಲ್ಲಿ Close ಕ್ರಿಯೆಯನ್ನು ಬಳಸಿ. ಇದು ದಾಖಲೆಯಲ್ಲಿ ಈಗಾಗಲೇ ಇರುವ ಅದೇ ಬಿಡಿಭಾಗ/ಕಾರ್ಮಿಕ ಸಾಲುಗಳಿಂದ GST ತೆರಿಗೆ ಇನ್‌ವಾಯ್ಸ್ (ಅಥವಾ ತೆರಿಗೆ ಇಲ್ಲದಿದ್ದರೆ ಸರಳ Bill) ಅನ್ನು ರಚಿಸುತ್ತದೆ — ಮತ್ತೆ ಏನನ್ನೂ ನಮೂದಿಸುವ ಅಗತ್ಯವಿಲ್ಲ.",
        },
      },
    ],
  },
  {
    title: "Brands, Models, Solutions & Fault/Symptom Codes",
    items: [
      {
        q: {
          en: "What are these four masters actually for?",
          hi: "ये चारों मास्टर असल में किस लिए हैं?",
          te: "ఈ నాలుగు మాస్టర్లు నిజంగా దేని కోసం?",
          ta: "இந்த நான்கு மாஸ்டர்களும் உண்மையில் எதற்காக?",
          kn: "ಈ ನಾಲ್ಕು ಮಾಸ್ಟರ್‌ಗಳು ನಿಜವಾಗಿ ಯಾವುದಕ್ಕಾಗಿ?",
        },
        a: {
          en: "Brands and Models describe the devices you service (e.g. Brand: Samsung, Model: Galaxy A14) and are what your BOM parts and workorder intake are filed under. Solutions are your library of standard repair procedures/fixes you can attach to a job. Fault Codes and Symptom Codes are short, reusable labels for what's wrong with a device and what the customer reported — using them consistently is what makes your Reports and Analytics meaningful over time, instead of every technician typing something different for the same issue.",
          hi: "Brands और Models उन डिवाइसों को बताते हैं जिनकी आप सर्विस करते हैं (जैसे Brand: Samsung, Model: Galaxy A14) और इन्हीं के नीचे आपके BOM पार्ट्स और workorder इनटेक दर्ज होते हैं। Solutions आपकी स्टैंडर्ड रिपेयर प्रक्रियाओं/फिक्स की लाइब्रेरी है जिसे आप जॉब से जोड़ सकते हैं। Fault Codes और Symptom Codes छोटे, दोबारा इस्तेमाल होने वाले लेबल हैं कि डिवाइस में क्या ख़राबी है और कस्टमर ने क्या बताया — इन्हें लगातार एक जैसे इस्तेमाल करने से ही आपकी Reports और Analytics समय के साथ मतलब की बनती हैं, वरना हर टेक्निशियन एक ही समस्या के लिए अलग-अलग कुछ भी टाइप कर देता है।",
          te: "Brands మరియు Models మీరు సర్వీస్ చేసే డివైజ్‌లను వివరిస్తాయి (ఉదా. Brand: Samsung, Model: Galaxy A14) మరియు వీటి కిందే మీ BOM పార్ట్స్ మరియు workorder ఇన్‌టేక్ నమోదవుతాయి. Solutions అనేవి మీరు ఒక జాబ్‌కి జోడించగల ప్రామాణిక రిపేర్ ప్రక్రియలు/ఫిక్స్‌ల లైబ్రరీ. Fault Codes మరియు Symptom Codes అనేవి డివైజ్‌లో ఏమి తప్పు జరిగింది మరియు కస్టమర్ ఏమి చెప్పారు అనే దానికి చిన్న, తిరిగి వాడదగిన లేబుళ్లు — వీటిని స్థిరంగా వాడటమే మీ Reports మరియు Analytics కాలక్రమేణా అర్థవంతంగా ఉండేలా చేస్తుంది, లేకపోతే ప్రతి టెక్నీషియన్ ఒకే సమస్యకు వేరే విధంగా టైప్ చేస్తారు.",
          ta: "Brands மற்றும் Models நீங்கள் சேவை செய்யும் சாதனங்களை விவரிக்கின்றன (எ.கா. Brand: Samsung, Model: Galaxy A14) மற்றும் இவற்றின் கீழேயே உங்கள் BOM பாகங்கள் மற்றும் workorder intake பதிவாகின்றன. Solutions என்பது நீங்கள் ஒரு வேலையுடன் இணைக்கக்கூடிய நிலையான பழுதுபார்ப்பு நடைமுறைகள்/தீர்வுகளின் நூலகம். Fault Codes மற்றும் Symptom Codes என்பன ஒரு சாதனத்தில் என்ன தவறு உள்ளது மற்றும் வாடிக்கையாளர் என்ன தெரிவித்தார் என்பதற்கான குறுகிய, மீண்டும் பயன்படுத்தக்கூடிய லேபிள்கள் — இவற்றை நிலைத்தன்மையுடன் பயன்படுத்துவதே உங்கள் Reports மற்றும் Analytics காலப்போக்கில் அர்த்தமுள்ளதாக இருக்க வைக்கிறது, இல்லையெனில் ஒவ்வொரு தொழில்நுட்ப வல்லுநரும் ஒரே பிரச்சினைக்கு வேறு வேறு விதமாகத் தட்டச்சு செய்வார்கள்.",
          kn: "Brands ಮತ್ತು Models ನೀವು ಸೇವೆ ಸಲ್ಲಿಸುವ ಸಾಧನಗಳನ್ನು ವಿವರಿಸುತ್ತವೆ (ಉದಾ. Brand: Samsung, Model: Galaxy A14) ಮತ್ತು ಇವುಗಳ ಅಡಿಯಲ್ಲೇ ನಿಮ್ಮ BOM ಬಿಡಿಭಾಗಗಳು ಮತ್ತು workorder ಇನ್‌ಟೇಕ್ ದಾಖಲಾಗುತ್ತವೆ. Solutions ಎಂದರೆ ನೀವು ಒಂದು ಕೆಲಸಕ್ಕೆ ಲಗತ್ತಿಸಬಹುದಾದ ಪ್ರಮಾಣಿತ ರಿಪೇರಿ ವಿಧಾನಗಳು/ಪರಿಹಾರಗಳ ಗ್ರಂಥಾಲಯ. Fault Codes ಮತ್ತು Symptom Codes ಎಂದರೆ ಸಾಧನದಲ್ಲಿ ಏನು ತಪ್ಪಾಗಿದೆ ಮತ್ತು ಗ್ರಾಹಕರು ಏನು ವರದಿ ಮಾಡಿದ್ದಾರೆ ಎಂಬುದಕ್ಕೆ ಚಿಕ್ಕ, ಮರುಬಳಕೆ ಮಾಡಬಹುದಾದ ಲೇಬಲ್‌ಗಳು — ಇವುಗಳನ್ನು ಸ್ಥಿರವಾಗಿ ಬಳಸುವುದೇ ನಿಮ್ಮ Reports ಮತ್ತು Analytics ಕಾಲಾನಂತರದಲ್ಲಿ ಅರ್ಥಪೂರ್ಣವಾಗಿರುವಂತೆ ಮಾಡುತ್ತದೆ, ಇಲ್ಲದಿದ್ದರೆ ಪ್ರತಿ ತಂತ್ರಜ್ಞನೂ ಅದೇ ಸಮಸ್ಯೆಗೆ ಬೇರೆ ಬೇರೆಯಾಗಿ ಟೈಪ್ ಮಾಡುತ್ತಾರೆ.",
        },
      },
      {
        q: {
          en: "Do I have to pre-create a Brand/Model before I can use it on a workorder?",
          hi: "क्या workorder में इस्तेमाल करने से पहले Brand/Model पहले से बनाना ज़रूरी है?",
          te: "workorder లో ఉపయోగించే ముందు Brand/Model ను ముందుగా సృష్టించాలా?",
          ta: "workorder-இல் பயன்படுத்துவதற்கு முன் Brand/Model-ஐ முன்கூட்டியே உருவாக்க வேண்டுமா?",
          kn: "workorder ನಲ್ಲಿ ಬಳಸುವ ಮೊದಲು Brand/Model ಅನ್ನು ಮೊದಲೇ ರಚಿಸಬೇಕೆ?",
        },
        a: {
          en: "No — the workorder intake form lets you type a new Brand/Model directly and it gets added to your saved list automatically. Pre-creating them is only useful if you want to attach BOM parts or Solutions to that Brand/Model ahead of time.",
          hi: "नहीं — workorder इनटेक फॉर्म में आप नया Brand/Model सीधे टाइप कर सकते हैं और वह अपने आप आपकी सेव लिस्ट में जुड़ जाता है। पहले से बनाना तभी काम आता है जब आप उस Brand/Model से पहले ही BOM पार्ट्स या Solutions जोड़ना चाहें।",
          te: "లేదు — workorder ఇన్‌టేక్ ఫారమ్‌లో మీరు కొత్త Brand/Model ను నేరుగా టైప్ చేయవచ్చు, అది ఆటోమేటిక్‌గా మీ సేవ్ చేసిన లిస్ట్‌కి జోడించబడుతుంది. మీరు ఆ Brand/Model కి ముందుగానే BOM పార్ట్స్ లేదా Solutions జోడించాలనుకుంటేనే ముందుగా సృష్టించడం ఉపయోగపడుతుంది.",
          ta: "இல்லை — workorder intake படிவத்தில் நீங்கள் புதிய Brand/Model-ஐ நேரடியாகத் தட்டச்சு செய்யலாம், அது தானாகவே உங்கள் சேமித்த பட்டியலில் சேர்க்கப்படும். அந்த Brand/Model-க்கு முன்கூட்டியே BOM பாகங்கள் அல்லது Solutions-ஐ இணைக்க விரும்பினால் மட்டுமே முன்கூட்டியே உருவாக்குவது பயனுள்ளதாக இருக்கும்.",
          kn: "ಇಲ್ಲ — workorder ಇನ್‌ಟೇಕ್ ಫಾರ್ಮ್‌ನಲ್ಲಿ ನೀವು ಹೊಸ Brand/Model ಅನ್ನು ನೇರವಾಗಿ ಟೈಪ್ ಮಾಡಬಹುದು ಮತ್ತು ಅದು ಸ್ವಯಂಚಾಲಿತವಾಗಿ ನಿಮ್ಮ ಉಳಿಸಿದ ಪಟ್ಟಿಗೆ ಸೇರಿಸಲ್ಪಡುತ್ತದೆ. ಆ Brand/Model ಗೆ ಮೊದಲೇ BOM ಬಿಡಿಭಾಗಗಳು ಅಥವಾ Solutions ಅನ್ನು ಲಗತ್ತಿಸಲು ಬಯಸಿದರೆ ಮಾತ್ರ ಮೊದಲೇ ರಚಿಸುವುದು ಉಪಯುಕ್ತವಾಗಿದೆ.",
        },
      },
    ],
  },
  {
    title: "Customers",
    items: [
      {
        q: {
          en: "Do I need to create a Customer record before starting a workorder?",
          hi: "क्या workorder शुरू करने से पहले Customer रिकॉर्ड बनाना ज़रूरी है?",
          te: "workorder మొదలుపెట్టడానికి ముందు Customer రికార్డ్ సృష్టించాలా?",
          ta: "workorder தொடங்குவதற்கு முன் Customer பதிவை உருவாக்க வேண்டுமா?",
          kn: "workorder ಪ್ರಾರಂಭಿಸುವ ಮೊದಲು Customer ದಾಖಲೆಯನ್ನು ರಚಿಸಬೇಕೆ?",
        },
        a: {
          en: "No — the workorder intake form captures the customer's name, phone, and address inline, and a returning customer's details autofill from workorder history. The standalone Customers list is for browsing/searching everyone who's ever brought in a device and their full job history, not a gate you must pass through first.",
          hi: "नहीं — workorder इनटेक फॉर्म में ही कस्टमर का नाम, फ़ोन, और पता भर लिया जाता है, और पुराने कस्टमर की डिटेल्स workorder history से अपने आप भर जाती हैं। अलग Customers लिस्ट सिर्फ़ उन सभी को ब्राउज़/खोजने के लिए है जो कभी डिवाइस लेकर आए हैं और उनकी पूरी जॉब हिस्ट्री देखने के लिए, यह कोई पहले पार करने वाला चरण नहीं है।",
          te: "లేదు — workorder ఇన్‌టేక్ ఫారమ్‌లోనే కస్టమర్ పేరు, ఫోన్, చిరునామా నమోదు అవుతుంది, పాత కస్టమర్ వివరాలు workorder history నుండి ఆటోమేటిక్‌గా నింపబడతాయి. ప్రత్యేక Customers లిస్ట్ కేవలం ఎప్పుడైనా డివైజ్ తీసుకువచ్చిన వారందరినీ మరియు వారి పూర్తి జాబ్ హిస్టరీని బ్రౌజ్/సెర్చ్ చేయడానికి మాత్రమే, ఇది ముందుగా దాటాల్సిన గేట్ కాదు.",
          ta: "இல்லை — workorder intake படிவமே வாடிக்கையாளரின் பெயர், தொலைபேசி, முகவரியை உள்ளடக்கியுள்ளது, மேலும் மீண்டும் வரும் வாடிக்கையாளரின் விவரங்கள் workorder history-இலிருந்து தானாக நிரப்பப்படும். தனி Customers பட்டியல் என்பது எப்போதாவது சாதனத்தைக் கொண்டு வந்த அனைவரையும் அவர்களின் முழு வேலை வரலாற்றையும் உலாவ/தேட மட்டுமே, இது நீங்கள் முதலில் கடக்க வேண்டிய நுழைவாயில் அல்ல.",
          kn: "ಇಲ್ಲ — workorder ಇನ್‌ಟೇಕ್ ಫಾರ್ಮ್ ಗ್ರಾಹಕರ ಹೆಸರು, ಫೋನ್, ಮತ್ತು ವಿಳಾಸವನ್ನು ಒಳಗೊಂಡೇ ಸೆರೆಹಿಡಿಯುತ್ತದೆ, ಮತ್ತು ಹಿಂತಿರುಗಿ ಬರುವ ಗ್ರಾಹಕರ ವಿವರಗಳು workorder history ಇಂದ ಸ್ವಯಂಚಾಲಿತವಾಗಿ ತುಂಬಲ್ಪಡುತ್ತವೆ. ಪ್ರತ್ಯೇಕ Customers ಪಟ್ಟಿ ಎಂದಿಗಾದರೂ ಸಾಧನ ತಂದ ಎಲ್ಲರನ್ನೂ ಮತ್ತು ಅವರ ಸಂಪೂರ್ಣ ಕೆಲಸದ ಇತಿಹಾಸವನ್ನು ಬ್ರೌಸ್/ಹುಡುಕಲು ಮಾತ್ರ, ಇದು ನೀವು ಮೊದಲು ದಾಟಬೇಕಾದ ಗೇಟ್ ಅಲ್ಲ.",
        },
      },
    ],
  },
  {
    title: "Billing & Invoices",
    items: [
      {
        q: {
          en: "What's the difference between an Estimate, an Invoice, and a Credit/Debit Note?",
          hi: "Estimate, Invoice, और Credit/Debit Note में क्या फ़र्क़ है?",
          te: "Estimate, Invoice, మరియు Credit/Debit Note మధ్య తేడా ఏమిటి?",
          ta: "Estimate, Invoice, மற்றும் Credit/Debit Note ஆகியவற்றுக்கு இடையேயான வேறுபாடு என்ன?",
          kn: "Estimate, Invoice, ಮತ್ತು Credit/Debit Note ನಡುವಿನ ವ್ಯತ್ಯಾಸವೇನು?",
        },
        a: {
          en: "An Estimate is a pre-work price quote, not a billing document. An Invoice is the actual tax document raised once work is done (from Service Centre, generated on Close, or created directly from the Billing module for non-repair sales). A Credit Note reduces what a customer owes (a refund/correction); a Debit Note increases it (an additional charge after the fact).",
          hi: "Estimate काम शुरू होने से पहले का रेट कोटेशन है, यह बिलिंग डॉक्यूमेंट नहीं है। Invoice असली टैक्स डॉक्यूमेंट है जो काम पूरा होने पर बनता है (Service Centre से Close पर, या गैर-रिपेयर बिक्री के लिए सीधे Billing मॉड्यूल से)। Credit Note कस्टमर की देनदारी घटाता है (रिफंड/सुधार); Debit Note उसे बढ़ाता है (बाद में अतिरिक्त चार्ज)।",
          te: "Estimate అనేది పని ప్రారంభానికి ముందు ధరల కోటేషన్, ఇది బిల్లింగ్ డాక్యుమెంట్ కాదు. Invoice అనేది పని పూర్తయిన తర్వాత రూపొందించే అసలైన టాక్స్ డాక్యుమెంట్ (Service Centre నుండి Close పై, లేదా రిపేర్ కాని అమ్మకాలకు నేరుగా Billing మాడ్యూల్ నుండి). Credit Note కస్టమర్ బాకీని తగ్గిస్తుంది (రిఫండ్/సవరణ); Debit Note దానిని పెంచుతుంది (తర్వాత అదనపు ఛార్జి).",
          ta: "Estimate என்பது வேலைக்கு முந்தைய விலை மேற்கோள், இது ஒரு பில்லிங் ஆவணம் அல்ல. Invoice என்பது வேலை முடிந்ததும் எழுப்பப்படும் உண்மையான வரி ஆவணம் (Service Centre-இலிருந்து Close-இல், அல்லது பழுதுபார்ப்பு அல்லாத விற்பனைகளுக்கு நேரடியாக Billing மாட்யூலிலிருந்து). Credit Note வாடிக்கையாளர் செலுத்த வேண்டியதைக் குறைக்கிறது (பணத்தைத் திரும்பப் பெறுதல்/திருத்தம்); Debit Note அதை அதிகரிக்கிறது (பின்னர் கூடுதல் கட்டணம்).",
          kn: "Estimate ಎಂದರೆ ಕೆಲಸಕ್ಕೂ ಮೊದಲಿನ ಬೆಲೆ ಕೋಟ್, ಇದು ಬಿಲ್ಲಿಂಗ್ ದಾಖಲೆಯಲ್ಲ. Invoice ಎಂದರೆ ಕೆಲಸ ಪೂರ್ಣಗೊಂಡ ನಂತರ ಎಬ್ಬಿಸಲಾದ ನಿಜವಾದ ತೆರಿಗೆ ದಾಖಲೆ (Service Centre ನಿಂದ Close ನಲ್ಲಿ, ಅಥವಾ ರಿಪೇರಿಯೇತರ ಮಾರಾಟಗಳಿಗೆ ನೇರವಾಗಿ Billing ಮಾಡ್ಯೂಲ್‌ನಿಂದ). Credit Note ಗ್ರಾಹಕರು ಪಾವತಿಸಬೇಕಾದದ್ದನ್ನು ಕಡಿಮೆ ಮಾಡುತ್ತದೆ (ಮರುಪಾವತಿ/ತಿದ್ದುಪಡಿ); Debit Note ಅದನ್ನು ಹೆಚ್ಚಿಸುತ್ತದೆ (ನಂತರದ ಹೆಚ್ಚುವರಿ ಶುಲ್ಕ).",
        },
      },
      {
        q: {
          en: "Why does an invoice show CGST+SGST on one job and IGST on another?",
          hi: "एक जॉब पर इनवॉइस में CGST+SGST और दूसरे पर IGST क्यों दिखता है?",
          te: "ఒక జాబ్‌పై ఇన్వాయిస్‌లో CGST+SGST మరియు మరొక దానిపై IGST ఎందుకు కనిపిస్తుంది?",
          ta: "ஒரு வேலையின் இன்வாய்ஸில் CGST+SGST-ம், மற்றொன்றில் IGST-ம் ஏன் காட்டப்படுகிறது?",
          kn: "ಒಂದು ಕೆಲಸದ ಇನ್‌ವಾಯ್ಸ್‌ನಲ್ಲಿ CGST+SGST ಮತ್ತು ಇನ್ನೊಂದರಲ್ಲಿ IGST ಏಕೆ ಕಾಣಿಸುತ್ತದೆ?",
        },
        a: {
          en: "It's based on place of supply: if the customer's state matches your own business state (set in Settings), the invoice splits GST into CGST+SGST at half the rate each. If the customer is in a different state, the whole rate is charged as IGST instead. This is computed automatically from your Settings state and the customer's state on the record.",
          hi: "यह place of supply पर निर्भर करता है: अगर कस्टमर का राज्य आपके बिज़नेस के राज्य (Settings में सेट) से मिलता है, तो इनवॉइस GST को CGST+SGST में आधे-आधे रेट पर बाँट देता है। अगर कस्टमर किसी दूसरे राज्य में है, तो पूरा रेट IGST के रूप में लगता है। यह आपकी Settings में सेट राज्य और रिकॉर्ड पर कस्टमर के राज्य से अपने आप गिना जाता है।",
          te: "ఇది place of supply పై ఆధారపడి ఉంటుంది: కస్టమర్ రాష్ట్రం మీ బిజినెస్ రాష్ట్రంతో (Settings లో సెట్ చేసినది) సరిపోతే, ఇన్వాయిస్ GST ని CGST+SGST గా సగం సగం రేటుతో విభజిస్తుంది. కస్టమర్ వేరే రాష్ట్రంలో ఉంటే, మొత్తం రేటు IGST గా వసూలు చేయబడుతుంది. ఇది మీ Settings రాష్ట్రం మరియు రికార్డ్‌పై కస్టమర్ రాష్ట్రం నుండి ఆటోమేటిక్‌గా లెక్కించబడుతుంది.",
          ta: "இது place of supply-ஐ அடிப்படையாகக் கொண்டது: வாடிக்கையாளரின் மாநிலம் உங்கள் சொந்த வணிக மாநிலத்துடன் (Settings-இல் அமைக்கப்பட்டது) பொருந்தினால், இன்வாய்ஸ் GST-ஐ CGST+SGST ஆக பாதி பாதி விகிதத்தில் பிரிக்கும். வாடிக்கையாளர் வேறு மாநிலத்தில் இருந்தால், முழு விகிதமும் IGST ஆக வசூலிக்கப்படும். இது உங்கள் Settings மாநிலம் மற்றும் பதிவில் உள்ள வாடிக்கையாளர் மாநிலத்திலிருந்து தானாகக் கணக்கிடப்படுகிறது.",
          kn: "ಇದು place of supply ಅನ್ನು ಆಧರಿಸಿದೆ: ಗ್ರಾಹಕರ ರಾಜ್ಯವು ನಿಮ್ಮ ಸ್ವಂತ ವ್ಯಾಪಾರ ರಾಜ್ಯಕ್ಕೆ (Settings ನಲ್ಲಿ ಸೆಟ್ ಮಾಡಿದ) ಹೊಂದಿಕೆಯಾದರೆ, ಇನ್‌ವಾಯ್ಸ್ GST ಅನ್ನು CGST+SGST ಆಗಿ ತಲಾ ಅರ್ಧ ದರದಲ್ಲಿ ವಿಭಜಿಸುತ್ತದೆ. ಗ್ರಾಹಕರು ಬೇರೆ ರಾಜ್ಯದಲ್ಲಿದ್ದರೆ, ಪೂರ್ಣ ದರವನ್ನು IGST ಆಗಿ ವಿಧಿಸಲಾಗುತ್ತದೆ. ಇದನ್ನು ನಿಮ್ಮ Settings ರಾಜ್ಯ ಮತ್ತು ದಾಖಲೆಯಲ್ಲಿನ ಗ್ರಾಹಕರ ರಾಜ್ಯದಿಂದ ಸ್ವಯಂಚಾಲಿತವಾಗಿ ಲೆಕ್ಕಹಾಕಲಾಗುತ್ತದೆ.",
        },
      },
      {
        q: {
          en: "Why did an invoice print as a plain 'BILL' instead of a 'TAX INVOICE'?",
          hi: "इनवॉइस 'TAX INVOICE' की जगह सादा 'BILL' बनकर क्यों प्रिंट हुआ?",
          te: "ఇన్వాయిస్ 'TAX INVOICE' కు బదులుగా సాధారణ 'BILL' గా ఎందుకు ప్రింట్ అయింది?",
          ta: "இன்வாய்ஸ் 'TAX INVOICE'-க்குப் பதிலாக சாதாரண 'BILL' ஆக ஏன் அச்சிடப்பட்டது?",
          kn: "ಇನ್‌ವಾಯ್ಸ್ 'TAX INVOICE' ಬದಲಿಗೆ ಸರಳ 'BILL' ಆಗಿ ಏಕೆ ಮುದ್ರಿತವಾಯಿತು?",
        },
        a: {
          en: "Any invoice that carries zero tax (e.g. a fully warranty/no-charge job) prints as a plain Bill rather than a Tax Invoice — labelling a zero-tax document as a tax invoice would be inaccurate.",
          hi: "जिस भी इनवॉइस पर टैक्स शून्य होता है (जैसे पूरी वारंटी/बिना चार्ज वाली जॉब), वह Tax Invoice की जगह सादा Bill बनकर प्रिंट होता है — शून्य-टैक्स डॉक्यूमेंट को Tax Invoice कहना ग़लत होगा।",
          te: "సున్నా టాక్స్ ఉన్న ఏ ఇన్వాయిస్ అయినా (ఉదా. పూర్తి వారంటీ/ఛార్జి లేని జాబ్) Tax Invoice కు బదులుగా సాధారణ Bill గా ప్రింట్ అవుతుంది — సున్నా-టాక్స్ డాక్యుమెంట్‌ను Tax Invoice అని లేబుల్ చేయడం సరికాదు.",
          ta: "பூஜ்ஜிய வரி கொண்ட எந்த இன்வாய்ஸும் (எ.கா. முழு உத்தரவாதம்/கட்டணமில்லா வேலை) Tax Invoice-க்குப் பதிலாக சாதாரண Bill ஆக அச்சிடப்படும் — பூஜ்ஜிய-வரி ஆவணத்தை Tax Invoice என்று குறிப்பது தவறானதாக இருக்கும்.",
          kn: "ಶೂನ್ಯ ತೆರಿಗೆ ಹೊಂದಿರುವ ಯಾವುದೇ ಇನ್‌ವಾಯ್ಸ್ (ಉದಾ. ಸಂಪೂರ್ಣ ವಾರಂಟಿ/ಶುಲ್ಕರಹಿತ ಕೆಲಸ) Tax Invoice ಬದಲಿಗೆ ಸರಳ Bill ಆಗಿ ಮುದ್ರಿತವಾಗುತ್ತದೆ — ಶೂನ್ಯ-ತೆರಿಗೆ ದಾಖಲೆಯನ್ನು Tax Invoice ಎಂದು ಲೇಬಲ್ ಮಾಡುವುದು ತಪ್ಪಾಗುತ್ತದೆ.",
        },
      },
      {
        q: {
          en: "How do I get my logo, bank details, or a UPI QR to show up on invoices?",
          hi: "इनवॉइस पर अपना लोगो, बैंक डिटेल्स, या UPI QR कैसे दिखाऊँ?",
          te: "నా లోగో, బ్యాంక్ వివరాలు, లేదా UPI QR ఇన్వాయిస్‌లపై ఎలా కనిపించేలా చేయాలి?",
          ta: "எனது லோகோ, வங்கி விவரங்கள், அல்லது UPI QR-ஐ இன்வாய்ஸ்களில் எப்படி காட்டுவது?",
          kn: "ನನ್ನ ಲೋಗೋ, ಬ್ಯಾಂಕ್ ವಿವರಗಳು, ಅಥವಾ UPI QR ಅನ್ನು ಇನ್‌ವಾಯ್ಸ್‌ಗಳಲ್ಲಿ ಹೇಗೆ ಕಾಣಿಸುವಂತೆ ಮಾಡುವುದು?",
        },
        a: {
          en: "All three come from Settings: upload your logo under Business Profile, bank details under Bank Details, and your UPI VPA under Config. Each only prints when you've actually filled it in — nothing shows a placeholder value.",
          hi: "तीनों Settings से आते हैं: Business Profile के नीचे लोगो अपलोड करें, Bank Details के नीचे बैंक डिटेल्स, और Config के नीचे अपना UPI VPA। हर एक तभी प्रिंट होता है जब आपने उसे वाकई भरा हो — कोई प्लेसहोल्डर वैल्यू नहीं दिखती।",
          te: "మూడూ Settings నుండి వస్తాయి: Business Profile కింద మీ లోగోను అప్‌లోడ్ చేయండి, Bank Details కింద బ్యాంక్ వివరాలు, మరియు Config కింద మీ UPI VPA. మీరు నిజంగా నింపినప్పుడు మాత్రమే ప్రతి ఒక్కటి ప్రింట్ అవుతుంది — ఏదీ ప్లేస్‌హోల్డర్ విలువను చూపదు.",
          ta: "மூன்றும் Settings-இலிருந்து வருகின்றன: Business Profile-இன் கீழ் உங்கள் லோகோவைப் பதிவேற்றவும், Bank Details-இன் கீழ் வங்கி விவரங்கள், மற்றும் Config-இன் கீழ் உங்கள் UPI VPA. நீங்கள் உண்மையில் நிரப்பியிருந்தால் மட்டுமே ஒவ்வொன்றும் அச்சிடப்படும் — எதுவும் இடம்பிடிப்பான் மதிப்பைக் காட்டாது.",
          kn: "ಮೂರೂ Settings ನಿಂದ ಬರುತ್ತವೆ: Business Profile ಅಡಿಯಲ್ಲಿ ನಿಮ್ಮ ಲೋಗೋವನ್ನು ಅಪ್‌ಲೋಡ್ ಮಾಡಿ, Bank Details ಅಡಿಯಲ್ಲಿ ಬ್ಯಾಂಕ್ ವಿವರಗಳು, ಮತ್ತು Config ಅಡಿಯಲ್ಲಿ ನಿಮ್ಮ UPI VPA. ನೀವು ನಿಜವಾಗಿ ಭರ್ತಿ ಮಾಡಿದಾಗ ಮಾತ್ರ ಪ್ರತಿಯೊಂದೂ ಮುದ್ರಿತವಾಗುತ್ತದೆ — ಯಾವುದೂ ಪ್ಲೇಸ್‌ಹೋಲ್ಡರ್ ಮೌಲ್ಯವನ್ನು ತೋರಿಸುವುದಿಲ್ಲ.",
        },
      },
    ],
  },
  {
    title: "Settings",
    items: [
      {
        q: {
          en: "What lives under Settings?",
          hi: "Settings के नीचे क्या-क्या है?",
          te: "Settings కింద ఏమేమి ఉంటాయి?",
          ta: "Settings-இன் கீழ் என்னென்ன உள்ளன?",
          kn: "Settings ಅಡಿಯಲ್ಲಿ ಏನೇನಿದೆ?",
        },
        a: {
          en: "Business Profile (name/address/GSTIN/logo/timezone/currency), Bank Details (for invoices), Config (default labour charge, UPI VPA, Terms & Conditions text), and Numbering (how each document type's number/prefix is generated). If you have the Service Centre module, there's also a read-only summary tab linking back to your Service Centre-specific setup and Telegram connection status.",
          hi: "Business Profile (नाम/पता/GSTIN/लोगो/टाइमज़ोन/करेंसी), Bank Details (इनवॉइस के लिए), Config (डिफ़ॉल्ट लेबर चार्ज, UPI VPA, Terms & Conditions टेक्स्ट), और Numbering (हर डॉक्यूमेंट टाइप का नंबर/प्रीफ़िक्स कैसे बनता है)। अगर आपके पास Service Centre मॉड्यूल है, तो एक read-only सारांश टैब भी है जो आपके Service Centre सेटअप और Telegram कनेक्शन स्टेटस से जुड़ता है।",
          te: "Business Profile (పేరు/చిరునామా/GSTIN/లోగో/టైమ్‌జోన్/కరెన్సీ), Bank Details (ఇన్వాయిస్‌ల కోసం), Config (డిఫాల్ట్ లేబర్ ఛార్జి, UPI VPA, Terms & Conditions టెక్స్ట్), మరియు Numbering (ప్రతి డాక్యుమెంట్ టైప్ నంబర్/ప్రిఫిక్స్ ఎలా జనరేట్ అవుతుంది). మీకు Service Centre మాడ్యూల్ ఉంటే, మీ Service Centre-నిర్దిష్ట సెటప్ మరియు Telegram కనెక్షన్ స్థితిని లింక్ చేసే read-only సారాంశ ట్యాబ్ కూడా ఉంటుంది.",
          ta: "Business Profile (பெயர்/முகவரி/GSTIN/லோகோ/நேர மண்டலம்/நாணயம்), Bank Details (இன்வாய்ஸ்களுக்கு), Config (இயல்புநிலை தொழிலாளர் கட்டணம், UPI VPA, Terms & Conditions உரை), மற்றும் Numbering (ஒவ்வொரு ஆவண வகையின் எண்/முன்னொட்டு எப்படி உருவாக்கப்படுகிறது). உங்களிடம் Service Centre மாட்யூல் இருந்தால், உங்கள் Service Centre-குறிப்பிட்ட அமைப்பு மற்றும் Telegram இணைப்பு நிலைக்கு இணைக்கும் read-only சுருக்கத் தாவலும் உள்ளது.",
          kn: "Business Profile (ಹೆಸರು/ವಿಳಾಸ/GSTIN/ಲೋಗೋ/ಟೈಮ್‌ಜೋನ್/ಕರೆನ್ಸಿ), Bank Details (ಇನ್‌ವಾಯ್ಸ್‌ಗಳಿಗಾಗಿ), Config (ಡೀಫಾಲ್ಟ್ ಕಾರ್ಮಿಕ ಶುಲ್ಕ, UPI VPA, Terms & Conditions ಪಠ್ಯ), ಮತ್ತು Numbering (ಪ್ರತಿ ದಾಖಲೆ ಪ್ರಕಾರದ ಸಂಖ್ಯೆ/ಪ್ರಿಫಿಕ್ಸ್ ಹೇಗೆ ರಚಿಸಲ್ಪಡುತ್ತದೆ). ನಿಮಗೆ Service Centre ಮಾಡ್ಯೂಲ್ ಇದ್ದರೆ, ನಿಮ್ಮ Service Centre-ನಿರ್ದಿಷ್ಟ ಸೆಟಪ್ ಮತ್ತು Telegram ಸಂಪರ್ಕ ಸ್ಥಿತಿಗೆ ಲಿಂಕ್ ಮಾಡುವ read-only ಸಾರಾಂಶ ಟ್ಯಾಬ್ ಕೂಡ ಇದೆ.",
        },
      },
      {
        q: {
          en: "Can I customize the numbering format for invoices vs job cards?",
          hi: "क्या मैं invoices और job cards के लिए अलग नंबरिंग फ़ॉर्मैट सेट कर सकता हूँ?",
          te: "invoices మరియు job cards కోసం వేర్వేరు నంబరింగ్ ఫార్మాట్‌ను నేను కస్టమైజ్ చేయవచ్చా?",
          ta: "invoices மற்றும் job cards-க்கு வெவ்வேறு எண் வடிவமைப்பை நான் தனிப்பயனாக்க முடியுமா?",
          kn: "invoices ಮತ್ತು job cards ಗಾಗಿ ಸಂಖ್ಯಾ ಫಾರ್ಮ್ಯಾಟ್ ಅನ್ನು ನಾನು ಕಸ್ಟಮೈಸ್ ಮಾಡಬಹುದೇ?",
        },
        a: {
          en: "Yes — Settings > Numbering lets you override the prefix, starting number, and format per document type (e.g. INV- for B2B invoices, BILL- for B2C, JC- for job cards) instead of using the platform-wide default scheme.",
          hi: "हाँ — Settings > Numbering में आप हर डॉक्यूमेंट टाइप के लिए प्रीफ़िक्स, शुरुआती नंबर, और फ़ॉर्मैट (जैसे B2B इनवॉइस के लिए INV-, B2C के लिए BILL-, job cards के लिए JC-) प्लेटफ़ॉर्म की डिफ़ॉल्ट स्कीम की जगह सेट कर सकते हैं।",
          te: "అవును — Settings > Numbering లో మీరు ప్లాట్‌ఫారమ్-వ్యాప్త డిఫాల్ట్ స్కీమ్‌కు బదులుగా ప్రతి డాక్యుమెంట్ టైప్‌కు ప్రిఫిక్స్, ప్రారంభ నంబర్, మరియు ఫార్మాట్‌ను (ఉదా. B2B ఇన్వాయిస్‌లకు INV-, B2C కి BILL-, job cards కి JC-) మార్చవచ్చు.",
          ta: "ஆம் — Settings > Numbering-இல் நீங்கள் தளம் தழுவிய இயல்புநிலை திட்டத்திற்குப் பதிலாக ஒவ்வொரு ஆவண வகைக்கும் முன்னொட்டு, தொடக்க எண், மற்றும் வடிவமைப்பை (எ.கா. B2B இன்வாய்ஸ்களுக்கு INV-, B2C-க்கு BILL-, job cards-க்கு JC-) மாற்றியமைக்கலாம்.",
          kn: "ಹೌದು — Settings > Numbering ನಲ್ಲಿ ನೀವು ವೇದಿಕೆ-ವ್ಯಾಪಿ ಡೀಫಾಲ್ಟ್ ಯೋಜನೆಯ ಬದಲಿಗೆ ಪ್ರತಿ ದಾಖಲೆ ಪ್ರಕಾರಕ್ಕೆ ಪ್ರಿಫಿಕ್ಸ್, ಆರಂಭಿಕ ಸಂಖ್ಯೆ, ಮತ್ತು ಫಾರ್ಮ್ಯಾಟ್ ಅನ್ನು (ಉದಾ. B2B ಇನ್‌ವಾಯ್ಸ್‌ಗಳಿಗೆ INV-, B2C ಗೆ BILL-, job cards ಗೆ JC-) ಬದಲಾಯಿಸಬಹುದು.",
        },
      },
    ],
  },
  {
    title: "Telegram Alerts",
    items: [
      {
        q: {
          en: "What do Telegram Alerts actually do?",
          hi: "Telegram Alerts असल में क्या करते हैं?",
          te: "Telegram Alerts నిజంగా ఏమి చేస్తాయి?",
          ta: "Telegram Alerts உண்மையில் என்ன செய்கின்றன?",
          kn: "Telegram Alerts ನಿಜವಾಗಿ ಏನು ಮಾಡುತ್ತವೆ?",
        },
        a: {
          en: "Once you link your Telegram chat (Service Centre > Telegram, generate a code and open it in Telegram), this app can push notifications there — new workorders, status changes, and other events relevant to your business — without needing a dedicated mobile app.",
          hi: "एक बार आपका Telegram चैट लिंक हो जाए (Service Centre > Telegram, कोड जनरेट करें और उसे Telegram में खोलें), तो यह ऐप वहाँ नोटिफिकेशन भेज सकता है — नए workorders, स्टेटस बदलाव, और आपके बिज़नेस से जुड़ी दूसरी घटनाएँ — बिना किसी अलग मोबाइल ऐप के।",
          te: "మీ Telegram చాట్‌ను లింక్ చేసిన తర్వాత (Service Centre > Telegram, ఒక కోడ్ జనరేట్ చేసి దానిని Telegram లో తెరవండి), ఈ యాప్ అక్కడ నోటిఫికేషన్‌లను పంపగలదు — కొత్త workorders, స్థితి మార్పులు, మరియు మీ బిజినెస్‌కు సంబంధించిన ఇతర ఈవెంట్‌లు — ప్రత్యేక మొబైల్ యాప్ అవసరం లేకుండా.",
          ta: "உங்கள் Telegram அரட்டையை இணைத்ததும் (Service Centre > Telegram, ஒரு குறியீட்டை உருவாக்கி அதை Telegram-இல் திறக்கவும்), இந்த ஆப் அங்கு அறிவிப்புகளை அனுப்ப முடியும் — புதிய workorders, நிலை மாற்றங்கள், மற்றும் உங்கள் வணிகத்துடன் தொடர்புடைய பிற நிகழ்வுகள் — தனி மொபைல் ஆப் தேவையின்றி.",
          kn: "ನಿಮ್ಮ Telegram ಚಾಟ್ ಅನ್ನು ಲಿಂಕ್ ಮಾಡಿದ ನಂತರ (Service Centre > Telegram, ಒಂದು ಕೋಡ್ ರಚಿಸಿ ಅದನ್ನು Telegram ನಲ್ಲಿ ತೆರೆಯಿರಿ), ಈ ಆ್ಯಪ್ ಅಲ್ಲಿ ಅಧಿಸೂಚನೆಗಳನ್ನು ಕಳುಹಿಸಬಹುದು — ಹೊಸ workorders, ಸ್ಥಿತಿ ಬದಲಾವಣೆಗಳು, ಮತ್ತು ನಿಮ್ಮ ವ್ಯಾಪಾರಕ್ಕೆ ಸಂಬಂಧಿಸಿದ ಇತರ ಘಟನೆಗಳು — ಪ್ರತ್ಯೇಕ ಮೊಬೈಲ್ ಆ್ಯಪ್ ಅಗತ್ಯವಿಲ್ಲದೆ.",
        },
      },
    ],
  },
];

export default async function HelpPage({ params: requestParams }: { params: Promise<{ partnerId: string }> }) {
  const params = await requestParams;

  const videos = await getTutorialVideosForPartner(params.partnerId);
  const generalVideos = videos.filter((v) => !v.sectionSlug);
  const videosBySection = videos.reduce<Record<string, TutorialVideo[]>>((acc, v) => {
    if (!v.sectionSlug) return acc;
    (acc[v.sectionSlug] ??= []).push(v);
    return acc;
  }, {});
  const telegramBotUsername = env.telegramBotUsername();
  const telegramChatLink = telegramBotUsername ? `https://t.me/${telegramBotUsername}` : null;
  const whatsappNumber = env.platformSupportWhatsappNumber();
  const whatsappChatLink = whatsappNumber
    ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
        "Hi, I have a question about my My Biz Flow account."
      )}`
    : null;

  return (
    <AppShell topbarTitle="Help & Tutorials">
      <div>
        <h1 className="font-display text-2xl font-bold text-text">Help &amp; Tutorials</h1>
        <p className="mt-1 max-w-[65ch] text-sm text-text-muted">
          Written guides covering how each part of My Biz Flow actually works. Click a question to
          expand its answer.
        </p>

        {(telegramChatLink || whatsappChatLink) && (
          <div className="mt-4 rounded-lg border border-border bg-bg-raised p-4">
            <h2 className="font-display text-sm font-bold text-text">Still stuck? Chat with us</h2>
            <p className="mt-1 max-w-[65ch] text-sm text-text-muted">
              Prefer talking to a person? Reach My Biz Flow support directly.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {telegramChatLink && (
                <a href={telegramChatLink} target="_blank" rel="noopener noreferrer" className="btn-accent">
                  Chat with us on Telegram
                </a>
              )}
              {whatsappChatLink && (
                <a href={whatsappChatLink} target="_blank" rel="noopener noreferrer" className="btn-outline">
                  Chat with us on WhatsApp
                </a>
              )}
            </div>
          </div>
        )}

        <TutorialVideoGrid videos={generalVideos} />

        <HelpAccordion sections={HELP_SECTIONS} videosBySection={videosBySection} />
      </div>
    </AppShell>
  );
}
