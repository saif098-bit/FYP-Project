import { Link } from 'react-router-dom'
import { API_BASE_URL } from '../config/env'
import type { Experience } from '../types/library'
import { curiosityPrompt, neighbourStep, resolveMediaUrl, selectSceneReplay, type Step } from '../utils/experience'
import { Alert } from './Alert'
import { Button } from './Button'
import { ComicViewer } from './ComicViewer'
import { DownloadButton } from './DownloadButton'
import { EmptyState } from './EmptyState'
import { Icon } from './Icon'
import { MediaImage } from './MediaImage'
import { StepNav } from './StepNav'
import { VideoPlayer } from './VideoPlayer'
import { StoryQuiz } from './StoryQuiz'
import { LearningCheckpoint } from './LearningCheckpoint'
import { SceneReplay } from './SceneReplay'

interface Props {
  data: Experience
  step: Step
  onStep: (s: Step) => void
}

/** The three guided steps of a completed story. Everything shown comes from saved, authorized assets. */
export function ExperienceView({ data, step: requestedStep, onStep }: Props) {
  const { story, assets, content } = data
  const activities = content?.quiz?.activities ?? []
  const withQuiz = activities.length > 0
  const replay = selectSceneReplay(assets.scene_images, activities)
  const step = requestedStep === 'quiz' && !withQuiz ? 'remember' : requestedStep
  const resolve = (p: string) => resolveMediaUrl(p, API_BASE_URL)

  return (
    <>
      <StepNav current={step} onSelect={onStep} withQuiz={withQuiz} />

      {(step === 'curious' || step === 'quiz') && <LearningCheckpoint
        key={story.id + step} storyId={story.id} activities={activities} phase={step === 'curious' ? 'pre' : 'delayed'} />}
      {step === 'curious' && (
        <section className="exp-card" aria-labelledby="exp-title">
          <h2 id="exp-title">Get Curious</h2>
          {data.curious_image_url && (
            <MediaImage preview={data.cover_preview_url} src={resolve(data.curious_image_url)} alt="A picture from the story" className="exp-image" loading="eager" />
          )}
          {!!content?.characters?.length && <details className="cast-list">
            <summary>Meet the characters</summary>
            <ul>{content.characters.map((person,i)=><li key={i}><strong>{person.name}</strong>
              <p>{person.description || person.role}</p></li>)}</ul>
          </details>}
          <div className="exp-question">
            <span className="eyebrow">Think about this</span>
            <p>{curiosityPrompt(story.title, content).text}</p>
          </div>
          <div className="exp-actions">
            <span className="exp-hint">Take a moment to think. When you are ready, watch the story.</span>
            <Button onClick={() => onStep(neighbourStep(step, 1))}>
              <Icon name="play" size={16} /> Continue to the video
            </Button>
          </div>
        </section>
      )}

      {step === 'watch' && (
        <section className="exp-card" aria-labelledby="exp-title">
          <h2 id="exp-title">Watch the Story</h2>
          {assets.video ? (
            <VideoPlayer
              src={resolve(assets.video.url)}
              preview={data.cover_preview_url}
              poster={data.curious_image_url ? resolve(data.curious_image_url) : undefined}
              title={story.title}
            />
          ) : (
            <Alert kind="error">The video for this story isn't available.</Alert>
          )}
          <div className="exp-actions">
            <Button variant="secondary" onClick={() => onStep(neighbourStep(step, -1))}>
              <Icon name="arrow-left" size={16} /> Back
            </Button>
            <div className="group">
              {assets.video && <DownloadButton kind="video" url={resolve(assets.video.download_url)} label="Download video" />}
              <Button onClick={() => onStep(neighbourStep(step, 1, withQuiz))}>
                {withQuiz ? 'Try the activities' : 'Next: Remember the story'} <Icon name="arrow-right" size={16} />
              </Button>
            </div>
          </div>
        </section>
      )}

      {(step === 'quiz' || step === 'remember') && replay && (
        <SceneReplay
          key={`${story.id}:${step}`}
          src={resolve(replay.image.url)}
          sceneNumber={replay.image.index}
          cue={replay.cue}
        />
      )}

      {step === 'quiz' && withQuiz && (
        <StoryQuiz storyId={story.id} key={story.id} activities={activities} sceneImage={(number) => {
          const image = assets.scene_images.find((asset) => asset.index === number)
          return image ? resolve(image.url) : undefined
        }} onComplete={() => onStep('remember')} />
      )}

      {step === 'remember' && (
        <section className="exp-card" aria-labelledby="exp-title">
          <h2 id="exp-title">Remember the Story</h2>
          {assets.comic_pages.length > 0 ? (
            <>
              <ComicViewer pages={assets.comic_pages} title={story.title} />
              <p className="exp-hint">These are the story pages only. The introduction cards are part of the video.</p>
            </>
          ) : (
            <EmptyState icon="image" title="No comic pages saved" text="The comic pages for this story aren't available." />
          )}
          <div className="exp-actions">
            <Button variant="secondary" onClick={() => onStep(neighbourStep(step, -1, withQuiz))}>
              <Icon name="arrow-left" size={16} /> {withQuiz ? 'Back to the activities' : 'Back to the video'}
            </Button>
            <div className="group">
              {assets.pdf_url && <DownloadButton kind="pdf" url={resolve(assets.pdf_url)} label="Download comic PDF" />}
              <Link to="/history" className="btn btn-primary">Finish</Link>
            </div>
          </div>
        </section>
      )}
    </>
  )
}
