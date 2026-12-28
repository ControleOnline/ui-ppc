import React, { useEffect, useState } from 'react'
import { Text, View } from 'react-native'

import { fetchPrintQueue } from './marketplaceShipmentsApi'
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

  // No polling (owner, 28/12): reloads only on events — modal opened, the print answer, a print event of the app.
  useEffect(() => {
    let alive = true
    fetchPrintQueue(printerDevice)
      .then(rows => { if (alive) setQueue(rows) })
      .catch(() => { if (alive) setQueue(current => current ?? []) })
    return () => { alive = false }
  }, [printerDevice, version])

  if (!printerDevice) return null
  // Jobs just sent appear at once, before the API answers (app-community#2349).
  const known = new Set((queue || []).map(job => String(job.id)))
  const rows = [...(queue || []), ...sent.filter(job => !known.has(String(job.id)))]
  return (
    <View accessibilityLabel={t('label', 'printQueue')} style={styles.printSummary}>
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
