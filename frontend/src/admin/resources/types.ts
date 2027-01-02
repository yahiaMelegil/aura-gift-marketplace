/** A record's screen is described, not rebuilt: its sections and fields. ResourceFields draws them. */
export type FieldSpec =
  | {
      type: 'bilingual'
      name: string
      label: string
      multiline?: boolean
      optional?: boolean
      hint?: string
    }
  | { type: 'checkbox'; name: string; label: string; hint?: string; locked?: boolean }
  | { type: 'money'; name: string; label: string }
  | { type: 'number'; name: string; label: string; min: number; max: number; hint?: string }
  | { type: 'color'; name: string; label: string }
  | {
      type: 'text'
      name: string
      label: string
      inputType?: 'text' | 'email' | 'tel'
      /** Phone numbers, addresses and handles read left to right. */
      ltr?: boolean
      hint?: string
      /** Written when the record is created, read only afterwards. */
      setOnce?: boolean
    }

export interface SectionSpec {
  title: string
  hint?: string
  fields: FieldSpec[]
}
