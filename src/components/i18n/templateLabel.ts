import { library, employmentTemplate } from '../mobile/cardTemplates'
import type { Wallet } from '../mobile/mobileData'
import { hindi } from './hindi'

const templates = new Map(
  [...library, employmentTemplate].map((template) => [template.title, template]),
)

// The template name and English labels remain stable inside the encrypted records.
export function templateLabel(card: Pick<Wallet, 'templateName'>, label: string) {
  const source = card.templateName && templates.get(card.templateName)
  if (!source || !source.fields.some((field) => field.label === label)) return label
  return hindi[label] ?? label
}
