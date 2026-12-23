/** A record's screen is described, not rebuilt: its sections and fields. ResourceFields draws them. */
export type FieldSpec =
  | { type: 'bilingual'; name: string; label: string; multiline?: boolean }
  | { type: 'money'; name: string; label: string }
  | {
      type: 'text'
      name: string
      label: string
      inputType?: 'text' | 'email' | 'tel'
      /** Phone numbers, addresses and handles read left to right. */
      ltr?: boolean
    }

export interface SectionSpec {
  title: string
  hint?: string
  fields: FieldSpec[]
}
