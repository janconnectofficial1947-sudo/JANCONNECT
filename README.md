# JANCONNECT Firebase v3

यह संस्करण Firebase Email/Password Authentication और Cloud Firestore के साथ वास्तविक अकाउंट तथा text-post feed जोड़ता है।

## GitHub पर अपडेट करें
1. ZIP Extract करें।
2. अपने GitHub repository `JANCONNECT` को खोलें।
3. `Add file` → `Upload files` चुनें।
4. इस ZIP के अंदर की सभी फाइलें/फ़ोल्डर अपलोड करें और पुराने `index.html`, `app.js`, `styles.css` को replace करें।
5. Commit changes करें। GitHub Pages फिर से deploy होगा।

## Firebase में जरूरी सेटिंग
### 1. Email/Password Login चालू करें
Firebase Console → JANCONNECT project → Build → Authentication → Get started → Sign-in method → Email/Password → Enable → Save.

### 2. Firestore Database बनाएं
Firebase Console → Build → Firestore Database → Create database. शुरुआत में production mode चुनें, फिर Rules टैब में इस ZIP की `firestore.rules` सामग्री पेस्ट करके Publish करें।

### 3. वेबसाइट खोलें
https://janconnectofficial1947-sudo.github.io/JANCONNECT/

पहली बार Sign up करें: नाम, ईमेल, पासवर्ड (कम से कम 6 अक्षर)। उसके बाद Login से वापस आ सकते हैं।

## Firestore Rules
`firestore.rules` में दिए नियम signed-in users को पोस्ट पढ़ने देते हैं और केवल logged-in user को अपने नाम से पोस्ट बनाने/बदलने देते हैं। इसे Firestore Rules editor में प्रकाशित करना जरूरी है।

## इस संस्करण की सीमाएं
- Email/password authentication और text-only shared posts जोड़े गए हैं।
- फोटो/वीडियो upload, likes, comments, friend requests अभी इस संस्करण में सक्रिय नहीं हैं।
- Firebase Storage जोड़ने पर billing/plan और Storage Rules की जांच जरूरी हो सकती है।
- यह public social platform है; launch से पहले moderation, reporting, privacy policy, account deletion, rate limits और stronger validation जोड़ें।
- Firebase Web config browser में दिखना सामान्य है; इसे secret न मानें। Service-account private key या user passwords कभी GitHub पर न रखें।

## Project
Firebase project ID: `janconnect-b4c8a`
