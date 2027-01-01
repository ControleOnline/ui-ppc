import React, { useEffect, useState } from 'react'
import { Text, View } from 'react-native'

import { fetchPrintQueue } from './marketplaceShipmentsApi'
import { mergePrintQueueRows } from './printQueueRows'
import { labelPanelText as t } from './labelPanelTexts'


const jobState = job => {
  if (job.sending) return t('label', 'printQueueSending')
  if (job.status === 'pending') return t('label', 'printQueuePending')
  if (job.status === 'error') return t('label', 'printQueueError')
  return t('label', 'printQueueWaiting')
}

const formatTime = value => {
  const date = value ? new Date(value) : null
  if (!date || Number.isNaN(date.getTime())) return ''
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

// Jobs still waiting for the device printer (ui-ppc#162): the owner sees what is queued when the modal opens.
const PrintQueueList = ({ printerDevice, sent = [], version = 0, styles }) => {
  const [queue, setQueue] = useState(null)
  // Start time of the last successful reload: confirmed spools older than it come from the API (ui-ppc#170).
  const [syncedAt, setSyncedAt] = useState(null)

  // No polling (owner, 28/12): reloads only on events — modal opened, the print answer, a print event of the app.
  useEffect(() => {
    let alive = true
    const startedAt = Date.now()
    fetchPrintQueue(printerDevice)
      .then(rows => {
        if (!alive) return
        setQueue(rows)
        setSyncedAt(startedAt)
      })
      .catch(() => { if (alive) setQueue(current => current ?? []) })
    return () => { alive = false }
  }, [printerDevice, version])

  if (!printerDevice) return null
  // Rendered in the column-direction modal card: without printModalSummary, flexBasis 260 becomes a
  // height and leaves a blank gap under the title (ui-ppc#170 Design/UX, same as ui-ppc#116).
  // Jobs just sent appear at once, before the API answers (app-community#2349).
  const rows = mergePrintQueueRows(queue, sent, syncedAt)
  return (
    <View accessibilityLabel={t('label', 'printQueue')} style={[styles.printSummary, styles.printModalSummary]}>
      <Text style={styles.title}>{`${t('label', 'printQueue')} (${rows.length})`}</Text>
      {rows.length === 0 ? (
        queue === null ? null :
        <Text style={styles.caption}>{t('label', 'printQueueEmpty')}</Text>
      ) : (
        rows.slice(-8).map(job => (
          <Text key={job.id} style={styles.caption}>
            {`${job.sending ? '' : `#${job.id} · `}${jobState(job)}${formatTime(job.registerDate) ? ` · ${formatTime(job.registerDate)}` : ''}`}
          </Text>
        ))
      )}
    </View>
  )
}

export default PrintQueueList
