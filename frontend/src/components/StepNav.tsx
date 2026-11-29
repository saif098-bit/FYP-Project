import { storySteps, type Step } from '../utils/experience'
import { Icon } from './Icon'

export function StepNav({ current, onSelect, withQuiz }: { current: Step; onSelect: (s: Step) => void; withQuiz: boolean }) {
  const steps = storySteps(withQuiz)
  const cur = steps.findIndex((step) => step.id === current)
  return (
    <ol className="stepper" aria-label="Story steps">
      {steps.map((s, k) => {
        const state = k === cur ? 'current' : k < cur ? 'done' : ''
        const inner = (
          <>
            <span className="step-num">{k < cur ? <Icon name="check" size={15} /> : k + 1}</span>
            <span className="step-label">{s.title}</span>
          </>
        )
        return (
          <li key={s.id} className={`step ${state}`} aria-current={k === cur ? 'step' : undefined}>
            {k < cur ? (
              <button type="button" className="step-btn" onClick={() => onSelect(s.id)} aria-label={`Go back to step ${k + 1}: ${s.title}`}>
                {inner}
              </button>
            ) : (
              inner
            )}
          </li>
        )
      })}
    </ol>
  )
}
