import {
  exerciseEnglish,
  exerciseLabel,
  type Submission,
  type FeedbackItem,
} from './calisthenics'

export const generalLabel = 'סיכום כללי לאימון'

export function videoLabel(
  session: Submission[],
  index: number,
  short = false,
) {
  const { exercise, id } = session[index]
  const sets = session.filter((s) => s.exercise === exercise)
  const exerciseNumber =
    [...new Set(session.map((s) => s.exercise))].indexOf(exercise) + 1
  return `${exerciseNumber}. ${exerciseLabel(exercise)}${short ? '' : ` ${exerciseEnglish(exercise)}`}${sets.length > 1 ? ` · סט ${sets.findIndex((s) => s.id === id) + 1}` : ''}`
}

export function generalNotes(session: Submission[]): FeedbackItem[] {
  return session
    .flatMap((s) => s.workout_notes ?? [])
    .filter((n) => n.submission_id === null)
    .map((n) => ({ ...n, kind: 'text', media_path: null, batch_id: null }))
}
