import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, Dimensions, RefreshControl, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '../theme/colors';
import { Wallet, Calendar, Clock, Plus, LogOut, CheckCircle, AlertCircle, ChevronRight, ArrowRight } from 'lucide-react-native';
import { loanService } from '../api/services';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { formatCOP } from '../utils/currency';

const { width } = Dimensions.get('window');

export default function UserDashboardScreen({ navigation }) {
    const [refreshing, setRefreshing] = useState(false);
    const [loading, setLoading] = useState(true);
    const [user, setUser] = useState(null);
    const [loans, setLoans] = useState([]);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            const userData = await AsyncStorage.getItem('userData');
            const token = await AsyncStorage.getItem('userToken');

            if (userData) setUser(JSON.parse(userData));

            if (token) {
                const result = await loanService.getMyLoans(token);
                if (result.status === 'ok') {
                    setLoans(result.loans || []);
                }
            }
        } catch (error) {
            console.error(error);
            Alert.alert('Error', 'No se pudo cargar tu información crediticia');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    const handleLogout = async () => {
        await AsyncStorage.clear();
        navigation.replace('Login');
    };

    const onRefresh = () => {
        setRefreshing(true);
        loadData();
    };

    const getStatusStyle = (status) => {
        switch (status.toLowerCase()) {
            case 'approved': return { color: '#4CAF50', bg: '#E8F5E9', label: 'Aprobado' };
            case 'pending': return { color: '#FF9800', bg: '#FFF3E0', label: 'Pendiente' };
            case 'rejected': return { color: '#F44336', bg: '#FFEBEE', label: 'Rechazado' };
            case 'paid': return { color: '#2196F3', bg: '#E3F2FD', label: 'Pagado' };
            default: return { color: Colors.grey, bg: Colors.greyLight, label: status };
        }
    };

    if (loading && !refreshing) {
        return (
            <View style={styles.loaderContainer}>
                <ActivityIndicator size="large" color={Colors.primary} />
            </View>
        );
    }

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <View>
                    <Text style={styles.greeting}>Hola, {user?.name?.split(' ')[0]} 👋</Text>
                    <Text style={styles.subGreeting}>Bienvenido a tu panel</Text>
                </View>
                <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
                    <TouchableOpacity
                        style={styles.avatarBtn}
                        onPress={() => navigation.navigate('Profile')}
                    >
                        <Text style={styles.avatarBtnText}>
                            {user?.name?.charAt(0).toUpperCase() || 'U'}
                        </Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={handleLogout} style={styles.logoutBtn}>
                        <LogOut size={20} color={Colors.primary} />
                    </TouchableOpacity>
                </View>
            </View>

            <ScrollView
                contentContainerStyle={styles.scroll}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
            >
                {/* Loan Request CTA */}
                <TouchableOpacity
                    style={styles.requestCard}
                    onPress={() => navigation.navigate('Calculator')}
                >
                    <View style={styles.requestIcon}>
                        <Plus size={24} color={Colors.white} />
                    </View>
                    <View>
                        <Text style={styles.requestTitle}>Solicitar Nuevo Crédito</Text>
                        <Text style={styles.requestSubtitle}>Dinero rápido en tu cuenta hoy</Text>
                    </View>
                    <ChevronRight size={20} color={Colors.primary} style={styles.requestArrow} />
                </TouchableOpacity>

                <Text style={styles.sectionTitle}>Mi Historial de Créditos</Text>

                {loans.length === 0 ? (
                    <View style={styles.emptyState}>
                        <Clock size={50} color={Colors.grey} />
                        <Text style={styles.emptyTitle}>Aún no tienes créditos</Text>
                        <Text style={styles.emptySubtitle}>Solicita tu primero ahora usando el simulador.</Text>
                    </View>
                ) : (
                    loans.map((loan) => {
                        const style = getStatusStyle(loan.status);
                        return (
                            <TouchableOpacity
                                key={loan.id}
                                style={styles.loanCard}
                                onPress={() => navigation.navigate('LoanDetails', { loanId: loan.id })}
                            >
                                <View style={styles.loanHeader}>
                                    <View>
                                        <Text style={styles.loanDate}>{new Date(loan.created_at).toLocaleDateString()}</Text>
                                        <Text style={styles.loanAmount}>{formatCOP(loan.amount)}</Text>
                                    </View>
                                    <View style={[styles.statusBadge, { backgroundColor: style.bg }]}>
                                        <Text style={[styles.statusText, { color: style.color }]}>{style.label}</Text>
                                    </View>
                                </View>

                                <View style={styles.loanFooter}>
                                    <View style={styles.footerItem}>
                                        <Text style={styles.footerLabel}>Total a pagar</Text>
                                        <Text style={styles.footerValue}>{formatCOP(loan.total_to_pay)}</Text>
                                    </View>
                                    <View style={styles.footerItem}>
                                        <View>
                                            <Text style={styles.footerLabel}>Cuotas</Text>
                                            <Text style={styles.footerValue}>{loan.installments_count}</Text>
                                        </View>
                                        {loan.status === 'approved' && (
                                            <View style={styles.payNowBadge}>
                                                <Text style={styles.payNowText}>PAGAR</Text>
                                                <ArrowRight size={14} color={Colors.white} />
                                            </View>
                                        )}
                                    </View>
                                </View>
                                <ChevronRight size={20} color={Colors.grey} style={{ position: 'absolute', right: 20, bottom: 20 }} />
                            </TouchableOpacity>
                        );
                    })
                )}
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    loaderContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 25,
        backgroundColor: Colors.white,
        borderBottomLeftRadius: 30,
        borderBottomRightRadius: 30,
        elevation: 4,
    },
    greeting: {
        fontSize: 20,
        fontWeight: '900',
        color: Colors.text,
    },
    subGreeting: {
        fontSize: 12,
        color: Colors.grey,
        fontWeight: '600',
        marginTop: 1,
    },
    logoutBtn: {
        padding: 10,
        backgroundColor: Colors.background,
        borderRadius: 12,
    },
    avatarBtn: {
        width: 40, height: 40, borderRadius: 20,
        backgroundColor: Colors.primary,
        justifyContent: 'center', alignItems: 'center',
    },
    avatarBtnText: { color: '#fff', fontWeight: '900', fontSize: 16 },
    scroll: {
        padding: 20,
    },
    requestCard: {
        backgroundColor: Colors.white,
        borderRadius: 20,
        padding: 20,
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 25,
        elevation: 3,
        borderLeftWidth: 5,
        borderLeftColor: Colors.primary,
    },
    requestIcon: {
        width: 45,
        height: 45,
        borderRadius: 15,
        backgroundColor: Colors.primary,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 15,
    },
    requestTitle: {
        fontSize: 16,
        fontWeight: '800',
        color: '#333',
    },
    requestSubtitle: {
        fontSize: 12,
        color: Colors.grey,
        marginTop: 2,
    },
    requestArrow: {
        marginLeft: 'auto',
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '800',
        color: Colors.text,
        marginBottom: 15,
    },
    loanCard: {
        backgroundColor: Colors.white,
        borderRadius: 20,
        padding: 20,
        marginBottom: 15,
        elevation: 2,
    },
    loanHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        borderBottomWidth: 1,
        borderBottomColor: '#F5F5F5',
        paddingBottom: 15,
        marginBottom: 15,
    },
    loanDate: {
        fontSize: 12,
        color: Colors.grey,
    },
    loanAmount: {
        fontSize: 22,
        fontWeight: '900',
        color: '#000',
        marginTop: 2,
    },
    statusBadge: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 10,
    },
    statusText: {
        fontSize: 11,
        fontWeight: 'bold',
    },
    loanFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    footerItem: {
        flex: 1,
        flexDirection: 'row', // Added to align "Cuotas" and "PAGAR" horizontally
        justifyContent: 'space-between', // Added to align "Cuotas" and "PAGAR" horizontally
        alignItems: 'center', // Added to align "Cuotas" and "PAGAR" vertically
    },
    footerLabel: {
        fontSize: 11,
        color: Colors.grey,
    },
    footerValue: {
        fontSize: 14,
        fontWeight: '700',
        color: '#333',
        marginTop: 2,
    },
    emptyState: {
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 50,
    },
    emptyTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#333',
        marginTop: 15,
    },
    emptySubtitle: {
        fontSize: 14,
        color: Colors.grey,
        textAlign: 'center',
        marginTop: 5,
        paddingHorizontal: 40,
    },
    payNowBadge: {
        backgroundColor: Colors.primary,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 8,
    },
    payNowText: {
        color: Colors.white,
        fontSize: 12,
        fontWeight: 'bold',
        marginRight: 5,
    },
});
