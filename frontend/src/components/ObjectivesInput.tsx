import { useId } from 'react'
import { Button } from './Button'
import { Icon } from './Icon'

interface Props {
  values: string[]
  onChange: (values: string[]) => void
  max: number
  maxLength: number
  groupError?: string | null
  itemErrors?: Record<number, string>
  disabled?: boolean
}

export function ObjectivesInput({ values, onChange, max, maxLength, groupError, itemErrors = {}, disabled }: Props) {
  const id = useId()
  const set = (i: number, v: string) => onChange(values.map((x, idx) => (idx === i ? v : x)))
  const remove = (i: number) => onChange(values.filter((_, idx) => idx !== i))

  return (
    <fieldset className={`field objectives ${groupError ? 'field-invalid' : ''}`} aria-describedby={`${id}-hint${groupError ? ` ${id}-err` : ''}`} disabled={disabled}>
      <legend>Learning objectives</legend>
      <p id={`${id}-hint`} className="field-hint">
        What should the child understand or be able to do afterwards? Add up to {max}.
      </p>
      <ul className="objective-list">
        {values.map((val, i) => {
          const err = itemErrors[i]
          return (
            <li key={i}>
              <div className="objective-row">
                <input
                  className="control"
                  type="text"
                  value={val}
                  maxLength={maxLength + 50}
                  placeholder={i === 0 ? 'e.g. Explain why litter harms animals' : 'Another objective'}
                  aria-label={`Learning objective ${i + 1}`}
                  aria-invalid={err || groupError ? true : undefined}
                  aria-describedby={err ? `${id}-item-${i}` : undefined}
                  onChange={(e) => set(i, e.target.value)}
                />
                {values.length > 1 && (
                  <button type="button" className="icon-btn-solid" onClick={() => remove(i)} aria-label={`Remove objective ${i + 1}`}>
                    <Icon name="trash" size={16} />
                  </button>
                )}
              </div>
              {err && <p id={`${id}-item-${i}`} className="field-error" role="alert">{err}</p>}
            </li>
          )
        })}
      </ul>
      {groupError && <p id={`${id}-err`} className="field-error" role="alert">{groupError}</p>}
      <Button type="button" variant="ghost" onClick={() => onChange([...values, ''])} disabled={values.length >= max}>
        <Icon name="plus" size={16} /> Add objective
      </Button>
    </fieldset>
  )
}
