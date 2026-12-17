import { StyleSheet } from 'react-native';

const createStyles = ppcColors =>
    StyleSheet.create({
        backdrop: {
            flex: 1,
            backgroundColor: ppcColors.overlay,
        },
        container: {
            flex: 1,
            justifyContent: 'center',
            paddingHorizontal: 16,
            paddingVertical: 24,
        },
        backdropTouch: {
            ...StyleSheet.absoluteFillObject,
        },
        sheet: {
            width: '100%',
            maxHeight: '92%',
            borderRadius: 18,
            borderWidth: 1,
            borderColor: ppcColors.border,
            backgroundColor: ppcColors.modalBg,
            overflow: 'hidden',
        },
        headerWrap: {
            paddingHorizontal: 16,
            paddingTop: 12,
            paddingBottom: 10,
            borderBottomWidth: 1,
            borderBottomColor: ppcColors.borderSoft,
        },
        scroll: {
            flex: 1,
        },
        scrollContent: {
            flexGrow: 1,
            paddingHorizontal: 16,
            paddingTop: 10,
            paddingBottom: 20,
        },
    });

export default createStyles;
