import React from 'react'
import {Pressable, ScrollView, Text, View} from 'react-native'
import {cellEnabled, isCellException} from '../displayRouting'
import {routingText} from './routingTexts'

// Rare action, collapsed by default (ui-ppc#55 prototype): warehouse x channel
// grid for per-cell exceptions. The exact cell wins over the two gates; an
// underlined cell is an exception. The grid scrolls inside its own frame so
// the page never scrolls horizontally on phones.
export default function RoutingFineTune({matrix, open, onToggleOpen, onToggleCell, styles}) {
  return (
    <View style={styles.fineTune}>
      <Pressable
        style={styles.linkButton}
        onPress={onToggleOpen}
        accessibilityRole="button"
        accessibilityState={{expanded: open}}
      >
        <Text style={styles.linkText}>{open ? '▾' : '▸'} {routingText('fineTuneTitle')}</Text>
      </Pressable>
      {open && (
        <View>
          <Text style={styles.helpText}>{routingText('fineTuneHelp')}</Text>
          <ScrollView horizontal style={styles.gridFrame}>
            <View>
              <View style={styles.gridRow}>
                <Text style={[styles.gridCell, styles.gridHead, styles.gridFirst]}>{routingText('warehouse')}</Text>
                {matrix.channels.map(channel => (
                  <Text key={channel.key} style={[styles.gridCell, styles.gridHead]}>
                    {channel.label}
                  </Text>
                ))}
              </View>
              {matrix.inventories.map(inventory => (
                <View key={String(inventory.id)} style={styles.gridRow}>
                  <Text style={[styles.gridCell, styles.gridFirst]}>{inventory.name}</Text>
                  {matrix.channels.map(channel => {
                    const on = cellEnabled(matrix, inventory.id, channel.key)
                    const exception = isCellException(matrix, inventory.id, channel.key)
                    const state = routingText(on ? 'yes' : 'no')
                    return (
                      <Pressable
                        key={channel.key}
                        style={[styles.gridCell, styles.gridButton, on && styles.gridButtonOn]}
                        onPress={() => onToggleCell(inventory.id, channel.key)}
                        accessibilityRole="switch"
                        accessibilityState={{checked: on}}
                        accessibilityLabel={`${inventory.name} × ${channel.label}: ${state}${exception ? ` (${routingText('exception')})` : ''}`}
                      >
                        <Text style={[styles.gridText, on && styles.gridTextOn, exception && styles.gridException]}>
                          {state}
                        </Text>
                      </Pressable>
                    )
                  })}
                </View>
              ))}
            </View>
          </ScrollView>
        </View>
      )}
    </View>
  )
}
