// Both typed and dictated phrases are interpreted locally. Keep unknown words
// (including people and places) as search terms, without rewriting stored text.
const synonyms = [
  [
    'passport',
    'pasaporte',
    'pasaportes',
    'passeport',
    'passeports',
    'جواز',
    'سفري',
    'پاسپورٹ',
    'passports',
    'पासपोर्ट',
    'पासपोर्ट्स',
  ],
  ['travel', 'viaje', 'voyage', 'سفر', 'السفر', 'trip', 'यात्रा', 'सफ़र', 'सफर', 'ट्रैवल', 'ट्रेवल'],
  ['dubai', 'dubái', 'dubaï', 'دبي', 'دبئی', 'दुबई'],
  [
    'career',
    'carrera',
    'carrière',
    'العمل',
    'ملازمت',
    'करियर',
    'कैरियर',
    'नौकरी',
    'जॉब',
    'job',
    'employment',
  ],
  ['finance', 'finanzas', 'finances', 'المال', 'مالیات', 'वित्त', 'फाइनेंस'],
  ['vehicle', 'vehículo', 'véhicule', 'المركبة', 'گاڑی', 'वाहन', 'गाड़ी', 'कार'],
  ['home', 'casa', 'hogar', 'maison', 'domicile', 'گھر', 'المنزل', 'البيت', 'घर'],
  ['address', 'dirección', 'adresse', 'پتہ', 'العنوان', 'عنوان', 'पता', 'पते'],
  [
    'phone',
    'teléfono',
    'móvil',
    'téléphone',
    'portable',
    'فون',
    'موبائل',
    'هاتف',
    'الهاتف',
    'फ़ोन',
    'फोन',
    'मोबाइल',
    'mobile',
  ],
  ['email', 'correo', 'courriel', 'ای‌میل', 'البريد', 'ईमेल'],
  ['insurance', 'seguro', 'assurance', 'انشورنس', 'التأمين', 'تأمين', 'बीमा'],
  ['bank', 'banco', 'banque', 'بینک', 'بنك', 'البنك', 'बैंक'],
  ['licence', 'licencia', 'permis', 'لائسنس', 'رخصة', 'license', 'लाइसेंस'],
  ['aadhaar', 'aadhar', 'आधार'],
  ['pan', 'पैन'],
  ['id', 'identidad', 'identité', 'شناخت', 'الهوية', 'पहचान', 'आईडी'],
  ['doctor', 'médico', 'médecin', 'ڈاکٹر', 'طبيب', 'الطبيب', 'डॉक्टर'],
  ['school', 'escuela', 'école', 'اسکول', 'مدرسة', 'المدرسة', 'स्कूल'],
  ['visa', 'visado', 'ویزا', 'تأشيرة', 'वीज़ा', 'वीजा'],
  ['number', 'número', 'numéro', 'نمبر', 'رقم', 'नंबर', 'नम्बर'],
  ['salary', 'sueldo', 'salario', 'salaire', 'تنخواہ', 'راتب', 'الراتب', 'वेतन', 'सैलरी'],
  [
    'document',
    'documento',
    'documentos',
    'دستاویز',
    'دستاویزات',
    'مستند',
    'مستندات',
    'المستندات',
    'documents',
    'दस्तावेज़',
    'दस्तावेज',
  ],
  ['family', 'familia', 'famille', 'خاندان', 'عائلة', 'العائلة', 'परिवार', 'फैमिली', 'parivar'],
].map((group) => group.map((word) => word.normalize()))

const words = (text: string) =>
  text
    .normalize()
    .toLowerCase()
    .replace(/جواز(?:ات)? (?:ال)?سفر(?=\s|$|[?؟!.،])/gu, 'جواز')
    // Strip connectors only in their phrase context. Keep initials and names searchable.
    .replace(/\bde la (familia|famille)\b/gu, '$1')
    .replace(/\bviaje a /gu, 'viaje ')
    .replace(/\b(?:le )?voyage à /gu, 'voyage ')
    .replace(/السفر إلى /gu, 'السفر ')
    .replace(/[?؟!.۔।,،]+$/u, '')
    .trim()
    .split(/\s+/)
// A family request offers a wider search. SearchScope still requires explicit consent.
const groupWords = new Set(
  words(
    'family all our सभी सारे सारी सब परिवार फैमिली sab sabhi parivar familia todos todas famille tous toutes عائلة العائلة كل جميع خاندان سبھی تمام',
  ),
)
const personal = new Set(words('my मेरा मेरे मेरी mera meri mere mi mis mon ma mes میرا میرے میری'))
const ignore = new Set([
  ...groupWords,
  ...personal,
  ...words('please find show me search for get where is are the'),
  ...words(
    'मुझे के का की में ढूंढो ढूँढो खोजो खोजें दिखाओ दिखाइए बताओ dikhao dikha do dhoondo dhundo ke ki ka mujhe',
  ),
  ...words('buscar busca encuentra muestra muéstrame los las'),
  ...words('trouver trouve cherche affiche afficher les'),
  ...words('أظهر اعرض ابحث عن لي دکھائیں تلاش کریں کے کی کا'),
])

export function searchIntent(query: string) {
  const tokens = words(query)
  const terms = tokens.filter((word) => !ignore.has(word))
  return {
    phrase: tokens.length > 1 && terms.length < tokens.length,
    all: tokens.some((word) => groupWords.has(word)) && !tokens.some((word) => personal.has(word)),
    terms: terms.length ? terms : tokens,
  }
}

export function matchesTerms(text: string, terms: string[]) {
  const normalized = text.normalize().toLowerCase()
  return terms.every((term) => {
    const group = synonyms.find((items) => items.includes(term))
    return group ? group.some((word) => normalized.includes(word)) : normalized.includes(term)
  })
}
