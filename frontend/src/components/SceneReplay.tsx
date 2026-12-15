import { MediaImage } from './MediaImage'

interface Props {
  src: string
  sceneNumber: number
  cue: string
}

export function SceneReplay({ src, sceneNumber, cue }: Props) {
  return (
    <details className="exp-card cast-list">
      <summary>Look closer at a story scene</summary>
      <p><strong>What do you notice?</strong> Look at the picture and describe one detail.</p>
      <MediaImage src={src} alt={`Illustration from scene ${sceneNumber}`} className="exp-image" />
      <details className="exp-question cast-list">
        <summary>Reveal a clue</summary>
        <p>{cue}</p>
      </details>
    </details>
  )
}
