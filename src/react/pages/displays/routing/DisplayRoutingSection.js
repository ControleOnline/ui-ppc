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
      <Text style={styles.title}>Roteamento de pedidos</Text>
      {isDefault && (
        <View style={styles.tag}>
          <Text style={styles.tagText}>Padrão</Text>
        </View>
      )}
      <Pressable
        style={styles.helpButton}
        onPress={() => setHelpOpen(open => !open)}
        accessibilityRole="button"
        accessibilityLabel="Ajuda sobre roteamento de pedidos"
        accessibilityState={{expanded: helpOpen}}
      >
        <Text style={styles.helpButtonText}>?</Text>
      </Pressable>
    </View>
  )

  const help = helpOpen && (
    <View style={styles.helpBox}>
      <Text style={styles.helpText}>
        Um item aparece neste display quando o canal do pedido e o depósito do item estão em Sim.
      </Text>
      <Text style={styles.helpText}>
        Depósitos Full começam em Não porque o próprio marketplace separa e envia esses pedidos.
      </Text>
    </View>
  )

  if (status === 'loading') {
    return (
      <View style={styles.card} accessibilityLabel="Carregando roteamento">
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
        <Text style={styles.stateText}>Não foi possível carregar o roteamento deste display.</Text>
        <Pressable style={styles.linkButton} onPress={retry} accessibilityRole="button">
          <Text style={styles.linkText}>Tentar novamente</Text>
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
    hint: inventory.fulfillment ? 'Full' : '',
    enabled: inventory.enabled,
  }))

  return (
    <View style={styles.card}>
      {header(isDefault)}
      {help}
      <Text style={styles.summary}>
        Este display recebe pedidos de {summary.channelsOn} de {summary.channelsTotal} canais, de{' '}
        {summary.inventoriesOn} de {summary.inventoriesTotal} depósitos.
      </Text>
      {summary.empty && (
        <Text style={styles.warning}>
          Nenhum pedido aparecerá neste display. Ligue ao menos um canal e um depósito para salvar.
        </Text>
      )}

      <View style={styles.columns}>
        <RoutingSwitchList
          title="Canais de venda"
          entries={channelEntries}
          onToggle={key => setMatrix(current => toggleRoutingEntry(current, 'channels', key))}
          styles={styles}
        />
        {warehouseEntries.length > 0 ? (
          <RoutingSwitchList
            title="Depósitos"
            entries={warehouseEntries}
            onToggle={id => setMatrix(current => toggleRoutingEntry(current, 'inventories', id))}
            styles={styles}
          />
        ) : (
          <View style={styles.list}>
            <Text style={styles.listTitle}>Depósitos</Text>
            <Text style={styles.stateText}>Nenhum depósito cadastrado para esta empresa.</Text>
            {!!onCreateWarehouse && (
              <Pressable style={styles.linkButton} onPress={onCreateWarehouse} accessibilityRole="button">
                <Text style={styles.linkText}>Cadastrar depósito</Text>
              </Pressable>
            )}
          </View>
        )}
      </View>

      {!isDefault && (
        <View style={styles.actionsRow}>
          {confirmRestore ? (
            <>
              <Text style={styles.confirmText}>Voltar ao padrão?</Text>
              <Pressable
                style={styles.linkButton}
                accessibilityRole="button"
                onPress={() => {
                  setMatrix(current => restoreDefaultRouting(current))
                  setConfirmRestore(false)
                }}
              >
                <Text style={styles.linkText}>Sim, restaurar</Text>
              </Pressable>
              <Pressable style={styles.linkButton} accessibilityRole="button" onPress={() => setConfirmRestore(false)}>
                <Text style={styles.linkText}>Cancelar</Text>
              </Pressable>
            </>
          ) : (
            <Pressable style={styles.linkButton} accessibilityRole="button" onPress={() => setConfirmRestore(true)}>
              <Text style={styles.linkText}>Restaurar padrão</Text>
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
