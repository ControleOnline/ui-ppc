// Rows of the labels modal print queue (ui-ppc#170).
// The API is the source of truth once it answers: a confirmed spool kept locally is shown only until a
// queue reload that started after the confirmation succeeds. When the device prints, the backend deletes
// the spool (PrintService::makePrintDone), so keeping it would leave a ghost "pending" row forever.
// Jobs still being sent (no spool yet) always stay, so the tap shows up at once.
export const mergePrintQueueRows = (queue, sent = [], syncedAt = null) => {
  const rows = queue || []
  const known = new Set(rows.map(job => String(job.id)))
  const local = sent.filter(job => {
    if (known.has(String(job.id))) return false
    if (job.sending) return true
    return !(syncedAt !== null && job.confirmedAt !== undefined && syncedAt >= job.confirmedAt)
  })
  return [...rows, ...local]
}

export default mergePrintQueueRows
