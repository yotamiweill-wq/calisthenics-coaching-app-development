'use client'

import { useMemo, useState } from 'react'
import useSWR from 'swr'
import { CheckIcon, ClipboardListIcon, Loader2Icon } from 'lucide-react'
import {
  effortLabel,
  progressionLabel,
  type Submission,
} from '@/lib/calisthenics'
import { videoLabel, generalNotes } from '@/lib/feedback-targets'
import { FeedbackThread } from '@/components/coach/feedback-thread'
import { dateInIsrael } from '@/lib/progress'
import { signedUrl } from '@/lib/signed-url'
import { cn } from '@/lib/utils'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'

const dayFormat = new Intl.DateTimeFormat('he-IL', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  timeZone: 'Asia/Jerusalem',
})

function ExerciseVideo({ submission }: { submission: Submission }) {
  const { data: url, error } = useSWR(
    ['submissions', submission.video_path],
    signedUrl,
    { revalidateOnFocus: false },
  )
  return (
    <div className="flex aspect-video items-center justify-center overflow-hidden rounded-xl bg-muted text-muted-foreground">
      {url ? (
        <video
          controls
          playsInline
          preload="metadata"
          src={url}
          className="size-full object-contain"
        />
      ) : error ? (
        'לא ניתן לטעון את הסרטון.'
      ) : (
        <Loader2Icon aria-label="טוען סרטון" className="animate-spin" />
      )}
    </div>
  )
}

function WorkoutSession({
  session,
  focusedId,
}: {
  session: Submission[]
  focusedId: string
}) {
  const [selected, setSelected] = useState(focusedId)
  const labels = Object.fromEntries(
    session.map((s, i) => [s.id, videoLabel(session, i)]),
  )
  const notes = generalNotes(session)
  const reviewed = session.every((s) => s.status === 'reviewed')
  function jump(id: string) {
    setSelected(id)
    const card = document.getElementById(`video-card-${id}`)
    card?.focus({ preventScroll: true })
    card?.scrollIntoView({
      block: 'start',
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'instant'
        : 'smooth',
    })
  }
  return (
    <>
      <DialogHeader>
        <div className="flex flex-wrap items-center gap-2 pe-8">
          <DialogTitle className="text-xl font-black">
            אימון {dayFormat.format(new Date(session[0].created_at))}
          </DialogTitle>
          <Badge variant={reviewed ? 'default' : 'secondary'}>
            {reviewed ? 'נבדק' : 'ממתין לבדיקה'}
          </Badge>
        </div>
        <DialogDescription>
          בחרו סרטון כדי לעבור אליו ולקרוא את המשוב שלו.
        </DialogDescription>
      </DialogHeader>
      <nav
        aria-label="מעבר לסרטוני האימון"
        className="flex min-w-0 gap-2 overflow-x-auto py-1"
      >
        {session.map((s, i) => (
          <button
            type="button"
            key={s.id}
            aria-controls={`video-card-${s.id}`}
            aria-current={selected === s.id ? 'true' : undefined}
            onClick={() => jump(s.id)}
            className={cn(
              'flex shrink-0 items-center gap-1 rounded-full border px-3 py-2 text-sm font-semibold',
              s.feedback.length
                ? 'border-primary/40 bg-primary/10 text-primary'
                : 'bg-secondary text-secondary-foreground',
            )}
          >
            {videoLabel(session, i, true)}
            {s.feedback.length > 0 && (
              <>
                <CheckIcon className="size-4" aria-hidden="true" />
                <span className="sr-only">יש משוב</span>
              </>
            )}
          </button>
        ))}
      </nav>
      {session.map((s) => (
        <section
          key={s.id}
          id={`video-card-${s.id}`}
          tabIndex={-1}
          aria-labelledby={`title-${s.id}`}
          className={cn(
            'flex min-w-0 scroll-mt-3 flex-col gap-3 rounded-2xl border bg-card p-4',
            selected === s.id && 'border-primary/60 ring-1 ring-primary/30',
          )}
        >
          <header>
            <h3 id={`title-${s.id}`} className="text-lg font-bold">
              {labels[s.id]}
            </h3>
            <p className="text-sm text-muted-foreground">
              {progressionLabel(s.progression)} · {effortLabel(s)}
            </p>
          </header>
          <ExerciseVideo submission={s} />
          <h4 className="text-sm font-semibold">משוב מהמאמן על סרטון זה</h4>
          {s.feedback.length ? (
            <FeedbackThread items={s.feedback} labels={labels} chronological />
          ) : (
            <p className="text-sm text-muted-foreground">
              אין משוב ספציפי לתרגיל הזה.
            </p>
          )}
          {s.note && (
            <p className="rounded-lg bg-secondary p-3 text-sm">
              <strong>ההערה שלי: </strong>
              {s.note}
            </p>
          )}
        </section>
      ))}
      {notes.length > 0 && (
        <section
          aria-labelledby="session-summary"
          className="flex flex-col gap-3"
        >
          <h3
            id="session-summary"
            className="flex items-center gap-2 font-bold"
          >
            <ClipboardListIcon aria-hidden="true" className="size-4" />
            סיכום האימון מהמאמן
          </h3>
          <FeedbackThread items={notes} labels={labels} chronological />
        </section>
      )}
    </>
  )
}

export function SubmissionDetailDialog({
  submission,
  allSubmissions,
  onClose,
}: {
  submission: Submission | null
  allSubmissions: Submission[]
  onClose: () => void
}) {
  const session = useMemo(
    () =>
      submission
        ? allSubmissions
            .filter(
              (s) =>
                dateInIsrael(s.created_at) ===
                dateInIsrael(submission.created_at),
            )
            .sort(
              (a, b) =>
                a.created_at.localeCompare(b.created_at) ||
                a.id.localeCompare(b.id),
            )
        : [],
    [allSubmissions, submission],
  )
  return (
    <Dialog open={!!submission} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92dvh] gap-4 overflow-y-auto sm:max-w-xl">
        {submission && session.length > 0 && (
          <WorkoutSession
            key={submission.id}
            session={session}
            focusedId={submission.id}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
