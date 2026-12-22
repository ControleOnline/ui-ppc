import React from 'react'
import { ActivityIndicator, Modal, Pressable, Text, View } from 'react-native'
import { useNavigation } from '@react-navigation/native'

import {
  LABEL_DESTINATION_BROWSER,
  LABEL_LAYOUT_A4,
  LABEL_LAYOUT_THERMAL,
  LABEL_SELECTION_ALL,
  LABEL_SELECTION_UNPRINTED,
} from './marketplaceShipmentsApi'
import { useMarketplaceStyles } from './marketplaceShipments.styles'
import { resolveDanfeCaption, resolveWaitingCaption } from './scanAlert'
import { conferenceText } from './conferenceTexts'
import HeaderIconButton from '../../../../components/HeaderIconButton'
import { scannerText } from '../../../../components/scanner/scannerTexts'

const t = (type, key) => global.t?.t('display', type, key)

// Printer chooser of the print button: the browser dialog (A4/10x15 PDF) or a thermal printer
// (remote tablet, local USB/Bluetooth or IP), which receives the label as an 80 mm ESC/POS image.
const tl = (type, key, fallback) => t(type, key) || fallback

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
            <Text style={[styles.optionText, active && styles.optionTextActive]}>
              {rawLabels ? option.label : t('label', option.labelKey)}
            </Text>
          </Pressable>
        )
      })}
    </View>
  </View>
)

// Read-only here: the option lives in the company's Mercado Livre settings, one tap away.
const DanfeOption = ({ printDanfe, styles, onLeave }) => {
  const navigation = useNavigation()
  const caption = resolveDanfeCaption(printDanfe)
  if (!caption) return null

  return (
    <View style={styles.optionGroup}>
      <Text style={styles.caption}>{t('label', 'danfe')}</Text>
      <Text style={styles.optionText}>{caption}</Text>
      <Pressable
        accessibilityRole="link"
        onPress={() => {
          onLeave?.()
          navigation.navigate('MarketplaceIntegrationPage', { providerKey: 'mercadolivre' })
        }}
      >
        <Text style={styles.linkText}>{t('button', 'changeInMercadoLivreSettings')}</Text>
      </Pressable>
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

const MarketplaceLabelPrintPanel = ({ shipments, styles, ppcColors }) => {
  if (!shipments.canPrint || !shipments.printPanelOpen) return null

  const { summary, printOptions, setPrintOptions, printState, destinations = [] } = shipments
  const toThermal = printOptions.destination !== LABEL_DESTINATION_BROWSER
  const count = printOptions.selection === LABEL_SELECTION_ALL ? summary.total : summary.unprinted
  const disabled = count === 0 || printState.loading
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
            <Text style={styles.caption}>{t('message', 'labelsLayoutHint')}</Text>
          </View>

          <OptionGroup
            caption={t('label', 'whatToPrint')}
            options={SELECTION_OPTIONS}
            selectedKey={printOptions.selection}
            onSelect={selection => setPrintOptions(current => ({ ...current, selection }))}
            styles={styles}
          />
          {destinations.length > 0 ? (
            <OptionGroup
              caption={tl('label', 'printOn', 'Imprimir em')}
              options={[
                { key: LABEL_DESTINATION_BROWSER, label: tl('label', 'browserPrint', 'Navegador (PDF)') },
                ...destinations,
              ]}
              selectedKey={printOptions.destination}
              onSelect={destination => setPrintOptions(current => ({ ...current, destination }))}
              styles={styles}
              rawLabels
            />
          ) : null}
          {toThermal ? (
            <Text style={styles.caption}>
              {tl('message', 'thermal80Hint', 'A etiqueta vai como imagem ESC/POS de 80 mm (576 pontos), sem margem em branco.')}
            </Text>
          ) : (
            <OptionGroup
              caption={t('label', 'labelFormat')}
              options={LAYOUT_OPTIONS}
              selectedKey={printOptions.layout}
              onSelect={layout => setPrintOptions(current => ({ ...current, layout }))}
              styles={styles}
            />
          )}
          <DanfeOption printDanfe={summary.printDanfe} styles={styles} onLeave={shipments.closePrintPanel} />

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
                <Text style={styles.primaryButtonText}>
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
