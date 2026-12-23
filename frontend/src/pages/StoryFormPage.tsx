import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ApiError, request } from '../api/client'
import { storiesApi } from '../api/stories'
import { TopicExplorer } from '../components/TopicExplorer'
import { Alert } from '../components/Alert'
import { Button } from '../components/Button'
import { Icon } from '../components/Icon'
import { ListSkeleton } from '../components/ListSkeleton'
import { ObjectivesInput } from '../components/ObjectivesInput'
import garden from '../assets/garden.webp'
import leaves from '../assets/leaves.webp'
import watering from '../assets/watering.webp'
import { TextAreaField } from '../components/TextAreaField'
import { TextField } from '../components/TextField'
import { AGE_GROUPS, LIMITS } from '../config/storyOptions'
import { useToast } from '../context/ToastContext'
import { useErrorMessage } from '../hooks/useErrorMessage'
import { usePageMeta } from '../hooks/usePageMeta'
import { toStoryInput, validateStory, type StoryFormValues } from '../utils/storyValidation'

const steps = ['Idea', 'Learners', 'Direction', 'Review']
const starters = [
  { title: 'The Leaf Detectives', topic: 'Compare leaf shapes and veins', image: leaves },
  { title: 'The Thirsty Seedling', topic: 'Discover when a plant needs water', image: watering },
  { title: 'A Garden for Everyone', topic: 'Practice sharing a space with friends', image: garden },
]
type DirectionOptions = { approaches: string[]; settings: string[] }
const directionGroups = [
  ['Story approach', 'approaches'],
  ['Setting', 'settings'],
] as const

const EMPTY: StoryFormValues = { title: '', topic: '', ageGroup: '', objectives: [''], notes: '' }

export default function StoryFormPage() {
  const { storyId } = useParams()
  const editing = Boolean(storyId)
  usePageMeta(editing ? 'Edit story' : 'Create new story', 'Describe the learning story you want to create.', true)

  const navigate = useNavigate()
  const toast = useToast()
  const errorMessage = useErrorMessage()

  const [loadState, setLoadState] = useState<'idle' | 'loading' | 'error' | 'notfound'>(editing ? 'loading' : 'idle')
  const [loadError, setLoadError] = useState('')
  const [values, setValues] = useState<StoryFormValues>(EMPTY)
  const [step, setStep] = useState(0)
  const stepHeading = useRef<HTMLHeadingElement>(null)
  const previousStep = useRef(step)
  useEffect(() => {
    if (previousStep.current === step) return
    previousStep.current = step
    stepHeading.current?.focus({ preventScroll: true })
    stepHeading.current?.scrollIntoView({ block: 'start' })
  }, [step])
  const [savedId, setSavedId] = useState<string | undefined>(storyId)
  const [submitted, setSubmitted] = useState(false)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({})
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    if (!storyId) return
    let cancelled = false
    setLoadState('loading')
    storiesApi
      .get(storyId)
      .then((s) => {
        if (cancelled) return
        setValues({
          title: s.title,
          topic: s.topic,
          ageGroup: s.age_group,
          objectives: s.learning_objectives.length ? s.learning_objectives : [''],
          notes: s.notes ?? '',
        })
        setLoadState('idle')
      })
      .catch((err) => {
        if (cancelled) return
        if (err instanceof ApiError && err.status === 404) setLoadState('notfound')
        else {
          setLoadError(errorMessage(err))
          setLoadState('error')
        }
      })
    return () => {
      cancelled = true
    }
  }, [storyId, errorMessage, reloadKey])

  const directionCache = useRef(new Map<string, DirectionOptions>())
  const [directionState, setDirectionState] = useState<{
    key: string; options: DirectionOptions; starter?: boolean
  } | null>(null)
  const [selections, setSelections] = useState<Partial<Record<string, string>>>({})
  const directionKey = JSON.stringify({
    title: values.title.trim(), topic: values.topic.trim(), age_group: values.ageGroup,
    objectives: values.objectives.map(value => value.trim()).filter(Boolean),
  })
  const currentDirection = directionState?.key === directionKey ? directionState : null

  useEffect(() => {
    if (step !== 2) return
    const cached = directionCache.current.get(directionKey)
    if (cached) { setDirectionState({ key: directionKey, options: cached }); return }
    const controller = new AbortController()
    const brief = JSON.parse(directionKey)
    const deadline = Date.now() + 5000
    let timer: number | undefined
    const showStarters = () => setDirectionState({
      key: directionKey, starter: true, options: {
        approaches: [
          'Let the main character learn through a discovery',
          'Give the main character a choice with visible consequences',
          'Have two characters solve the central problem together',
        ],
        settings: [
          'Use the setting implied by the story brief',
          'Set the story close to the main character’s home',
          'Let the story begin somewhere familiar and move to the place where the lesson unfolds',
        ],
      },
    })
    async function load() {
      for (let attempt = 0; attempt < 3; attempt += 1) {
        try {
          const options = await request<DirectionOptions>('/story-directions', {
            method: 'POST', body: brief, signal: controller.signal,
          })
          if (!controller.signal.aborted) {
            directionCache.current.set(directionKey, options)
            setDirectionState({ key: directionKey, options })
          }
          window.clearTimeout(timer)
          return
        } catch (error) {
          if (controller.signal.aborted) return
          const retryable = error instanceof ApiError && (
            error.status === 0 || error.status >= 500 || error.code === 'provider_busy'
          )
          const delay = Math.max(250 * (attempt + 1), (error instanceof ApiError ? error.retryAfter ?? 0 : 0) * 1000)
          if (!retryable || attempt === 2 || Date.now() + delay >= deadline) break
          await new Promise(resolve => window.setTimeout(resolve, delay))
          if (controller.signal.aborted) return
        }
      }
      window.clearTimeout(timer)
      if (!controller.signal.aborted) showStarters()
    }
    timer = window.setTimeout(() => {
      controller.abort()
      showStarters()
    }, 5000)
    const start = window.setTimeout(() => void load(), 0)
    return () => {
      controller.abort()
      window.clearTimeout(timer)
      window.clearTimeout(start)
    }
  }, [step, directionKey])

  const update = (patch: Partial<StoryFormValues>) => {
    setValues((v) => ({ ...v, ...patch }))
    setServerErrors({})
  }

  const errors = submitted ? validateStory(values) : {}
  function move(next: number) {
    setStep(next)
    setSubmitted(false)
    setFormError(null)
  }
  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (saving) return
    setSubmitted(true)
    setFormError(null)
    const checks = validateStory(values)
    const invalidStep = checks.title || checks.topic ? 0
      : checks.ageGroup || checks.objectives || checks.objectiveItems ? 1
      : checks.notes ? 2 : -1
    if (invalidStep >= 0 && invalidStep <= step) {
      setStep(invalidStep)
      return
    }
    if (step < 3) { move(step + 1); return }
    const generate = ((e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null)?.value === 'generate'
    setSaving(true)
    try {
      const body = toStoryInput(values)
      const story = savedId ? await storiesApi.update(savedId, body) : await storiesApi.create(body)
      setSavedId(story.id)
      if (generate) {
        try { await storiesApi.generate(story.id) }
        catch (err) {
          setFormError('Your draft was saved. ' + errorMessage(err))
          setSaving(false)
          return
        }
      }
      toast.success(generate ? 'Story submitted for generation.' : 'Story draft saved.')
      navigate('/stories')
    } catch (err) {
      if (err instanceof ApiError && err.fields) setServerErrors(err.fields)
      else setFormError(errorMessage(err))
      setSaving(false)
    }
  }

  const back = (
    <p className="back-row top">
      <Link to="/stories" className="link"><Icon name="arrow-left" size={14} /> My Stories</Link>
    </p>
  )

  if (loadState === 'loading') {
    return (
      <div className="page page-narrow">
        {back}
        <ListSkeleton count={1} label="Loading story" />
      </div>
    )
  }

  if (loadState === 'notfound' || loadState === 'error') {
    return (
      <div className="page page-narrow">
        {back}
        <Alert kind="error">{loadState === 'notfound' ? "We couldn't find that story." : loadError}</Alert>
        <div className="retry">
          {loadState === 'error' ? (
            <Button variant="secondary" onClick={() => setReloadKey((k) => k + 1)}>Try again</Button>
          ) : (
            <Link to="/stories" className="btn btn-secondary">Go to My Stories</Link>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="page studio-page">
      {back}
      <header className="page-head"><div><h1>{editing ? 'Edit your story' : 'Story studio'}</h1></div></header>
      <ol className="studio-steps" aria-label="Story creation steps">{steps.map((label,i) =>
        <li key={label}><button type="button" disabled={i > step || saving} aria-current={i === step ? 'step' : undefined} onClick={() => move(i)}>
          <span>{i < step ? '✓' : i + 1}</span>{label}</button></li>
      )}</ol>
      <div className="studio-grid">
      <form onSubmit={onSubmit} noValidate className="studio-panel">
        <h2 ref={stepHeading} tabIndex={-1}>{['What story would you like to tell?', 'Who will learn from this story?', 'How should the story unfold?', 'Review your story brief'][step]}</h2>
        {formError && <Alert kind="error">{formError}</Alert>}
        {Object.values(serverErrors).map((message,i) => <Alert kind="error" key={i}>{message}</Alert>)}
        {step === 0 && <>
          <TopicExplorer choose={({title,premise,goal})=>update({title,topic:premise,objectives:[goal]})}/>
          <TextField label="Story title" value={values.title} onChange={e => update({title:e.target.value})} placeholder="Give your story a name" error={errors.title} />
          <TextAreaField label="What should it teach?" value={values.topic} onChange={e => update({topic:e.target.value})} rows={2} error={errors.topic} />
          <fieldset><legend>Start from an idea</legend><div className="starter-grid">{starters.map(item =>
            <button type="button" key={item.title} onClick={() => update({title:item.title,topic:item.topic})}>
              <img src={item.image} alt="" /><strong>{item.title}</strong>
            </button>)}</div></fieldset>
        </>}
        {step === 1 && <>
          <fieldset><legend>Reader age</legend><div className="studio-options reader-cards">{AGE_GROUPS.map(age =>
            <button type="button" key={age.value} aria-pressed={age.value === values.ageGroup} onClick={() => update({ageGroup:age.value})}><strong>{age.label}</strong><span>{age.value === '5-7' ? 'Early explorers' : 'Growing readers'}</span></button>)}</div>
            {errors.ageGroup && <p className="field-error" role="alert">{errors.ageGroup}</p>}</fieldset>
          <ObjectivesInput values={values.objectives} onChange={objectives => update({objectives})} max={LIMITS.objectivesMax} maxLength={LIMITS.objective.max} groupError={errors.objectives} itemErrors={errors.objectiveItems} />
        </>}
        {step === 2 && <>
          <div aria-live="polite">
            {!currentDirection && <p>Finding directions for your story…</p>}
            {currentDirection?.starter && <p>Here are starter directions you can use or edit.</p>}
          </div>
          {currentDirection?.options && directionGroups.map(([group, key]) =>
            <fieldset key={key}>
              <legend>{group}</legend>
              <div className="studio-options">{currentDirection.options?.[key].map(option => {
                const line = group + ': ' + option + '.'
                const selected = values.notes.split('\n').includes(line)
                return <button type="button" key={option} aria-pressed={selected} onClick={() => {
                  const known = currentDirection.options?.[key].map(label => group + ': ' + label + '.') ?? []
                  const other = values.notes.split('\n').filter(value => value !== selections[key] && !known.includes(value))
                  setSelections(previous => ({ ...previous, [key]: selected ? undefined : line }))
                  update({ notes: [...other, ...(selected ? [] : [line])].filter(Boolean).join('\n') })
                }}>{option}</button>
              })}</div>
            </fieldset>)}
          <TextAreaField label="Creative direction" hint="Choose a suggestion or write your own approach, setting, characters or key objects." value={values.notes} onChange={e => update({notes:e.target.value})} rows={4} error={errors.notes} counter={{value:values.notes.length,max:LIMITS.notesMax}} />
        </>}
        {step === 3 && <dl className="studio-review">{[
          ['Title',values.title], ['Lesson',values.topic], ['Reader age',AGE_GROUPS.find(a=>a.value===values.ageGroup)?.label],
          ['Learning objectives',values.objectives.filter(Boolean).join(' • ')],['Creative direction',values.notes || 'Let the story planner choose.'],
          ['Outputs','Narrated video, illustrated comic, PDF and learning activities']
        ].map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>}
        <div className="studio-actions">
          {step > 0 && <Button type="button" variant="ghost" disabled={saving} onClick={()=>move(step-1)}>Back</Button>}
          {step === 3 && <Button type="submit" variant="secondary" value="draft" disabled={saving}>Save draft</Button>}
          <Button type="submit" value={step === 3 ? 'generate' : 'next'} loading={saving}>{step === 3 ? 'Generate story' : 'Continue'}</Button>
        </div>
      </form>
      <aside className="studio-side"><img src={starters.find(s=>s.title===values.title)?.image || garden} alt="Example story illustration" />
        <div><small>Story brief · Step {step + 1} of {steps.length}</small><h2>{values.title || 'Your new story'}</h2><p>{values.topic || 'Add a title and lesson to begin.'}</p>
        {values.ageGroup && <strong>Ages {values.ageGroup}</strong>}</div>
      </aside></div>
    </div>
  )
}
