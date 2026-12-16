import React, { useCallback, useEffect, useLayoutEffect, useMemo } from 'react';
import { BackHandler, View, Text } from 'react-native';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import ProductsDisplay from './products';
import OrdersDisplay from './orders';
import { useStore } from '@store';
import { api } from '@controleonline/ui-common/src/api';
import { useDisplayTheme } from '@controleonline/ui-ppc/src/react/theme/displayTheme';
import createStyles from './DisplayDetails.styles';
import {
    buildForcedDisplayParams,
    doesDeviceConfigBelongToRuntime,
    doesDisplayBelongToCompany,
    normalizeEntityId,
    resolveForcedDisplayId,
} from '@controleonline/ui-ppc/src/react/utils/forcedDisplay';
import {
    DISPLAY_TYPE_PRODUCTION,
    isConferenceDisplayType,
    isPickingDisplayType,
    isProductionDisplayType,
    isTrackingDisplayType,
    normalizeDisplayType,
} from '@controleonline/ui-ppc/src/react/utils/displayTypes';
import TvDisplay from './tv';
import PickingDisplay from './picking';
import useBrowserVisibilityRefresh from '@controleonline/ui-ppc/src/react/utils/useBrowserVisibilityRefresh';

export const DISPLAY_CONFIGURATION_REFRESH_INTERVAL_MS = 30000;
// Until the display itself is loaded (the first read can be dropped while the session context settles),
// it is read again at this pace instead of waiting for the 30 s configuration refresh.
export const DISPLAY_LOAD_RETRY_INTERVAL_MS = 3000;

const DisplayDetails = () => {
    const navigation = useNavigation();
    const route = useRoute();
    const routeDisplayType = normalizeDisplayType(route.params?.displayType);
    const displayId = normalizeEntityId(route.params?.id);
    const { ppcColors, currentCompany } = useDisplayTheme();
    const styles = useMemo(() => createStyles(ppcColors), [ppcColors]);

    const displayStore = useStore('displays');
    const deviceConfigStore = useStore('device_config');
    const deviceStore = useStore('device');
    const { actions, getters } = displayStore;
    const { item: display } = getters;
    const { item: deviceConfig } = deviceConfigStore.getters;
    const { item: currentDevice } = deviceStore.getters;
    const forcedDisplayId = useMemo(
        () =>
            doesDeviceConfigBelongToRuntime(deviceConfig, {
                companyId: currentCompany?.id,
                deviceId: currentDevice?.id || currentDevice?.device,
                type: 'DISPLAY',
            })
                ? resolveForcedDisplayId(deviceConfig)
                : null,
        [currentCompany?.id, currentDevice?.device, currentDevice?.id, deviceConfig],
    );
    const isForcedDisplay = forcedDisplayId !== null && displayId === forcedDisplayId;
    const displayLoaded = Boolean(displayId) && normalizeEntityId(display?.id) === displayId;
    // A display left in the store by another screen must not pick the layout (e.g. production while
    // this one is a conference display): only the loaded display or the route decide it.
    const knownDisplayType = displayLoaded
        ? display?.displayType || routeDisplayType || DISPLAY_TYPE_PRODUCTION
        : route.params?.displayType || '';
    const effectiveDisplayType = normalizeDisplayType(knownDisplayType);
    const isTvDisplay = isTrackingDisplayType(effectiveDisplayType);
    const shouldHideNavigation = isTvDisplay || isForcedDisplay;
    const displayDetailsTitle =
        global.t?.t('configs', 'title', 'displayDetails') || 'Display';
    const refreshDisplay = useCallback(() => {
        if (!displayId) return Promise.resolve(null);

        return actions.get({
            id: displayId,
            __storeMeta: { preserveItem: true },
        }).catch(() => null);
    }, [actions, displayId]);

    useLayoutEffect(() => {
        navigation.setOptions({
            headerShown: !shouldHideNavigation,
            headerBackVisible: !isForcedDisplay,
            gestureEnabled: !isForcedDisplay,
            title: displayDetailsTitle,
            showCompanyFilter: !shouldHideNavigation,
            companyFilterMode: 'icon',
        });

        if (
            route.params?.hideBottomToolBar !== shouldHideNavigation ||
            route.params?.forcedDisplay !== isForcedDisplay
        ) {
            navigation.setParams({
                hideBottomToolBar: shouldHideNavigation,
                forcedDisplay: isForcedDisplay,
            });
        }
    }, [
        navigation,
        displayDetailsTitle,
        isForcedDisplay,
        route.params?.forcedDisplay,
        route.params?.hideBottomToolBar,
        shouldHideNavigation,
    ]);

    useFocusEffect(
        useCallback(() => {
            refreshDisplay();
            return undefined;
        }, [refreshDisplay]),
    );

    useBrowserVisibilityRefresh(refreshDisplay, Boolean(displayId));

    useEffect(() => {
        if (!displayId) {
            return undefined;
        }

        const interval = setInterval(
            refreshDisplay,
            DISPLAY_CONFIGURATION_REFRESH_INTERVAL_MS,
        );

        return () => clearInterval(interval);
    }, [displayId, refreshDisplay]);

    useEffect(() => {
        if (!displayId || displayLoaded) {
            return undefined;
        }

        const retry = setInterval(refreshDisplay, DISPLAY_LOAD_RETRY_INTERVAL_MS);

        return () => clearInterval(retry);
    }, [currentCompany?.id, displayId, displayLoaded, refreshDisplay]);

    useEffect(() => {
        if (
            !forcedDisplayId ||
            !currentCompany?.id ||
            displayId === forcedDisplayId
        ) {
            return;
        }

        let cancelled = false;

        api.fetch(`displays/${forcedDisplayId}`)
            .then(forcedDisplay => {
                if (
                    cancelled ||
                    !forcedDisplay?.id ||
                    !doesDisplayBelongToCompany(forcedDisplay, currentCompany.id)
                ) {
                    return;
                }

                const params = buildForcedDisplayParams(forcedDisplay);
                if (!params) {
                    return;
                }

                navigation.replace('DisplayDetails', params);
            })
            .catch(() => { });

        return () => {
            cancelled = true;
        };
    }, [currentCompany?.id, displayId, forcedDisplayId, navigation]);

    useEffect(() => {
        if (!isForcedDisplay) {
            return undefined;
        }

        const unsubscribe = navigation.addListener('beforeRemove', event => {
            event.preventDefault();
        });

        return unsubscribe;
    }, [isForcedDisplay, navigation]);

    useFocusEffect(
        useCallback(() => {
            if (!isForcedDisplay) {
                return undefined;
            }

            const onHardwareBackPress = () => true;
            const subscription = BackHandler.addEventListener(
                'hardwareBackPress',
                onHardwareBackPress,
            );

            return () => {
                subscription.remove();
            };
        }, [isForcedDisplay]),
    );

    if (!knownDisplayType) {
        return (
            <View style={styles.loadingWrap}>
                <View style={styles.loadingCard}>
                    <View style={[styles.skeletonLine, styles.skeletonTitle]} />
                    <View style={[styles.skeletonLine, styles.skeletonRow]} />
                    <View style={[styles.skeletonLine, styles.skeletonRow]} />
                    <View style={[styles.skeletonLine, styles.skeletonButton]} />
                </View>
            </View>
        );
    }

    if (isTrackingDisplayType(effectiveDisplayType)) {
        return <TvDisplay display={display} />;
    }

    if (isProductionDisplayType(effectiveDisplayType)) {
        return <ProductsDisplay display={display} />;
    }

    if (isPickingDisplayType(effectiveDisplayType)) {
        return <PickingDisplay display={display} />;
    }

    if (isConferenceDisplayType(effectiveDisplayType)) {
        return <OrdersDisplay display={display} />;
    }

    if (!display?.id || !display?.displayType) {
        return (
            <View style={styles.loadingWrap}>
                <View style={styles.loadingCard}>
                    <View style={[styles.skeletonLine, styles.skeletonTitle]} />
                    <View style={[styles.skeletonLine, styles.skeletonRow]} />
                    <View style={[styles.skeletonLine, styles.skeletonRow]} />
                    <View style={[styles.skeletonLine, styles.skeletonButton]} />
                </View>
            </View>
        );
    }

    return (
        <View style={styles.loadingWrap}>
            <View style={styles.loadingCard}>
                <Text style={styles.fallbackTitle}>Display sem tipo mapeado</Text>
                <Text style={styles.fallbackText}>
                    O tipo "{String(display?.displayType || '-')}" ainda nao possui tela de detalhes.
                </Text>
            </View>
        </View>
    );
};



export default DisplayDetails;
// TODO(store-first): quando este arquivo for mexido, mover a leitura para stores, remover api.fetch e evitar repassar dados em objetos quando o store ja resolver isso.
