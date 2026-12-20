import type { Wallet, WalletField, WalletFieldType } from './mobileData'
import type { cardIcons } from './cardIcons'
import { makeId } from './walletRecords.ts'

type FieldSpec = Pick<WalletField, 'label' | 'type' | 'sensitive' | 'section'>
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
    'Company',
    'Job title',
    date('Joining date'),
    'Work location',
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
  template(
    'Employment',
    'Career',
    'pink',
    'BriefcaseBusiness',
    'Company',
    'Job title',
    date('Joining date'),
    date('Exit date'),
    'Work location',
    secret('Employee ID'),
  ),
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
    owner,
    id: makeId(),
    updatedAt: new Date().toISOString(),
    fields: item.fields.map((spec) => ({ ...spec, id: makeId(), value: '' })),
  }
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
