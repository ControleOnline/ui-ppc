import React from 'react'
import {Pressable, Text, View} from 'react-native'
import {routingText} from './routingTexts'

// One Sim/Não switch per entry (ui-ppc#55 prototype): text + colour, never
// colour alone, touch target >= 44 px and an accessible "Name: Sim/Não" label.
export default function RoutingSwitchList({title, entries, onToggle, styles}) {
  return (
    <View style={styles.list}>
      <Text style={styles.listTitle}>{title}</Text>
      {entries.map(entry => {
        const state = routingText(entry.enabled ? 'yes' : 'no')
        return (
          <Pressable
            key={entry.id}
            style={styles.switchRow}
            onPress={() => onToggle(entry.id)}
            accessibilityRole="switch"
            accessibilityState={{checked: entry.enabled}}
            accessibilityLabel={`${entry.label}: ${state}`}
          >
            <View style={styles.switchLabelBox}>
              <Text style={styles.switchLabel}>{entry.label}</Text>
              {!!entry.hint && <Text style={styles.switchHint}>{entry.hint}</Text>}
            </View>
            <View style={[styles.switchPill, entry.enabled && styles.switchPillOn]}>
              <View style={[styles.switchKnob, entry.enabled && styles.switchKnobOn]} />
              <Text style={[styles.switchText, entry.enabled && styles.switchTextOn]}>{state}</Text>
            </View>
          </Pressable>
        )
      })}
    </View>
  )
}
