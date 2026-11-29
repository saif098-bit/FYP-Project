import { useId, type TextareaHTMLAttributes } from 'react'

interface Props extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'id'> {
  label: string
  error?: string | null
  hint?: string
  counter?: { value: number; max: number }
}

export function TextAreaField({ label, error, hint, counter, className = '', ...rest }: Props) {
  const id = useId()
  const describedBy = [error ? `${id}-err` : null, hint ? `${id}-hint` : null].filter(Boolean).join(' ') || undefined
  return (
    <div className={`field ${error ? 'field-invalid' : ''} ${className}`}>
      <label htmlFor={id}>{label}</label>
      <textarea id={id} className="control" rows={3} aria-invalid={error ? true : undefined} aria-describedby={describedBy} {...rest} />
      <div className="field-foot">
        {hint && !error ? <p id={`${id}-hint`} className="field-hint">{hint}</p> : <span />}
        {counter && <span className={`counter ${counter.value > counter.max ? 'over' : ''}`}>{counter.value}/{counter.max}</span>}
      </div>
      {error && <p id={`${id}-err`} className="field-error" role="alert">{error}</p>}
    </div>
  )
}
