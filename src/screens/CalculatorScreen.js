import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, Switch, Dimensions, Modal, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Slider from '@react-native-community/slider';
import { Calendar, DollarSign, CheckCircle, Info, ChevronLeft } from 'lucide-react-native';
import { Colors } from '../theme/colors';
import { loanService } from '../api/services';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width } = Dimensions.get('window');

const CURRENCY_FORMAT = new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
});

export default function CalculatorScreen({ navigation }) {
    const [amount, setAmount] = useState(200000);
    const [days, setDays] = useState(24);
    const [installments, setInstallments] = useState(1);
    const [fianza, setFianza] = useState(true);
    const [firma, setFirma] = useState(true);
    const [loading, setLoading] = useState(false);
    const [totals, setTotals] = useState({
        interes: 0,
        fianzaAmount: 0,
        firmaAmount: 0,
        iva: 0,
        total: 0,
        valorCuota: 0,
        schedule: []
    });

    useEffect(() => {
        calculateTotals();
    }, [amount, days, fianza, firma, installments]);

    const calculateTotals = () => {
        const interestRateEA = 0.241;
        const periodicInterest = (amount * interestRateEA) * (days / 365);
        const fianzaAmount = fianza ? (amount * 0.1498) : 0;
        const firmaAmount = firma ? 36450 : 0;

        const subtotal = periodicInterest + fianzaAmount + firmaAmount;
        const iva = subtotal * 0.19;
        const total = amount + periodicInterest + fianzaAmount + firmaAmount + iva;
        const valorCuota = total / installments;

        setTotals({
            interes: periodicInterest,
            fianzaAmount,
            firmaAmount,
            iva,
            total,
            valorCuota
        });
    };

    const handleRequestLoan = async () => {
        setLoading(true);
        try {
            const token = await AsyncStorage.getItem('userToken');
            if (!token) {
                Alert.alert('Error', 'Debes iniciar sesión para solicitar un crédito');
                navigation.replace('Login');
                return;
            }

            const paymentDate = new Date();
            paymentDate.setDate(paymentDate.getDate() + days);

            const result = await loanService.requestLoan({
                amount: amount,
                payment_date: paymentDate.toISOString().split('T')[0],
                includeFianza: fianza,
                includeFirma: firma,
                installments: installments
            }, token);

            if (result.status === 'ok') {
                Alert.alert('¡Éxito!', 'Tu solicitud de crédito ha sido enviada.', [
                    { text: 'Ir a mis créditos', onPress: () => navigation.replace('UserDashboard') }
                ]);
            } else {
                Alert.alert('Error', result.msg || 'No se pudo procesar la solicitud');
            }
        } catch (error) {
            console.error(error);
            Alert.alert('Error', 'No se pudo conectar con el servidor');
        } finally {
            setLoading(false);
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} disabled={loading}>
                    <ChevronLeft size={24} color={Colors.primary} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Solicitar Crédito</Text>
                <View style={{ width: 24 }} />
            </View>

            <ScrollView contentContainerStyle={styles.scrollContent}>
                <View style={styles.card}>
                    <View style={styles.cardHeader}>
                        <Text style={styles.cardTitle}>Monto del préstamo</Text>
                        <Text style={styles.amountValue}>{CURRENCY_FORMAT.format(amount)}</Text>
                    </View>
                    <Slider
                        style={styles.slider}
                        minimumValue={100000}
                        maximumValue={1400000}
                        step={50000}
                        value={amount}
                        onValueChange={setAmount}
                        disabled={Boolean(loading)}
                        minimumTrackTintColor={Colors.primary}
                        thumbTintColor={Colors.primary}
                    />
                </View>

                <View style={styles.card}>
                    <View style={styles.cardHeader}>
                        <Text style={styles.cardTitle}>¿En cuántas cuotas?</Text>
                        <Text style={styles.amountValue}>{installments} {installments === 1 ? 'cuota' : 'cuotas'}</Text>
                    </View>
                    <Slider
                        style={styles.slider}
                        minimumValue={1}
                        maximumValue={6}
                        step={1}
                        value={installments}
                        onValueChange={setInstallments}
                        disabled={Boolean(loading)}
                        minimumTrackTintColor={Colors.primary}
                        thumbTintColor={Colors.primary}
                    />
                </View>

                <View style={styles.card}>
                    <View style={styles.cardHeader}>
                        <Text style={styles.cardTitle}>Plazo total (días)</Text>
                        <Text style={styles.amountValue}>{days} días</Text>
                    </View>
                    <Slider
                        style={styles.slider}
                        minimumValue={7}
                        maximumValue={60}
                        step={1}
                        value={days}
                        onValueChange={setDays}
                        disabled={Boolean(loading)}
                        minimumTrackTintColor={Colors.primary}
                        thumbTintColor={Colors.primary}
                    />
                </View>

                <View style={styles.summaryContainer}>
                    <Text style={styles.totalPayLabel}>Total a pagar</Text>
                    <Text style={styles.totalPayValue}>{CURRENCY_FORMAT.format(totals.total)}</Text>

                    {installments > 1 && (
                        <View style={styles.installmentBadge}>
                            <Text style={styles.installmentText}>
                                {installments} cuotas de {CURRENCY_FORMAT.format(totals.valorCuota)}
                            </Text>
                        </View>
                    )}

                    <View style={styles.optionsContainer}>
                        <View style={styles.optionRow}>
                            <View>
                                <Text style={styles.optionLabel}>Garantía de Fianza</Text>
                                <Text style={styles.optionDesc}>Asegura tu crédito</Text>
                            </View>
                            <Switch
                                value={Boolean(fianza)}
                                onValueChange={setFianza}
                                trackColor={{ false: '#767577', true: Colors.primaryLight }}
                                thumbColor={fianza ? Colors.primary : '#f4f3f4'}
                                disabled={Boolean(loading)}
                            />
                        </View>

                        <View style={styles.optionRow}>
                            <View>
                                <Text style={styles.optionLabel}>Firma Electrónica</Text>
                                <Text style={styles.optionDesc}>Agiliza tu proceso</Text>
                            </View>
                            <Switch
                                value={Boolean(firma)}
                                onValueChange={setFirma}
                                trackColor={{ false: '#767577', true: Colors.primaryLight }}
                                thumbColor={firma ? Colors.primary : '#f4f3f4'}
                                disabled={Boolean(loading)}
                            />
                        </View>
                    </View>

                    <TouchableOpacity
                        style={[styles.button, loading ? styles.disabledButton : null]}
                        onPress={handleRequestLoan}
                        disabled={Boolean(loading)}
                    >
                        {loading ? <ActivityIndicator color="#FFF" /> : <Text style={styles.buttonText}>Pedir mi crédito</Text>}
                    </TouchableOpacity>

                    <View style={styles.detailsList}>
                        <DetailItem label="Interés (24.1% EA)" value={CURRENCY_FORMAT.format(totals.interes)} />
                        <DetailItem label="Fianza" value={CURRENCY_FORMAT.format(totals.fianzaAmount)} />
                        <DetailItem label="Firma electrónica" value={CURRENCY_FORMAT.format(totals.firmaAmount)} />
                        <DetailItem label="IVA" value={CURRENCY_FORMAT.format(totals.iva)} />
                    </View>
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}

function DetailItem({ label, value }) {
    return (
        <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>{label}</Text>
            <Text style={styles.detailValue}>{value}</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 20,
        backgroundColor: Colors.white,
        borderBottomLeftRadius: 20,
        borderBottomRightRadius: 20,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: Colors.text,
    },
    scrollContent: {
        padding: 20,
    },
    card: {
        backgroundColor: Colors.white,
        borderRadius: 15,
        padding: 15,
        marginBottom: 15,
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 5,
    },
    cardTitle: {
        fontSize: 13,
        color: Colors.textLight,
        fontWeight: '600',
    },
    amountValue: {
        fontSize: 18,
        fontWeight: 'bold',
        color: Colors.primary,
    },
    slider: {
        width: '100%',
        height: 40,
    },
    summaryContainer: {
        backgroundColor: Colors.white,
        borderRadius: 20,
        padding: 25,
        alignItems: 'center',
        marginTop: 10,
        elevation: 4,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 10,
    },
    totalPayLabel: {
        fontSize: 16,
        color: Colors.textLight,
    },
    totalPayValue: {
        fontSize: 34,
        fontWeight: '900',
        color: '#000',
        marginVertical: 10,
    },
    installmentBadge: {
        backgroundColor: Colors.primaryLight,
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 10,
        marginBottom: 20,
    },
    installmentText: {
        color: Colors.primary,
        fontWeight: 'bold',
    },
    button: {
        backgroundColor: Colors.primary,
        paddingVertical: 18,
        borderRadius: 30,
        width: '100%',
        alignItems: 'center',
        marginBottom: 25,
        shadowColor: Colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 10,
    },
    disabledButton: {
        opacity: 0.7,
    },
    buttonText: {
        color: Colors.white,
        fontSize: 18,
        fontWeight: 'bold',
    },
    detailsList: {
        width: '100%',
        borderTopWidth: 1,
        borderTopColor: Colors.greyLight,
        paddingTop: 15,
    },
    optionsContainer: {
        width: '100%',
        marginBottom: 20,
    },
    optionRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: '#F5F5F5',
    },
    optionLabel: {
        fontSize: 14,
        fontWeight: 'bold',
        color: '#333',
    },
    optionDesc: {
        fontSize: 12,
        color: Colors.grey,
    },
    detailRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 10,
    },
    detailLabel: {
        color: Colors.textLight,
    },
    detailValue: {
        fontWeight: 'bold',
        color: '#333',
    }
});
