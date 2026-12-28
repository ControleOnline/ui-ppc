import React, { useEffect, useState } from 'react'
import { Text, View } from 'react-native'

import { fetchPrintQueue } from './marketplaceShipmentsApi'
import { labelPanelText as t } from './labelPanelTexts'

export const QUEUE_REFRESH_MS = 5000

const formatTime = value => {
  const date = value ? new Date(value) : null
  if (!date || Number.isNaN(date.getTime())) return ''
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

// Jobs still waiting for the device printer (ui-ppc#162): the owner sees what is queued when the modal opens.
const PrintQueueList = ({ printerDevice, styles }) => {
  const [queue, setQueue] = useState(null)

  // Refreshed while the modal is open, so a job just sent shows up and leaves when printed.
  useEffect(() => {
    let alive = true
    const load = () => fetchPrintQueue(printerDevice)
      .then(rows => { if (alive) setQueue(rows) })
      .catch(() => { if (alive) setQueue(current => current ?? []) })
    load()
    const timer = setInterval(load, QUEUE_REFRESH_MS)
    return () => { alive = false; clearInterval(timer) }
  }, [printerDevice])

  if (!printerDevice || queue === null) return null
  return (
    <View accessibilityLabel={t('label', 'printQueue')} style={styles.printSummary}>
      <Text style={styles.title}>{`${t('label', 'printQueue')} (${queue.length})`}</Text>
      {queue.length === 0 ? (
        <Text style={styles.caption}>{t('label', 'printQueueEmpty')}</Text>
      ) : (
        queue.slice(0, 8).map(job => (
          <Text key={job.id} style={styles.caption}>
            {`#${job.id} · ${t('label', 'printQueueWaiting')}${formatTime(job.registerDate) ? ` · ${formatTime(job.registerDate)}` : ''}`}
          </Text>
        ))
      )}
    </View>
  )
}

export default PrintQueueList
