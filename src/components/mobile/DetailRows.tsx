import { useLanguage } from '../i18n/language'
import type { ReactNode } from 'react'
import type { WalletField } from './mobileData'
import { detailRows } from './timeline'

interface Props {
  fields: WalletField[]
  showSections?: boolean
  children: (field: WalletField) => ReactNode
}

export function DetailRows({ fields, showSections, children }: Props) {
  const { t } = useLanguage()
  const rows = detailRows(fields)
  return rows.map((row, index) => {
    const [first] = row
    const heading = showSections && first.section && first.section !== rows[index - 1]?.[0].section
    return (
      <div key={first.id}>
        {heading && <h3 className="card-kicker tw:pt-4">{t(first.section ?? '')}</h3>}
        {row.length === 1 ? (
          children(first)
        ) : (
          <div className="detail-dates">
            {row.map((field) => (
              <div key={field.id}>{children(field)}</div>
            ))}
          </div>
        )}
      </div>
    )
  })
}
