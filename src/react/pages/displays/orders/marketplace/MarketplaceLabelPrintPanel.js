import React from 'react'
import { ActivityIndicator, Modal, Pressable, Text, View, useWindowDimensions } from 'react-native'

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

/**
 * Small printer button (app-community#2057): opens the print options in a modal; badge = not printed yet.
 * It stays visible whenever this display prints labels (ui-ppc#72): with nothing to print the tap opens the
 * "Nenhuma etiqueta pendente" notice instead of the button vanishing. Disabled only while the count loads.
 */
export const MarketplaceLabelPrintButton = ({ shipments }) => {
  if (!shipments.printEnabled) return null

  const loading = Boolean(shipments.printButtonLoading)
  return (
    <HeaderIconButton
      active={shipments.printPanelOpen}
      badge={loading ? null : shipments.summary.unprinted}
      disabled={loading}
      icon="printer-outline"
      label={loading ? t('label', 'updating') : `${scannerText('title', 'printLabels')} (${shipments.summary.unprinted})`}
      onPress={shipments.printPanelOpen ? shipments.closePrintPanel : shipments.openPrintPanel}
    />
  )
}

// Below this window width (phones) each option takes the whole row, stacked (Design/UX, ui-ppc#114).
export const OPTION_STACK_MAX_WIDTH = 600
export const shouldStackOptions = windowWidth => Number(windowWidth) > 0 && Number(windowWidth) < OPTION_STACK_MAX_WIDTH

const OptionGroup = ({ caption, options, selectedKey, onSelect, styles, rawLabels = false }) => {
  const stacked = shouldStackOptions(useWindowDimensions().width)
  return (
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
            style={[styles.option, stacked && styles.optionStacked, active && styles.optionActive]}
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
}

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

// Print choices (selection, printer, format); hidden when nothing is left to print.
const PrintOptionFields = ({ shipments, canChoose, toThermal, styles }) => {
  const { printOptions, setPrintOptions, destinations = [] } = shipments
  return (
    <>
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
        <View style={styles.devicePrinterCard}>
          <Text numberOfLines={1} ellipsizeMode="tail" style={styles.caption}>
            {`${t('label', 'printerOfDevice')}: ${shipments.devicePrinterLabel}`}
          </Text>
        </View>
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
    </>
  )
}

const MarketplaceLabelPrintPanel = ({ shipments, styles, ppcColors }) => {
  if (!shipments.canPrint || !shipments.printPanelOpen) return null

  const { summary, printOptions, printState } = shipments
  // The operator only picks a printer when the company allows it in the Manager (label-print-allow-printer-change,
  // default off, ui-ppc#114): otherwise the labels go straight to the device printer, no question asked. DANFE is
  // a Manager setting and is not shown here.
  const canChoose = Boolean(shipments.printerChangeAllowed)
  const toThermal = printOptions.destination !== LABEL_DESTINATION_BROWSER
  const count = printOptions.selection === LABEL_SELECTION_ALL ? summary.total : summary.unprinted
  const disabled = count === 0 || printState.loading || Boolean(shipments.noPrinter)
  const statusMessage = resolveStatusMessage(printState)
  const waitingCaption = resolveWaitingCaption(summary.waiting)
  const cachedCaption = resolveCachedCaption(summary.shipments)
  // Nothing left to print (Design/UX, ui-ppc#116): a notice and only "Fechar" — no print options and
  // never a disabled button that does nothing. A single label is still reprinted from the pack screen.
  const empty = summary.unprinted === 0 && !printState.loading

  return (
    <Modal animationType="fade" onRequestClose={shipments.closePrintPanel} transparent visible>
      <View style={styles.modalBackdrop}>
        <Pressable
          accessibilityLabel={t('button', 'cancel')}
          onPress={shipments.closePrintPanel}
          style={styles.modalDismissArea}
        />
        <View accessibilityLabel={t('title', 'shippingLabelsToday')} accessibilityViewIsModal style={[styles.printPanel, styles.printModalCard]}>
          <View style={[styles.printSummary, styles.printModalSummary]}>
            <Text style={styles.title}>{t('title', 'shippingLabelsToday')}</Text>
            <Text style={styles.caption}>
              {`${summary.total} ${t('label', 'pendingShipments')} · ${summary.unprinted} ${t('label', 'withoutPrintedLabel')}`}
            </Text>
            {waitingCaption ? <Text style={styles.caption}>{waitingCaption}</Text> : null}
            {cachedCaption ? <Text style={styles.caption}>{cachedCaption}</Text> : null}
          </View>

          {empty ? (
            <View accessibilityRole="alert" style={styles.emptyNotice}>
              <Text style={styles.emptyNoticeTitle}>{t('message', 'noPendingLabels')}</Text>
              <Text style={styles.emptyNoticeText}>{t('message', 'allLabelsPrintedToday')}</Text>
              <Text style={styles.emptyNoticeText}>{t('message', 'noPendingLabelsHint')}</Text>
            </View>
          ) : null}
          {empty ? null : (
            <PrintOptionFields shipments={shipments} canChoose={canChoose} toThermal={toThermal} styles={styles} />
          )}

          <View style={styles.actionsRow}>
            <Pressable
              accessibilityRole="button"
              onPress={shipments.closePrintPanel}
              style={styles.secondaryButton}
            >
              {/* Empty notice is acknowledged with "Entendi" (ui-ppc#72); with labels it stays "Fechar". */}
              <Text style={styles.secondaryButtonText}>{t('button', empty ? 'understood' : 'cancel')}</Text>
            </Pressable>
            {empty ? null : (
            <Pressable
              accessibilityRole="button"
              disabled={disabled}
              onPress={shipments.printLabels}
              style={[styles.primaryButton, disabled && styles.primaryButtonDisabled]}
            >
              {printState.loading ? (
                <ActivityIndicator size="small" color={ppcColors.onAccent} />
              ) : (
                <Text numberOfLines={1} style={[styles.primaryButtonText, disabled && styles.primaryButtonTextDisabled]}>
                  {count ? `${t('button', 'print')} ${count}` : t('button', 'nothingToPrint')}
                </Text>
              )}
            </Pressable>
            )}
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
