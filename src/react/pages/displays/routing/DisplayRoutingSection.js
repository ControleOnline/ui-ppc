import React, {useMemo, useState} from 'react'
import {Pressable, Text, View, useWindowDimensions} from 'react-native'
import {
  isDefaultRouting,
  restoreDefaultRouting,
  routingSummary,
  toggleRoutingCell,
  toggleRoutingEntry,
} from '../displayRouting'
import RoutingSwitchList from './RoutingSwitchList'
import RoutingFineTune from './RoutingFineTune'
import createRoutingStyles from './DisplayRoutingSection.styles'
import {routingText} from './routingTexts'

const WIDE_BREAKPOINT = 720

// "Roteamento de pedidos" card of Editar display (ui-ppc#55, accepted
// prototype): channels and warehouses with Sim/Não, live summary, help on
// "?", restore default with inline confirmation and the collapsed fine-tune.
export default function DisplayRoutingSection({routing, ppcColors, onCreateWarehouse}) {
  const {width} = useWindowDimensions()
  const styles = useMemo(() => createRoutingStyles(ppcColors, width >= WIDE_BREAKPOINT), [ppcColors, width])
  const [helpOpen, setHelpOpen] = useState(false)
  const [confirmRestore, setConfirmRestore] = useState(false)
  const [fineTuneOpen, setFineTuneOpen] = useState(false)
  const {status, matrix, setMatrix, retry} = routing

  if (status === 'idle') return null

  const header = (isDefault = false) => (
    <View style={styles.headerRow}>
      <Text style={styles.title}>{routingText('title')}</Text>
      {isDefault && (
        <View style={styles.tag}>
          <Text style={styles.tagText}>{routingText('defaultTag')}</Text>
        </View>
      )}
      <Pressable
        style={styles.helpButton}
        onPress={() => setHelpOpen(open => !open)}
        accessibilityRole="button"
        accessibilityLabel={routingText('helpLabel')}
        accessibilityState={{expanded: helpOpen}}
      >
        <Text style={styles.helpButtonText}>?</Text>
      </Pressable>
    </View>
  )

  const help = helpOpen && (
    <View style={styles.helpBox}>
      <Text style={styles.helpText}>{routingText('helpMatch')}</Text>
      <Text style={styles.helpText}>{routingText('helpFull')}</Text>
    </View>
  )

  if (status === 'loading') {
    return (
      <View style={styles.card} accessibilityLabel={routingText('loading')}>
        {header()}
        {[0, 1, 2].map(index => (
          <View key={index} style={styles.skeleton} />
        ))}
      </View>
    )
  }

  if (status === 'error' || !matrix) {
    return (
      <View style={styles.card}>
        {header()}
        <Text style={styles.stateText}>{routingText('loadError')}</Text>
        <Pressable style={styles.linkButton} onPress={retry} accessibilityRole="button">
          <Text style={styles.linkText}>{routingText('retry')}</Text>
        </Pressable>
      </View>
    )
  }

  const summary = routingSummary(matrix)
  const isDefault = isDefaultRouting(matrix)
  const channelEntries = matrix.channels.map(channel => ({id: channel.key, label: channel.label, enabled: channel.enabled}))
  const warehouseEntries = matrix.inventories.map(inventory => ({
    id: inventory.id,
    label: inventory.name,
    hint: inventory.fulfillment ? routingText('fullHint') : '',
    enabled: inventory.enabled,
  }))

  return (
    <View style={styles.card}>
      {header(isDefault)}
      {help}
      <Text style={styles.summary}>{routingText('summary', summary)}</Text>
      {summary.empty && (
        <Text style={styles.warning}>{routingText('emptyWarning')}</Text>
      )}

      <View style={styles.columns}>
        <RoutingSwitchList
          title={routingText('channels')}
          entries={channelEntries}
          onToggle={key => setMatrix(current => toggleRoutingEntry(current, 'channels', key))}
          styles={styles}
        />
        {warehouseEntries.length > 0 ? (
          <RoutingSwitchList
            title={routingText('warehouses')}
            entries={warehouseEntries}
            onToggle={id => setMatrix(current => toggleRoutingEntry(current, 'inventories', id))}
            styles={styles}
          />
        ) : (
          <View style={styles.list}>
            <Text style={styles.listTitle}>{routingText('warehouses')}</Text>
            <Text style={styles.stateText}>{routingText('noWarehouses')}</Text>
            {!!onCreateWarehouse && (
              <Pressable style={styles.linkButton} onPress={onCreateWarehouse} accessibilityRole="button">
                <Text style={styles.linkText}>{routingText('createWarehouse')}</Text>
              </Pressable>
            )}
          </View>
        )}
      </View>

      {!isDefault && (
        <View style={styles.actionsRow}>
          {confirmRestore ? (
            <>
              <Text style={styles.confirmText}>{routingText('restoreQuestion')}</Text>
              <Pressable
                style={styles.linkButton}
                accessibilityRole="button"
                onPress={() => {
                  setMatrix(current => restoreDefaultRouting(current))
                  setConfirmRestore(false)
                }}
              >
                <Text style={styles.linkText}>{routingText('restoreConfirm')}</Text>
              </Pressable>
              <Pressable style={styles.linkButton} accessibilityRole="button" onPress={() => setConfirmRestore(false)}>
                <Text style={styles.linkText}>{routingText('cancel')}</Text>
              </Pressable>
            </>
          ) : (
            <Pressable style={styles.linkButton} accessibilityRole="button" onPress={() => setConfirmRestore(true)}>
              <Text style={styles.linkText}>{routingText('restoreDefault')}</Text>
            </Pressable>
          )}
        </View>
      )}

      {/* Exceptions are per display: a new display gets them after its first save. */}
      {!!matrix.displayId && warehouseEntries.length > 0 && (
        <RoutingFineTune
          matrix={matrix}
          open={fineTuneOpen}
          onToggleOpen={() => setFineTuneOpen(open => !open)}
          onToggleCell={(inventoryId, key) => setMatrix(current => toggleRoutingCell(current, inventoryId, key))}
          styles={styles}
        />
      )}
    </View>
  )
}
