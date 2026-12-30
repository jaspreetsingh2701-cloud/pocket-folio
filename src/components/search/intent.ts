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
  ['home', 'घर'],
  ['address', 'पता', 'पते'],
  ['phone', 'फ़ोन', 'फोन', 'मोबाइल', 'mobile'],
  ['email', 'ईमेल'],
  ['insurance', 'बीमा'],
  ['bank', 'बैंक'],
  ['licence', 'license', 'लाइसेंस'],
  ['aadhaar', 'aadhar', 'आधार'],
  ['pan', 'पैन'],
  ['id', 'पहचान', 'आईडी'],
  ['doctor', 'डॉक्टर'],
  ['school', 'स्कूल'],
  ['visa', 'वीज़ा', 'वीजा'],
  ['number', 'नंबर', 'नम्बर'],
  ['salary', 'वेतन', 'सैलरी'],
  ['document', 'documents', 'दस्तावेज़', 'दस्तावेज'],
  ['family', 'परिवार', 'फैमिली', 'parivar'],
].map((group) => group.map((word) => word.normalize()))

const words = (text: string) =>
  text
    .normalize()
    .toLowerCase()
    .replace(/[?!.।,]+$/u, '')
    .trim()
    .split(/\s+/)
const ignore = new Set(
  words(
    'buscar busca mi mis trouver mon mes affiche أظهر ابحث عن میرا میرے دکھائیں تلاش کریں please find show me my search for get where is are the all family our मेरा मेरे मेरी मुझे सभी सारे सारी सब के का की में ढूंढो ढूँढो खोजो खोजें दिखाओ दिखाइए बताओ परिवार फैमिली mera meri mere dikhao dikha do dhoondo dhundo sab sabhi ke ki ka parivar mujhe',
  ),
)
const groupWords = new Set(words('family all our सभी सारे सारी सब परिवार फैमिली sab sabhi parivar'))
const personal = new Set(words('my मेरा मेरे मेरी mera meri mere'))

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
