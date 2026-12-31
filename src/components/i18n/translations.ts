import es from './es.json'
import fr from './fr.json'
import ar from './ar.json'
import ur from './ur.json'

export const translations: Record<'es' | 'fr' | 'ur' | 'ar', Record<string, string>> = {
  es,
  fr,
  ar,
  ur,
}
