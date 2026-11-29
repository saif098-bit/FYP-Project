import { useState } from 'react'
import { useToast } from '../context/ToastContext'
import { useErrorMessage } from '../hooks/useErrorMessage'
import { downloadPdf, downloadVideo } from '../utils/download'
import { Button } from './Button'
import { Icon } from './Icon'

interface Props {
  kind: 'video' | 'pdf'
  url: string
  label: string
  variant?: 'primary' | 'secondary'
  small?: boolean
}

export function DownloadButton({ kind, url, label, variant = 'secondary', small = false }: Props) {
  const toast = useToast()
  const errorMessage = useErrorMessage()
  const [busy, setBusy] = useState(false)

  const onClick = async () => {
    setBusy(true)
    try {
      await (kind === 'pdf' ? downloadPdf(url) : downloadVideo(url))
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Button variant={variant} className={small ? 'btn-sm' : ''} loading={busy} onClick={() => void onClick()}>
      <Icon name="download" size={small ? 15 : 17} /> {label}
    </Button>
  )
}
