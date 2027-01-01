import { Link } from 'react-router-dom'
import { Logo } from '../components/Logo'
import { usePageMeta } from '../hooks/usePageMeta'

export default function ProductNotice({privacy}:{privacy:boolean}) {
  const title=privacy?'Privacy Policy':'Terms of Service'
  usePageMeta(title,'Information about the Lernova AI project.')
  return <main className="notice-page"><Logo/><h1>{title}</h1>
    {privacy ? <><h2>Account and learning data</h2><p>Lernova AI stores your name, email, password hash, story briefs and generated materials. Learning activities associate answers and outcomes with the learner nickname you enter. Choose a nickname suitable for a shared classroom account.</p>
    <h2>How the service uses data</h2><p>A session cookie keeps you signed in. Verification and recovery use your email provider. The generation workflow sends prompts and necessary media to its configured AI providers. Avoid putting private information into a story brief.</p>
    <h2>Gmail send-only access</h2>
    <p>Lernova uses the Gmail API to send verification codes, password reset codes, administrator sign-in codes and account security notices from a sender account authorized by the project operator. To deliver each email, Gmail receives the recipient address and the message content, which may include the recipient’s name and a one-time code.</p>
    <p>The Gmail permission allows sending email only. Lernova does not access the sender’s inbox, read messages or download attachments. Signing in to Lernova does not grant us access to your Google account. The sender’s OAuth credentials are stored on the server and used only to deliver these account messages.</p>
    <h2>Your library</h2><p>The library uses your signed-in account to control access to stories and media. You can remove a story from My Stories.</p></> :
    <><h2>Using this educational project</h2><p>Teachers and parents can create materials for learning and guide children through the activities. Use content you have permission to submit and check generated material for accuracy and age suitability before sharing it with children.</p>
    <h2>Generation and assessment</h2><p>Generation depends on external providers and may be delayed or fail. Activity results describe responses within a story. Educators decide how to use those observations in their teaching.</p></>}
    <Link className="btn btn-secondary" to="/">Back to home</Link></main>
}
