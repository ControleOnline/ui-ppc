import React from 'react'
import { ActivityIndicator, Modal, Pressable, Text, View } from 'react-native'

import {
  LABEL_DESTINATION_BROWSER,
  LABEL_LAYOUT_A4,
  LABEL_LAYOUT_THERMAL,
  LABEL_SELECTION_ALL,
  LABEL_SELECTION_UNPRINTED,
} from './marketplaceShipmentsApi'
import { useMarketplaceStyles } from './marketplaceShipments.styles'
import { resolveWaitingCaption } from './scanAlert'
import { conferenceText } from './conferenceTexts'
import HeaderIconButton from '../../../../components/HeaderIconButton'
import { scannerText } from '../../../../components/scanner/scannerTexts'

import { labelPanelText as t } from './labelPanelTexts'

const SELECTION_OPTIONS = [
  { key: LABEL_SELECTION_UNPRINTED, labelKey: 'unprintedLabels' },
  { key: LABEL_SELECTION_ALL, labelKey: 'allLabels' },
]

const LAYOUT_OPTIONS = [
  { key: LABEL_LAYOUT_A4, labelKey: 'a4FourPerSheet' },
  { key: LABEL_LAYOUT_THERMAL, labelKey: 'thermalRoll' },
]

/** Small printer button (app-community#2057): opens the print options in a modal; badge = not printed yet. */
export const MarketplaceLabelPrintButton = ({ shipments }) => {
  if (!shipments.canPrint) return null

  return (
    <HeaderIconButton
      active={shipments.printPanelOpen}
      badge={shipments.summary.unprinted}
      icon="printer-outline"
      label={`${scannerText('title', 'printLabels')} (${shipments.summary.unprinted})`}
      onPress={shipments.printPanelOpen ? shipments.closePrintPanel : shipments.openPrintPanel}
    />
  )
}

const OptionGroup = ({ caption, options, selectedKey, onSelect, styles, rawLabels = false }) => (
  <View style={styles.optionGroup}>
    <Text style={styles.caption}>{caption}</Text>
    <View style={styles.optionRow}>
      {options.map(option => {
        const active = option.key === selectedKey
        return (
          <Pressable
            key={option.key}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => onSelect(option.key)}
            style={[styles.option, active && styles.optionActive]}
          >
            <Text numberOfLines={1} ellipsizeMode="tail" style={[styles.optionText, active && styles.optionTextActive]}>
              {rawLabels ? option.label : t('label', option.labelKey)}
            </Text>
          </Pressable>
        )
      })}
    </View>
  </View>
)

const resolveStatusMessage = printState => {
  if (printState.error) return t('message', 'unableGenerateLabels')
  if (!printState.printed) return ''

  const failed = printState.failed
    ? ` ${printState.failed} ${t('message', 'labelsFailed')}`
    : ''
  return `${printState.printed} ${t('message', 'labelsSentToPrinter')}${failed}`
}

// Discreet mark of the label cache (api-platform-integration#294): how many labels are already local.
export const resolveCachedCaption = shipmentRows => {
  const rows = Array.isArray(shipmentRows) ? shipmentRows : []
  if (!rows.some(row => typeof row?.label_cached === 'boolean')) return ''
  const cached = rows.filter(row => row?.label_cached === true).length
  return `✓ ${cached}/${rows.length} ${conferenceText('label', 'labelsCached')}`
}

const MarketplaceLabelPrintPanel = ({ shipments, styles, ppcColors }) => {
  if (!shipments.canPrint || !shipments.printPanelOpen) return null

  const { summary, printOptions, setPrintOptions, printState, destinations = [] } = shipments
  // The operator only picks a printer when the device allows it (display-allow-printer-change, default
  // off, ui-ppc#114): otherwise the labels go straight to the device printer, no question asked. DANFE is
  // a Manager setting and is not shown here.
  const canChoose = Boolean(shipments.printerChangeAllowed)
  const toThermal = printOptions.destination !== LABEL_DESTINATION_BROWSER
  const count = printOptions.selection === LABEL_SELECTION_ALL ? summary.total : summary.unprinted
  const disabled = count === 0 || printState.loading || Boolean(shipments.noPrinter)
  const statusMessage = resolveStatusMessage(printState)
  const waitingCaption = resolveWaitingCaption(summary.waiting)
  const cachedCaption = resolveCachedCaption(summary.shipments)

  return (
    <Modal animationType="fade" onRequestClose={shipments.closePrintPanel} transparent visible>
      <View style={styles.modalBackdrop}>
        <Pressable
          accessibilityLabel={t('button', 'cancel')}
          onPress={shipments.closePrintPanel}
          style={styles.modalDismissArea}
        />
        <View accessibilityLabel={t('title', 'shippingLabelsToday')} accessibilityViewIsModal style={[styles.printPanel, styles.printModalCard]}>
          <View style={styles.printSummary}>
            <Text style={styles.title}>{t('title', 'shippingLabelsToday')}</Text>
            <Text style={styles.caption}>
              {`${summary.total} ${t('label', 'pendingShipments')} · ${summary.unprinted} ${t('label', 'withoutPrintedLabel')}`}
            </Text>
            {waitingCaption ? <Text style={styles.caption}>{waitingCaption}</Text> : null}
            {cachedCaption ? <Text style={styles.caption}>{cachedCaption}</Text> : null}
            {canChoose ? <Text style={styles.caption}>{t('message', 'labelsLayoutHint')}</Text> : null}
          </View>

          <OptionGroup
            caption={t('label', 'whatToPrint')}
            options={SELECTION_OPTIONS}
            selectedKey={printOptions.selection}
            onSelect={selection => setPrintOptions(current => ({ ...current, selection }))}
            styles={styles}
          />
          {canChoose && destinations.length > 0 ? (
            <OptionGroup
              caption={t('label', 'printOn')}
              options={[
                { key: LABEL_DESTINATION_BROWSER, label: t('label', 'browserPrint') },
                ...destinations,
              ]}
              selectedKey={printOptions.destination}
              onSelect={destination => setPrintOptions(current => ({ ...current, destination }))}
              styles={styles}
              rawLabels
            />
          ) : null}
          {!canChoose && shipments.devicePrinterLabel ? (
            <Text style={styles.caption}>{`${t('label', 'printerOfDevice')}: ${shipments.devicePrinterLabel}`}</Text>
          ) : null}
          {shipments.noPrinter ? (
            <View accessibilityRole="alert" style={[styles.statusBox, styles.statusBoxError]}>
              <Text style={[styles.statusText, styles.statusTextError]}>{t('message', 'noPrinterConfigured')}</Text>
            </View>
          ) : null}
          {toThermal ? (
            canChoose ? <Text style={styles.caption}>{t('message', 'thermal80Hint')}</Text> : null
          ) : !canChoose ? null : (
            <OptionGroup
              caption={t('label', 'labelFormat')}
              options={LAYOUT_OPTIONS}
              selectedKey={printOptions.layout}
              onSelect={layout => setPrintOptions(current => ({ ...current, layout }))}
              styles={styles}
            />
          )}

          <View style={styles.actionsRow}>
            <Pressable
              accessibilityRole="button"
              onPress={shipments.closePrintPanel}
              style={styles.secondaryButton}
            >
              <Text style={styles.secondaryButtonText}>{t('button', 'cancel')}</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={disabled}
              onPress={shipments.printLabels}
              style={[styles.primaryButton, disabled && styles.primaryButtonDisabled]}
            >
              {printState.loading ? (
                <ActivityIndicator size="small" color={ppcColors.onAccent} />
              ) : (
                <Text numberOfLines={1} style={styles.primaryButtonText}>
                  {count ? `${t('button', 'print')} ${count}` : t('button', 'nothingToPrint')}
                </Text>
              )}
            </Pressable>
          </View>

          {statusMessage ? (
            <View
              accessibilityRole="alert"
              style={[styles.statusBox, printState.error && styles.statusBoxError]}
            >
              <Text style={[styles.statusText, printState.error && styles.statusTextError]}>
                {statusMessage}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
    </Modal>
  )
}

export default MarketplaceLabelPrintPanel
