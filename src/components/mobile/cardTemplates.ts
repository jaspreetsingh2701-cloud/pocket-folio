import type { Wallet, WalletField, WalletFieldType } from './mobileData'
import type { cardIcons } from './cardIcons'
import { makeId } from './walletRecords.ts'

type FieldSpec = Pick<WalletField, 'label' | 'type' | 'sensitive' | 'section' | 'options'>
export interface CardTemplate {
  title: string
  category: string
  tone: string
  icon: keyof typeof cardIcons
  fields: FieldSpec[]
}

const field = (label: string, type: WalletFieldType = 'input', sensitive = false): FieldSpec => ({
  label,
  type,
  sensitive,
})
const secret = (label: string) => field(label, 'input', true)
const date = (label: string) => field(label, 'date')
const phone = (label = 'Phone') => field(label, 'tel')
const address = (label = 'Address') => field(label, 'textarea')
type Detail = string | FieldSpec
const details = (items: Detail[]) =>
  items.map((item) => (typeof item === 'string' ? field(item) : item))
const section = (name: string, ...items: Detail[]) =>
  details(items).map((item) => ({ ...item, section: name }))

function template(
  title: string,
  category: string,
  tone: string,
  icon: CardTemplate['icon'],
  ...items: Detail[]
): CardTemplate {
  return { title, category, tone, icon, fields: details(items) }
}

const employmentFields: Detail[] = [
  'Company',
  'Job title',
  date('Joining date'),
  date('End date'),
  { ...field('Work mode', 'radio'), options: ['Onsite', 'Remote', 'Hybrid'] },
  'Work location',
  secret('Employee ID'),
  field('Employee email', 'email'),
  field('HR email', 'email'),
  phone('HR contact'),
  secret('EPF member ID'),
  field('Gap explanation', 'textarea', true),
]

const educationFields = [
  date('Start date'),
  date('End date'),
  field('Course type'),
  field('Major'),
  field('Percentage', 'number'),
]

export const employmentTemplate = template(
  'Employment',
  'Career',
  'pink',
  'BriefcaseBusiness',
  ...employmentFields,
)

export const starterCards = [
  template(
    'ID',
    'Identity',
    'sky',
    'IdCard',
    ...section('About me', 'Full name', date('Date of birth'), 'Nationality'),
    ...section('Contact', phone('Mobile'), field('Email', 'email'), phone('Alternate phone')),
    ...section('Address', address('Current address'), address('Permanent address'), 'PIN code'),
    ...section(
      'Identity',
      secret('Passport number'),
      secret('Driving licence number'),
      secret('Aadhaar'),
      secret('PAN'),
    ),
  ),
  template(
    'Finance',
    'Finance',
    'yellow',
    'Landmark',
    'Bank',
    'Account holder',
    secret('Account number'),
    'IFSC',
    secret('UPI ID'),
  ),
  template(
    'Career',
    'Career',
    'pink',
    'BriefcaseBusiness',
    ...employmentFields,
    'Notice period',
    secret('Total CTC'),
    secret('UAN'),
  ),
  template(
    'Vehicle',
    'Vehicle',
    'mint',
    'Car',
    'Make',
    'Model',
    secret('Registration number'),
    'Insurer',
    secret('Policy number'),
  ),
  template(
    'Home',
    'Home',
    'blue',
    'House',
    address('Home address'),
    'Electricity provider',
    secret('Consumer number'),
    'Broadband provider',
    secret('Customer ID'),
  ),
]

export const library = [
  ...starterCards,
  template(
    'Family',
    'Personal',
    'pink',
    'Contact',
    'Full name',
    'Relationship',
    date('Date of birth'),
    phone(),
  ),
  template(
    'Emergency contact',
    'Personal',
    'pink',
    'Contact',
    'Full name',
    'Relationship',
    phone(),
    phone('Alternate phone'),
  ),
  template(
    'Measurements',
    'Personal',
    'lavender',
    'Contact',
    'Height',
    'Shirt size',
    'Trouser size',
    'Shoe size',
  ),
  template(
    'Passport',
    'Identity',
    'sky',
    'IdCard',
    'Full name',
    secret('Passport number'),
    'Nationality',
    date('Issue date'),
  ),
  template('Aadhaar', 'Identity', 'mint', 'IdCard', 'Full name', secret('Aadhaar'), address()),
  template('PAN', 'Identity', 'blue', 'IdCard', 'Full name', secret('PAN')),
  template(
    'Driving licence',
    'Identity',
    'yellow',
    'IdCard',
    'Full name',
    secret('Driving licence number'),
    'Vehicle class',
    date('Issue date'),
  ),
  template(
    'Bank account',
    'Finance',
    'sky',
    'Landmark',
    'Bank',
    'Account holder',
    secret('Account number'),
    'IFSC',
    'Branch',
  ),
  template(
    'Insurance',
    'Finance',
    'mint',
    'Wallet',
    'Insurer',
    secret('Policy number'),
    'Policyholder',
    phone('Helpline'),
  ),
  template(
    'Investments',
    'Finance',
    'yellow',
    'Landmark',
    'Provider',
    'Investment type',
    secret('Folio number'),
    secret('Amount'),
  ),
  employmentTemplate,
  template(
    'Salary',
    'Career',
    'yellow',
    'Wallet',
    'Company',
    secret('Total CTC'),
    secret('Fixed pay'),
    secret('Variable pay'),
  ),
  template('EPF', 'Career', 'mint', 'Landmark', secret('UAN'), secret('Member ID'), 'Company'),
  template(
    'References',
    'Career',
    'lavender',
    'Contact',
    'Full name',
    'Company',
    'Relationship',
    phone(),
    field('Email', 'email'),
  ),
  template(
    'School',
    'Education',
    'sky',
    'Book',
    'School',
    'Board',
    ...educationFields,
    'Year of completion',
    secret('Roll number'),
  ),
  template(
    'College',
    'Education',
    'blue',
    'GraduationCap',
    'College',
    'Degree',
    ...educationFields,
    'Year of graduation',
    secret('Student ID'),
  ),
  template(
    'Certification',
    'Education',
    'yellow',
    'GraduationCap',
    'Qualification',
    'Issued by',
    date('Issue date'),
    secret('Certificate ID'),
  ),
  template(
    'Doctor',
    'Health',
    'mint',
    'HeartPulse',
    'Doctor name',
    'Specialty',
    'Clinic',
    phone(),
    address(),
  ),
  template(
    'Medical details',
    'Health',
    'pink',
    'HeartPulse',
    secret('Blood group'),
    secret('Allergies'),
    secret('Medication'),
    phone('Doctor'),
  ),
  template(
    'Health insurance',
    'Health',
    'mint',
    'HeartPulse',
    'Insurer',
    secret('Policy number'),
    secret('Member ID'),
    phone('Helpline'),
  ),
  template(
    'Visa',
    'Travel',
    'blue',
    'Plane',
    'Destination',
    'Visa type',
    secret('Visa number'),
    date('Issue date'),
  ),
  template(
    'Frequent flyer',
    'Travel',
    'lavender',
    'Plane',
    'Airline',
    secret('Membership number'),
    'Tier',
  ),
  template(
    'Travel insurance',
    'Travel',
    'sky',
    'Plane',
    'Insurer',
    secret('Policy number'),
    phone('Helpline'),
    'Destination',
  ),
  template(
    'Registration',
    'Vehicle',
    'mint',
    'Car',
    secret('Registration number'),
    secret('Chassis number'),
    date('Registration date'),
  ),
  template(
    'Vehicle insurance',
    'Vehicle',
    'yellow',
    'Car',
    'Insurer',
    secret('Policy number'),
    secret('Registration number'),
    phone('Helpline'),
  ),
  template(
    'Service record',
    'Vehicle',
    'blue',
    'Car',
    'Workshop',
    date('Service date'),
    'Odometer',
    'Work done',
    phone(),
  ),
  template(
    'Electricity',
    'Home',
    'yellow',
    'House',
    'Electricity provider',
    secret('Consumer number'),
    address(),
  ),
  template(
    'Broadband',
    'Home',
    'sky',
    'House',
    'Broadband provider',
    secret('Customer ID'),
    phone('Helpline'),
  ),
  template(
    'Rental agreement',
    'Home',
    'pink',
    'House',
    address(),
    'Landlord',
    phone(),
    date('Start date'),
    secret('Monthly rent'),
  ),
  template(
    'Vaccination',
    'Pets',
    'lavender',
    'PawPrint',
    'Pet name',
    'Vaccine',
    date('Given on'),
    'Clinic',
  ),
  template('Vet details', 'Pets', 'mint', 'PawPrint', 'Vet name', 'Clinic', phone(), address()),
]
export const templateCategories = [...new Set(library.map((item) => item.category))]

export function createCard(item: CardTemplate, owner: string): Wallet {
  return {
    ...item,
    templateName: item.title,
    owner,
    id: makeId(),
    updatedAt: new Date().toISOString(),
    fields: item.fields.map((spec) => ({ ...spec, id: makeId(), value: '' })),
  }
}

// Only upgrade recognizable older templates once. Preserve custom labels, values,
// field IDs, ordering and the links already used by saved sets.
export function upgradeTemplate(card: Wallet): Wallet {
  const children = card.subcards?.map(upgradeTemplate)
  const current = children ? { ...card, subcards: children } : card
  if (card.templateName) return current
  const labels = new Set(card.fields.map((f) => f.label.toLowerCase()))
  const employment =
    labels.has('joining date') &&
    labels.has('company') &&
    (card.category === 'Career' || card.category === 'Work' || !card.category)
  const source = employment
    ? employmentTemplate
    : library.find(
        (t) =>
          (t.title === 'School' || t.title === 'College') &&
          labels.has(t.title.toLowerCase()) &&
          card.category === 'Education',
      )
  if (!source) return current
  if (labels.has('exit date') || labels.has('last working day')) labels.add('end date')
  if (labels.has('member id')) labels.add('epf member id')
  const additions = source.fields
    .filter(
      (f) =>
        !labels.has(f.label.toLowerCase()) &&
        (employment || educationFields.some((field) => field.label === f.label)),
    )
    .map((spec) => ({ ...spec, id: makeId(), value: '' }))
  const fields = card.fields.map((f) =>
    !f.type &&
    /^(joining date|exit date|last working day)$/i.test(f.label) &&
    (!f.value || /^\d{4}-\d{2}-\d{2}$/.test(f.value))
      ? { ...f, type: 'date' as const }
      : f,
  )
  const templateName = employment && labels.has('notice period') ? 'Career' : source.title
  return { ...current, templateName, fields: [...fields, ...additions] }
}

export function reusableDetails(cards: Wallet[], label: string, currentId?: string) {
  const key = label.trim().toLowerCase()
  if (!key) return []
  return cards
    .flatMap((card) => [card, ...(card.subcards ?? [])])
    .flatMap((card) =>
      card.fields
        .filter(
          (item) =>
            item.id !== currentId &&
            item.value.trim() &&
            item.label.toLowerCase() === key &&
            item.type !== 'password',
        )
        .map((item) => ({ card, field: item })),
    )
}
