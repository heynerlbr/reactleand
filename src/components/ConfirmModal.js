import React, { useEffect, useRef } from 'react';
import {
    Modal, View, Text, TouchableOpacity, StyleSheet,
    Animated, Dimensions, TouchableWithoutFeedback
} from 'react-native';

const { width } = Dimensions.get('window');

const VARIANTS = {
    danger: {
        iconBg: '#FEE2E2',
        iconColor: '#DC2626',
        icon: '🗑️',
        confirmBg: '#DC2626',
        confirmColor: '#fff',
    },
    success: {
        iconBg: '#D1FAE5',
        iconColor: '#059669',
        icon: '✅',
        confirmBg: '#059669',
        confirmColor: '#fff',
    },
    warning: {
        iconBg: '#FEF3C7',
        iconColor: '#D97706',
        icon: '⚠️',
        confirmBg: '#D97706',
        confirmColor: '#fff',
    },
    info: {
        iconBg: '#DBEAFE',
        iconColor: '#2563EB',
        icon: 'ℹ️',
        confirmBg: '#2563EB',
        confirmColor: '#fff',
    },
};

/**
 * ConfirmModal – modal de confirmación de diseño premium.
 *
 * Props:
 *  visible          boolean
 *  title            string
 *  message          string
 *  confirmText      string  (default 'Confirmar')
 *  cancelText       string  (default 'Cancelar')
 *  variant          'danger'|'success'|'warning'|'info'
 *  onConfirm        () => void
 *  onCancel         () => void
 *  loading          boolean  – deshabilita botones y muestra estado de carga
 */
export default function ConfirmModal({
    visible,
    title,
    message,
    confirmText = 'Confirmar',
    cancelText = 'Cancelar',
    variant = 'info',
    onConfirm,
    onCancel,
    loading = false,
}) {
    const scaleAnim = useRef(new Animated.Value(0.85)).current;
    const opacityAnim = useRef(new Animated.Value(0)).current;
    const v = VARIANTS[variant] || VARIANTS.info;

    useEffect(() => {
        if (visible) {
            Animated.parallel([
                Animated.spring(scaleAnim, {
                    toValue: 1,
                    damping: 14,
                    stiffness: 200,
                    useNativeDriver: true,
                }),
                Animated.timing(opacityAnim, {
                    toValue: 1,
                    duration: 180,
                    useNativeDriver: true,
                }),
            ]).start();
        } else {
            scaleAnim.setValue(0.85);
            opacityAnim.setValue(0);
        }
    }, [visible]);

    return (
        <Modal transparent visible={visible} animationType="none" statusBarTranslucent>
            <TouchableWithoutFeedback onPress={loading ? undefined : onCancel}>
                <Animated.View style={[styles.backdrop, { opacity: opacityAnim }]}>
                    <TouchableWithoutFeedback>
                        <Animated.View style={[
                            styles.card,
                            { transform: [{ scale: scaleAnim }], opacity: opacityAnim }
                        ]}>
                            {/* Icon */}
                            <View style={[styles.iconCircle, { backgroundColor: v.iconBg }]}>
                                <Text style={styles.iconText}>{v.icon}</Text>
                            </View>

                            {/* Text */}
                            <Text style={styles.title}>{title}</Text>
                            {message ? <Text style={styles.message}>{message}</Text> : null}

                            {/* Divider */}
                            <View style={styles.divider} />

                            {/* Buttons */}
                            <View style={styles.btnRow}>
                                <TouchableOpacity
                                    style={[styles.btn, styles.cancelBtn]}
                                    onPress={onCancel}
                                    disabled={loading}
                                >
                                    <Text style={styles.cancelText}>{cancelText}</Text>
                                </TouchableOpacity>

                                <TouchableOpacity
                                    style={[
                                        styles.btn,
                                        styles.confirmBtn,
                                        { backgroundColor: v.confirmBg },
                                        loading && styles.disabledBtn,
                                    ]}
                                    onPress={onConfirm}
                                    disabled={loading}
                                >
                                    <Text style={[styles.confirmText, { color: v.confirmColor }]}>
                                        {loading ? 'Procesando…' : confirmText}
                                    </Text>
                                </TouchableOpacity>
                            </View>
                        </Animated.View>
                    </TouchableWithoutFeedback>
                </Animated.View>
            </TouchableWithoutFeedback>
        </Modal>
    );
}

const styles = StyleSheet.create({
    backdrop: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.45)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 24,
    },
    card: {
        backgroundColor: '#fff',
        borderRadius: 24,
        padding: 28,
        width: '100%',
        maxWidth: 360,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 12 },
        shadowOpacity: 0.18,
        shadowRadius: 24,
        elevation: 16,
    },
    iconCircle: {
        width: 72,
        height: 72,
        borderRadius: 36,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 18,
    },
    iconText: { fontSize: 34 },
    title: {
        fontSize: 19,
        fontWeight: '800',
        color: '#111827',
        textAlign: 'center',
        marginBottom: 8,
    },
    message: {
        fontSize: 14,
        color: '#6B7280',
        textAlign: 'center',
        lineHeight: 21,
        marginBottom: 4,
    },
    divider: {
        height: 1,
        backgroundColor: '#F3F4F6',
        width: '100%',
        marginVertical: 20,
    },
    btnRow: {
        flexDirection: 'row',
        gap: 12,
        width: '100%',
    },
    btn: {
        flex: 1,
        paddingVertical: 14,
        borderRadius: 14,
        alignItems: 'center',
    },
    cancelBtn: {
        backgroundColor: '#F3F4F6',
    },
    confirmBtn: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
        elevation: 4,
    },
    cancelText: {
        fontSize: 15,
        fontWeight: '700',
        color: '#374151',
    },
    confirmText: {
        fontSize: 15,
        fontWeight: '800',
    },
    disabledBtn: { opacity: 0.55 },
});
