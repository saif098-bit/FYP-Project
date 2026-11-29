import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ApiError } from '../api/client'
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
const directions = [
  ['Story approach', ['Solve a mystery', 'Try an experiment', 'Help a friend']],
  ['Setting', ['A school garden', 'A busy classroom', 'A neighbourhood park']],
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
        <h2>{['What story would you like to tell?', 'Who will learn from this story?', 'How should the story unfold?', 'Review your story brief'][step]}</h2>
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
          {directions.map(([group,options]) => <fieldset key={group}><legend>{group}</legend><div className="studio-options">{options.map(option => {
            const line = group + ': ' + option + '.'
            const selected = values.notes.split('\n').includes(line)
            return <button type="button" key={option} aria-pressed={selected} onClick={() => {
              const other = values.notes.split('\n').filter(l => !options.some(o => l === group + ': ' + o + '.'))
              update({notes:[...other, ...(selected ? [] : [line])].filter(Boolean).join('\n')})
            }}>{option}</button>
          })}</div></fieldset>)}
          <TextAreaField label="Creative direction" hint="Edit the selections above or describe your own characters, setting and key objects." value={values.notes} onChange={e => update({notes:e.target.value})} rows={4} error={errors.notes} counter={{value:values.notes.length,max:LIMITS.notesMax}} />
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
        <div><small>Story brief</small><h2>{values.title || 'Your new story'}</h2><p>{values.topic || 'Add a title and lesson to begin.'}</p>
        {values.ageGroup && <strong>Ages {values.ageGroup}</strong>}</div>
      </aside></div>
    </div>
  )
}
