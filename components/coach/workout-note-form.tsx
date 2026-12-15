'use client'
import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { saveWorkoutNote } from '@/app/coach/feedback-actions'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'

export function WorkoutNoteForm({
  anchor,
  onSent,
}: {
  anchor: string
  onSent: () => void
}) {
  const [body, setBody] = useState('')
  const [busy, setBusy] = useState(false)
  const request = useRef('')
  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={async (e) => {
        e.preventDefault()
        if (busy || !body.trim()) return
        setBusy(true)
        request.current ||= crypto.randomUUID()
        try {
          if (!(await saveWorkoutNote(anchor, request.current, body)))
            throw new Error()
          toast.success('הסיכום נשלח למתאמן.')
          request.current = ''
          setBody('')
          onSent()
        } catch {
          toast.error('שליחת הסיכום נכשלה. נסו שוב.')
        } finally {
          setBusy(false)
        }
      }}
    >
      <Textarea
        aria-label="סיכום כללי לאימון"
        placeholder="כתבו הערה לכל האימון…"
        value={body}
        maxLength={2000}
        disabled={busy}
        onChange={(e) => {
          request.current = ''
          setBody(e.target.value)
        }}
      />
      <Button disabled={busy || !body.trim()} type="submit">
        {busy ? 'שולח…' : 'שליחת סיכום'}
      </Button>
    </form>
  )
}
