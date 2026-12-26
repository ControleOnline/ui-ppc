import React, { useState, useCallback, useMemo } from 'react';
import { View, Text, TextInput, Pressable, ScrollView } from 'react-native';
import { useStore } from '@store';
import { useRoute, useNavigation } from '@react-navigation/native';
import { useDisplayTheme } from '@controleonline/ui-ppc/src/react/theme/displayTheme';
import { useMessage } from '@controleonline/ui-common/src/react/components/MessageService';
import {
  DISPLAY_TYPE_CONFERENCE,
  DISPLAY_TYPE_OPTIONS,
  DISPLAY_TYPE_PICKING,
  DISPLAY_TYPE_PRODUCTION,
  isProductionDisplayType,
  normalizeDisplayType,
} from '@controleonline/ui-ppc/src/react/utils/displayTypes';
import { routingSummary } from './displayRouting';
import useDisplayRouting from './routing/useDisplayRouting';
import DisplayRoutingSection from './routing/DisplayRoutingSection';
import { routingText } from './routing/routingTexts';
import createStyles from './DisplayForm.styles';

// Texts of the form through the translation store (display/form), pt-BR default while a key has no revised
// translation (ui-ppc#70: "produção" with accent, nothing in English).
const DISPLAY_FORM_DEFAULTS = {
  subtitle: 'Configure nome e tipo do painel de produção',
  createQueueError: 'Não foi possível criar a fila padrão do display',
  companyNotFound: 'Empresa não encontrada.',
  saveError: 'Não foi possível salvar o display.',
};
const squashText = value => String(value ?? '').replace(/[\s_-]+/g, '').toLowerCase();
const displayFormText = key => {
  const value = global.t?.t?.('display', 'form', key);
  return !value || squashText(value) === squashText(key) ? DISPLAY_FORM_DEFAULTS[key] || key : value;
};
import {
  QUEUE_IDENTIFICATION_OPTIONS,
  STATUS_INDICATOR_OPTIONS,
  resolveDisplayPresentation,
} from '@controleonline/ui-ppc/src/react/utils/displayPresentation';

export default function DisplayForm() {
  const route = useRoute();
  const navigation = useNavigation();
  const displaysStore = useStore('displays');
  const queuesStore = useStore('queues');
  const displayQueuesStore = useStore('display_queues');
  const statusStore = useStore('status');
  const peopleStore = useStore('people');
  const messageApi = useMessage();

  const { currentCompany } = peopleStore.getters;
  const { display, display_type } = route.params || {};
  const { ppcColors } = useDisplayTheme();
  const styles = useMemo(() => createStyles(ppcColors), [ppcColors]);

  const [displayValue, setDisplayValue] = useState(display?.display || '');
  const [type, setType] = useState(
    normalizeDisplayType(display?.displayType || display?.display_type || display_type),
  );
  const initialPresentation = resolveDisplayPresentation(display);
  const [queueIdentificationMode, setQueueIdentificationMode] = useState(
    initialPresentation.queueIdentificationMode,
  );
  const [statusIndicatorMode, setStatusIndicatorMode] = useState(
    initialPresentation.statusIndicatorMode,
  );
  const [showUnitQuantity, setShowUnitQuantity] = useState(
    initialPresentation.showUnitQuantity,
  );
  const [showGroupNames, setShowGroupNames] = useState(
    initialPresentation.showGroupNames,
  );
  const [saving, setSaving] = useState(false);
  // Id of a display created in this session: a retry after a routing save
  // failure must update it instead of creating a duplicate.
  const [savedDisplayId, setSavedDisplayId] = useState(display?.id || null);
  // Warehouse x display x integration matrix (ui-ppc#55): channels and
  // warehouses that go to this display's picking/conference.
  const routingApplies = type === DISPLAY_TYPE_PICKING || type === DISPLAY_TYPE_CONFERENCE;
  const routing = useDisplayRouting({
    enabled: routingApplies,
    providerId: currentCompany?.id,
    displayId: display?.id,
  });
  const routingBlocked = routing.active && routingSummary(routing.matrix).empty;
  const [formError, setFormError] = useState('');

  const showErrorToast = useCallback(
    (message) => {
      if (typeof messageApi?.showError === 'function') {
        messageApi.showError(message);
        return;
      }
      if (typeof messageApi?.showToast === 'function') {
        messageApi.showToast(message, { position: 'top', offsetTop: 86 });
      }
    },
    [messageApi],
  );

  const showSuccessToast = useCallback(
    (message) => {
      if (typeof messageApi?.showSuccess === 'function') {
        messageApi.showSuccess(message);
        return;
      }
      if (typeof messageApi?.showToast === 'function') {
        messageApi.showToast(message, { position: 'top', offsetTop: 86 });
      }
    },
    [messageApi],
  );

  const showWarningToast = useCallback(
    (message) => {
      if (typeof messageApi?.showWarning === 'function') {
        messageApi.showWarning(message);
        return;
      }
      if (typeof messageApi?.showToast === 'function') {
        messageApi.showToast(message, { position: 'top', offsetTop: 86 });
      }
    },
    [messageApi],
  );

  const getId = (value) => {
    if (!value) return null;
    if (typeof value === 'number') return value;
    if (typeof value === 'string') return Number(value.replace(/\D/g, '')) || null;
    if (value.id) return value.id;
    if (value['@id']) return Number(String(value['@id']).replace(/\D/g, '')) || null;
    return null;
  };

  const ensureProductQueueLink = useCallback(
    async (savedDisplay) => {
      const displayId = getId(savedDisplay);
      if (!displayId || !currentCompany?.id) return;

      let statuses = [];
      try {
        statuses = await statusStore.actions.getItems({ context: 'display' });
      } catch {
        statuses = [];
      }

      const statusByReal = (key) =>
        statuses.find((status) =>
          String(status?.realStatus || '')
            .toLowerCase()
            .includes(key),
        );

      const statusIn = statusByReal('in') || statuses[0];
      const statusWorking = statusByReal('working') || statuses[1] || statuses[0];
      const statusOut = statusByReal('out') || statuses[2] || statuses[1] || statuses[0];

      const queueName = displayValue?.trim() || `Fila ${displayId}`;
      const queuePayload = {
        queue: queueName,
        company: `/people/${currentCompany.id}`,
      };
      if (statusIn?.['@id']) queuePayload.status_in = statusIn['@id'];
      if (statusWorking?.['@id']) queuePayload.status_working = statusWorking['@id'];
      if (statusOut?.['@id']) queuePayload.status_out = statusOut['@id'];

      const createdQueue = await queuesStore.actions.save(queuePayload);
      const queueId = getId(createdQueue);
      if (!queueId) {
        throw new Error(displayFormText('createQueueError'));
      }

      await displayQueuesStore.actions.save({
        display: `/displays/${displayId}`,
        queue: `/queues/${queueId}`,
      });
    },
    [
      currentCompany?.id,
      displayQueuesStore.actions,
      displayValue,
      queuesStore.actions,
      statusStore.actions,
    ],
  );

  const saveDisplay = useCallback(async () => {
    if (!displayValue?.trim()) {
      setFormError('Informe um nome para o display.');
      return;
    }
    if (!currentCompany?.id) {
      setFormError(displayFormText('companyNotFound'));
      return;
    }

    if (routingBlocked) {
      setFormError(routingText('emptyRoutingError'));
      return;
    }

    setFormError('');
    setSaving(true);
    try {
      const savedDisplay = await displaysStore.actions.save({
        id: savedDisplayId || undefined,
        display: displayValue.trim(),
        displayType: type,
        queueIdentificationMode,
        statusIndicatorMode,
        showUnitQuantity,
        showGroupNames,
        company: `/people/${currentCompany.id}`,
      });

      const newDisplayId = getId(savedDisplay) || savedDisplayId;
      const createdNow = !savedDisplayId;
      setSavedDisplayId(newDisplayId);

      if (createdNow && isProductionDisplayType(type)) {
        try {
          await ensureProductQueueLink(savedDisplay);
        } catch {
          showWarningToast(
            routingText('queueLinkWarning'),
          );
        }
      }

      if (routing.active) {
        try {
          await routing.save(newDisplayId);
        } catch {
          // Stay on the screen with the choices preserved (prototype state
          // "Falha ao salvar"); the next tap updates the same display.
          const message = routingText('routingSaveError');
          setFormError(message);
          showErrorToast(message);
          return;
        }
        showSuccessToast(routingText('savedSuccess'));
      }

      navigation.goBack();
    } catch (err) {
      const message = err?.message || displayFormText('saveError');
      setFormError(message);
      showErrorToast(message);
    } finally {
      setSaving(false);
    }
  }, [
    currentCompany,
    displayValue,
    displaysStore.actions,
    ensureProductQueueLink,
    navigation,
    routing,
    routingBlocked,
    savedDisplayId,
    showErrorToast,
    showSuccessToast,
    showWarningToast,
    queueIdentificationMode,
    showUnitQuantity,
    showGroupNames,
    statusIndicatorMode,
    type,
  ]);

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.formCard}>
        <View style={styles.header}>
          <Text style={styles.title}>{display ? 'Editar Display' : 'Novo Display'}</Text>
          <Text style={styles.subtitle}>{displayFormText('subtitle')}</Text>
        </View>

        <Text style={styles.label}>Display</Text>
        <TextInput
          style={styles.input}
          value={displayValue}
          onChangeText={(value) => {
            setDisplayValue(value);
            if (formError) setFormError('');
          }}
          placeholder="Digite o display"
          placeholderTextColor={ppcColors.textSecondary}
        />

        <Text style={styles.label}>Tipo</Text>
        <View style={styles.typesWrapper}>
          {DISPLAY_TYPE_OPTIONS.map((option) => (
            <Pressable
              key={option.value}
              style={[styles.typeButton, type === option.value && styles.typeButtonSelected]}
              onPress={() => setType(option.value)}
            >
              <Text style={type === option.value ? styles.typeTextSelected : styles.typeText}>
                {option.label}
              </Text>
            </Pressable>
          ))}
        </View>

        {!isProductionDisplayType(type) && (
          <View>
            <Text style={styles.label}>Apresentação operacional</Text>
            <Text style={styles.label}>Identificação da fila</Text>
            <View style={styles.typesWrapper}>
              {QUEUE_IDENTIFICATION_OPTIONS.map(option => (
                <Pressable
                  key={option.value}
                  style={[
                    styles.typeButton,
                    queueIdentificationMode === option.value && styles.typeButtonSelected,
                  ]}
                  onPress={() => setQueueIdentificationMode(option.value)}
                >
                  <Text style={queueIdentificationMode === option.value ? styles.typeTextSelected : styles.typeText}>
                    {option.label}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.label}>Indicador do status</Text>
            <View style={styles.typesWrapper}>
              {STATUS_INDICATOR_OPTIONS.map(option => (
                <Pressable
                  key={option.value}
                  style={[
                    styles.typeButton,
                    statusIndicatorMode === option.value && styles.typeButtonSelected,
                  ]}
                  onPress={() => setStatusIndicatorMode(option.value)}
                >
                  <Text style={statusIndicatorMode === option.value ? styles.typeTextSelected : styles.typeText}>
                    {option.label}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.label}>Quantidade quando houver 1 unidade</Text>
            <View style={styles.typesWrapper}>
              {[
                { value: false, label: 'Ocultar 1x' },
                { value: true, label: 'Mostrar 1x' },
              ].map(option => (
                <Pressable
                  key={String(option.value)}
                  style={[
                    styles.typeButton,
                    showUnitQuantity === option.value && styles.typeButtonSelected,
                  ]}
                  onPress={() => setShowUnitQuantity(option.value)}
                >
                  <Text style={showUnitQuantity === option.value ? styles.typeTextSelected : styles.typeText}>
                    {option.label}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.label}>Nomes dos grupos</Text>
            <View style={styles.typesWrapper}>
              {[
                { value: false, label: 'Ocultar todos' },
                { value: true, label: 'Respeitar configuração de cada grupo' },
              ].map(option => (
                <Pressable
                  key={String(option.value)}
                  style={[
                    styles.typeButton,
                    showGroupNames === option.value && styles.typeButtonSelected,
                  ]}
                  onPress={() => setShowGroupNames(option.value)}
                >
                  <Text style={showGroupNames === option.value ? styles.typeTextSelected : styles.typeText}>
                    {option.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}

        {routingApplies ? (
          <DisplayRoutingSection
            routing={routing}
            ppcColors={ppcColors}
            onCreateWarehouse={() => navigation.navigate('InventoriesPage', { store: 'inventories' })}
          />
        ) : (
          type !== DISPLAY_TYPE_PRODUCTION && (
            <View style={styles.hintBox}>
              <Text style={styles.hintText}>
                Roteamento de pedidos por canal e depósito é configurado nos displays de Separação e Conferência.
              </Text>
            </View>
          )
        )}

        <Pressable
          style={[
            styles.saveButton,
            (!displayValue?.trim() || saving || routingBlocked) && styles.saveButtonDisabled,
          ]}
          onPress={saveDisplay}
          disabled={saving || routingBlocked}
          accessibilityRole="button"
        >
          <Text style={styles.saveButtonText}>
            {routingText(saving ? 'saving' : savedDisplayId ? 'save' : 'create')}
          </Text>
        </Pressable>
        <Pressable
          style={styles.cancelButton}
          onPress={() => navigation.goBack()}
          disabled={saving}
          accessibilityRole="button"
        >
          <Text style={styles.cancelButtonText}>{routingText('cancel')}</Text>
        </Pressable>

        {!!formError && <Text style={styles.errorText}>{formError}</Text>}

        {type === DISPLAY_TYPE_PRODUCTION && (
          <View style={styles.hintBox}>
            <Text style={styles.hintText}>
              Dica: displays de produtos dependem de fila/status vinculados para liberar o botão de adicionar produtos.
            </Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
}
