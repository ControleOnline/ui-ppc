import React, { useMemo, useState } from 'react';
import { FlatList, TouchableOpacity, View } from 'react-native';
import { ActivityIndicator, Card, Text } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialIcons';
import OrderProductComponents from './../../OrderProductComponents';
import PrintButton from '@controleonline/ui-orders/src/react/components/PrintButton';
import OrderHeader from '@controleonline/ui-orders/src/react/components/OrderHeader';
import { useDisplayTheme } from '@controleonline/ui-ppc/src/react/theme/displayTheme';
import useDisplayQueueStatus from '../hooks/useDisplayQueueStatus';
import buildDisplayOrderHeaderPayload from './orderHeaderPayload';
import createStyles from './status.styles';

const getQueueItemKey = item =>
    String(item?.id || item?.['@id'] || '').trim();

const Working = ({
    companyId = null,
    queueBindings = null,
    dateRange = null,
    refreshToken = 0,
    onSnapshotChange = null,
    totalOverride = null,
    status_out = null,
    saveQueueItem = null,
    onTransition = null,
    onPreviewOrder = null,
    printButtonProps = null,
    ppcColorsOverride = null,
}) => {
    const { ppcColors: defaultPpcColors } = useDisplayTheme();
    const ppcColors = ppcColorsOverride || defaultPpcColors;
    const styles = useMemo(() => createStyles(ppcColors), [ppcColors]);
    const {
        items: orders,
        total,
        loaded,
        loadingInitial,
        loadingMore,
        status: statusWorking,
        loadMore,
    } = useDisplayQueueStatus({
        companyId,
        queueBindings,
        stageKey: 'status_working',
        dateRange,
        refreshToken,
        onSnapshotChange,
    });
    const displayTotal =
        typeof totalOverride === 'number' ? totalOverride : total;
    const [movingIds, setMovingIds] = useState(() => new Set());
    const canFinalize = status_out?.['@id'] && typeof saveQueueItem === 'function';
    const visibleOrders = useMemo(
        () => orders.filter(order => !movingIds.has(getQueueItemKey(order))),
        [movingIds, orders],
    );

    const finalize = async order => {
        if (!canFinalize) {
            return;
        }

        const queueItemKey = getQueueItemKey(order);
        if (queueItemKey) {
            setMovingIds(currentIds => new Set([...currentIds, queueItemKey]));
        }

        try {
            const updatedQueueItem = await saveQueueItem({
                id: order.id,
                status: status_out['@id'],
            });

            if (typeof onTransition === 'function') {
                onTransition(updatedQueueItem, 'status_working', 'status_out');
            }
        } catch {
            if (queueItemKey) {
                setMovingIds(currentIds => {
                    const nextIds = new Set(currentIds);
                    nextIds.delete(queueItemKey);
                    return nextIds;
                });
            }
        }
    };

    const renderOrder = ({ item: order }) => {
        const orderProduct = order.order_product || {};
        const orderEntity = orderProduct.order || {};
        const orderHeaderPayload = buildDisplayOrderHeaderPayload(orderEntity, order);
        const isMoving = movingIds.has(getQueueItemKey(order));
        const canPreviewOrder =
            typeof onPreviewOrder === 'function' &&
            Boolean(orderEntity?.id || orderEntity?.['@id']);
        const shouldShowActions =
            Boolean(printButtonProps) || canPreviewOrder || canFinalize;

        return (
            <Card key={order.id} style={styles.orderCard}>
                <Card.Content style={styles.orderContent}>
                    <OrderHeader order={orderHeaderPayload} isKds showPricing={false} />
                </Card.Content>

                <OrderProductComponents
                    order_product={orderProduct}
                    ppcColorsOverride={ppcColors}
                />

                {shouldShowActions && (
                    <Card.Actions style={styles.actions}>
                        <View style={styles.actionTools}>
                            {printButtonProps ? (
                                <PrintButton
                                    {...printButtonProps}
                                    job={{
                                        type: 'order-product-queue',
                                        orderProductQueueId: order?.id || order?.['@id'],
                                    }}
                                    compact
                                    layout={{ variant: 'icon' }}
                                    iconColor={ppcColors.accentInfo}
                                    compactButtonStyle={styles.actionIconButton}
                                    compactSelectStyle={styles.actionIconButton}
                                />
                            ) : null}

                            {canPreviewOrder ? (
                                <TouchableOpacity
                                    onPress={() => onPreviewOrder(orderEntity)}
                                    style={styles.actionIconButton}
                                >
                                    <Icon
                                        name="visibility"
                                        size={19}
                                        color={ppcColors.accentInfo}
                                    />
                                </TouchableOpacity>
                            ) : null}
                        </View>

                        <TouchableOpacity
                            onPress={() => finalize(order)}
                            disabled={isMoving || !canFinalize}
                            style={[
                                styles.actionPrimaryButton,
                                styles.actionSuccessButton,
                                (isMoving || !canFinalize)
                                    ? styles.actionButtonDisabled
                                    : null,
                            ]}
                        >
                            {isMoving ? (
                                <ActivityIndicator size="small" color={ppcColors.onAccent} />
                            ) : (
                                <>
                                    <Icon name="check-circle" size={16} color={ppcColors.onAccent} />
                                    <Text style={[styles.actionPrimaryText, { color: ppcColors.onAccent }]}>
                                        Finalizar
                                    </Text>
                                </>
                            )}
                        </TouchableOpacity>
                    </Card.Actions>
                )}
            </Card>
        );
    };

    const renderEmpty = () => {
        if (!loaded || loadingInitial) {
            return (
                <View style={styles.loadingWrap}>
                    <ActivityIndicator animating size="small" color={ppcColors.accent} />
                    <Text style={styles.loadingText}>Carregando pedidos...</Text>
                </View>
            );
        }

        return (
            <View style={styles.emptyWrap}>
                <Text style={styles.emptyText}>Nenhum item neste status.</Text>
            </View>
        );
    };

    const renderFooter = () => {
        if (!loadingMore) {
            return <View style={styles.footerSpacer} />;
        }

        return (
            <View style={styles.loadingMoreWrap}>
                <ActivityIndicator animating size="small" color={ppcColors.accent} />
                <Text style={styles.loadingMoreText}>Carregando mais...</Text>
            </View>
        );
    };

    return (
        <View style={styles.pageSection}>
            <Card style={styles.stageCard}>
                <View style={styles.stageAccent} />
                <View style={styles.stageHeader}>
                    <Text style={styles.stageTitle}>{statusWorking?.status || 'Status'}</Text>
                    <View style={styles.totalPill}>
                        <Text style={styles.totalPillText}>{displayTotal}</Text>
                    </View>
                </View>

                <FlatList
                    data={visibleOrders}
                    keyExtractor={(item, index) =>
                        String(item?.id || item?.['@id'] || `status-working-${index}`)
                    }
                    renderItem={renderOrder}
                    contentContainerStyle={styles.listContent}
                    ListEmptyComponent={renderEmpty}
                    ListFooterComponent={renderFooter}
                    onEndReached={loadMore}
                    onEndReachedThreshold={0.35}
                    showsVerticalScrollIndicator={false}
                />
            </Card>
        </View>
    );
};

export default Working;
