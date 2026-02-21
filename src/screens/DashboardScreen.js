import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, Dimensions, RefreshControl, ActivityIndicator, Alert, Linking, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '../theme/colors';
import { Wallet, Users, TrendingUp, DollarSign, LogOut, ArrowUpRight, ShieldAlert, BarChart3, Mail, MessageCircle, Check, X, Clock } from 'lucide-react-native';
import { loanService } from '../api/services';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ConfirmModal from '../components/ConfirmModal';
import { showToast } from '../components/Toast';
import { formatCOP, formatCOPShort } from '../utils/currency';

const { width } = Dimensions.get('window');



export default function DashboardScreen({ navigation }) {
    const [refreshing, setRefreshing] = useState(false);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(false);
    const [confirmModal, setConfirmModal] = useState({ visible: false, loanId: null, action: null, userName: '' });
    const [user, setUser] = useState(null);
    const [stats, setStats] = useState({
        credits_this_month: 0,
        total_amount_month: 0,
        active_portfolio: 0,
        total_profit: 0,
        overdue_amount: 0,
        growth_percentage: 0,
        expected_income: 0,
        total_users: 0
    });
    const [overdueList, setOverdueList] = useState([]);
    const [pendingLoans, setPendingLoans] = useState([]);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            const userData = await AsyncStorage.getItem('userData');
            if (userData) setUser(JSON.parse(userData));

            const [statsResult, pendingResult] = await Promise.all([
                loanService.getStats(),
                loanService.getPendingLoans()
            ]);

            if (statsResult.status === 'ok') {
                setStats(statsResult.stats);
                setOverdueList(statsResult.overdue_list || []);
            }
            if (pendingResult.status === 'ok') {
                setPendingLoans(pendingResult.loans || []);
            }
        } catch (error) {
            console.error('Dashboard loadData error:', JSON.stringify(error));
            Alert.alert('Error de conexión', error.msg || 'No se pudieron cargar los datos. Verifica tu conexión.');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    const handleAction = async () => {
        const { loanId, action } = confirmModal;
        setConfirmModal(m => ({ ...m, visible: false }));
        setActionLoading(true);
        try {
            const result = action === 'approve'
                ? await loanService.approveLoan(loanId)
                : await loanService.rejectLoan(loanId);
            if (result.status === 'ok') {
                showToast(
                    'success',
                    action === 'approve' ? '¡Crédito Aprobado!' : 'Crédito Rechazado',
                    result.msg
                );
                loadData();
            }
        } catch (error) {
            showToast('error', 'Error', error.msg || 'No se pudo procesar la acción');
        } finally {
            setActionLoading(false);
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

    const sendEmail = (email) => {
        Linking.openURL(`mailto:${email}?subject=Recordatorio de Pago - LendApp`);
    };

    const sendWhatsApp = (phone, amount) => {
        let msg = `Hola, este es un recordatorio de LendApp. Tienes un pago pendiente por ${formatCOP(amount)}.`;
        let url = `whatsapp://send?text=${msg}&phone=+57${phone}`;
        Linking.openURL(url).catch(() => Alert.alert('Error', 'No se pudo abrir WhatsApp'));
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
            <View style={styles.topHeader}>
                {/* Avatar + Nombre */}
                <TouchableOpacity style={styles.headerProfile} onPress={() => navigation.navigate('Profile')}>
                    <View style={styles.headerAvatar}>
                        <Text style={styles.headerAvatarText}>
                            {user?.name?.charAt(0).toUpperCase() || 'A'}
                        </Text>
                    </View>
                    <View>
                        <Text style={styles.greeting}>Panel Administrador</Text>
                        <Text style={styles.date}>{new Date().toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'short' })}</Text>
                    </View>
                </TouchableOpacity>

                {/* Acciones rápidas */}
                <View style={{ flexDirection: 'row', gap: 10 }}>
                    <TouchableOpacity onPress={() => navigation.navigate('AdminLoans')} style={styles.headerActionBtn}>
                        <BarChart3 size={18} color={Colors.primary} />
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
                {/* Profit Card */}
                <View style={styles.profitHeaderCard}>
                    <Text style={styles.profitLabel}>Ganancia Neta Estimada</Text>
                    <Text style={styles.profitValue}>{formatCOPShort(stats.total_profit)}</Text>
                    <View style={styles.growthBadge}>
                        <ArrowUpRight size={14} color="#FFF" />
                        <Text style={styles.growthText}>{stats.growth_percentage}% crec.</Text>
                    </View>
                </View>

                {/* Pending Approvals Section */}
                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <Clock size={20} color={Colors.info} />
                        <Text style={[styles.sectionTitle, { color: Colors.info, marginLeft: 8 }]}>
                            Por Aprobar {pendingLoans.length > 0 ? `(${pendingLoans.length})` : ''}
                        </Text>
                    </View>

                    {pendingLoans.length > 0 ? (
                        pendingLoans.map((loan) => (
                            <View key={loan.id} style={styles.pendingListCard}>
                                <TouchableOpacity
                                    style={styles.pendingInfo}
                                    onPress={() => navigation.navigate('LoanDetails', { loanId: loan.id })}
                                >
                                    <Text style={styles.pendingName}>{loan.user?.name || 'Usuario'}</Text>
                                    <Text style={styles.pendingAmount}>{formatCOP(loan.amount)}</Text>
                                    <Text style={styles.pendingSub}>{loan.installments_count} cuotas</Text>
                                </TouchableOpacity>
                                <View style={styles.pendingActions}>
                                    <TouchableOpacity
                                        style={[styles.circleActionBtn, { backgroundColor: '#4CAF50' }]}
                                        onPress={() => setConfirmModal({ visible: true, loanId: loan.id, action: 'approve', userName: loan.user?.name || 'este usuario' })}
                                        disabled={Boolean(actionLoading)}
                                    >
                                        <Check size={20} color="#FFF" />
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={[styles.circleActionBtn, { backgroundColor: '#F44336' }]}
                                        onPress={() => setConfirmModal({ visible: true, loanId: loan.id, action: 'reject', userName: loan.user?.name || 'este usuario' })}
                                        disabled={Boolean(actionLoading)}
                                    >
                                        <X size={20} color="#FFF" />
                                    </TouchableOpacity>
                                </View>
                            </View>
                        ))
                    ) : (
                        <View style={styles.emptyPending}>
                            <Check size={24} color={Colors.grey} />
                            <Text style={styles.emptyText}>No hay créditos pendientes por ahora</Text>
                        </View>
                    )}
                </View>

                {/* Overdue Section */}
                {overdueList.length > 0 && (
                    <View style={styles.section}>
                        <View style={styles.sectionHeader}>
                            <ShieldAlert size={20} color={Colors.error} />
                            <Text style={[styles.sectionTitle, { color: Colors.error, marginLeft: 8 }]}>Cartera en Mora</Text>
                        </View>
                        {overdueList.map((item) => (
                            <View key={item.id} style={styles.overdueItem}>
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.borrowerName}>{item.user_name}</Text>
                                    <Text style={styles.overdueText}>{formatCOP(item.overdue_amount)} vencidos</Text>
                                </View>
                                <View style={styles.contactActions}>
                                    <TouchableOpacity onPress={() => sendWhatsApp(item.user_phone, item.overdue_amount)} style={[styles.contactBtn, { backgroundColor: '#25D366' }]}>
                                        <MessageCircle size={16} color="#FFF" />
                                    </TouchableOpacity>
                                    <TouchableOpacity onPress={() => sendEmail(item.user_email)} style={[styles.contactBtn, { backgroundColor: Colors.error }]}>
                                        <Mail size={16} color="#FFF" />
                                    </TouchableOpacity>
                                </View>
                            </View>
                        ))}
                    </View>
                )}

                {/* Global Summary */}
                <Text style={styles.sectionTitle}>Resumen Financiero</Text>
                <View style={styles.statsGrid}>
                    <StatCard title="Cartera Activa" value={formatCOPShort(stats.active_portfolio)} icon={<Wallet color="#FFF" size={18} />} color="#2196F3" fullWidth />
                    <StatCard title="Recaudo Esperado" value={formatCOPShort(stats.expected_income)} icon={<BarChart3 color="#FFF" size={18} />} color="#9C27B0" />
                    <StatCard title="Créditos Mes" value={stats.credits_this_month} icon={<TrendingUp color="#FFF" size={18} />} color="#4CAF50" />
                </View>

                <View style={{ height: 40 }} />
            </ScrollView>

            <ConfirmModal
                visible={confirmModal.visible && confirmModal.action === 'approve'}
                title="¿Aprobar Crédito?"
                message={`Aprobarás el crédito de ${confirmModal.userName}. Se generará su plan de pagos.`}
                confirmText="Sí, Aprobar"
                variant="success"
                loading={actionLoading}
                onConfirm={handleAction}
                onCancel={() => setConfirmModal(m => ({ ...m, visible: false }))}
            />
            <ConfirmModal
                visible={confirmModal.visible && confirmModal.action === 'reject'}
                title="¿Rechazar Solicitud?"
                message={`Rechazarás el crédito de ${confirmModal.userName}. Esta acción no se puede deshacer.`}
                confirmText="Rechazar"
                variant="danger"
                loading={actionLoading}
                onConfirm={handleAction}
                onCancel={() => setConfirmModal(m => ({ ...m, visible: false }))}
            />
        </SafeAreaView>
    );
}

function StatCard({ title, value, icon, color, fullWidth }) {
    return (
        <View style={[styles.statCard, fullWidth && styles.fullWidthStat]}>
            <View style={[styles.statIcon, { backgroundColor: color }]}>{icon}</View>
            <View>
                <Text style={styles.statTitle}>{title}</Text>
                <Text style={styles.statValue}>{value}</Text>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.background },
    loaderContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    topHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, backgroundColor: Colors.white, borderBottomLeftRadius: 25, borderBottomRightRadius: 25, elevation: 3 },
    greeting: { fontSize: 20, fontWeight: '900', color: Colors.primary },
    date: { fontSize: 12, color: Colors.grey, textTransform: 'capitalize' },
    logoutBtn: { padding: 8, borderRadius: 10, backgroundColor: Colors.background },
    headerActionBtn: { padding: 8, borderRadius: 10, backgroundColor: Colors.background },
    headerProfile: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    headerAvatar: {
        width: 42, height: 42, borderRadius: 21,
        backgroundColor: Colors.primary,
        justifyContent: 'center', alignItems: 'center',
        borderWidth: 2, borderColor: Colors.primaryLight,
    },
    headerAvatarText: { color: '#fff', fontWeight: '900', fontSize: 17 },
    scroll: { padding: 20 },
    profitHeaderCard: { backgroundColor: Colors.primary, borderRadius: 20, padding: 25, marginBottom: 25 },
    profitLabel: { color: Colors.primaryLight, fontSize: 12, fontWeight: 'bold', textTransform: 'uppercase' },
    profitValue: { color: Colors.white, fontSize: 32, fontWeight: '900', marginVertical: 8 },
    growthBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.15)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 10, alignSelf: 'flex-start' },
    growthText: { color: Colors.white, fontSize: 11, fontWeight: 'bold' },
    section: { marginBottom: 25 },
    sectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
    sectionTitle: { fontSize: 16, fontWeight: '800', color: Colors.text },
    horizontalScroll: { marginHorizontal: -20, paddingHorizontal: 20 },
    pendingListCard: {
        backgroundColor: Colors.white,
        borderRadius: 15,
        padding: 15,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 10,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
    },
    pendingInfo: { flex: 1 },
    pendingName: { fontSize: 16, fontWeight: 'bold', color: '#333' },
    pendingAmount: { fontSize: 18, fontWeight: '900', color: Colors.primary, marginVertical: 2 },
    pendingSub: { fontSize: 12, color: Colors.grey },
    pendingActions: { flexDirection: 'row' },
    circleActionBtn: {
        width: 42,
        height: 42,
        borderRadius: 21,
        justifyContent: 'center',
        alignItems: 'center',
        marginLeft: 10,
    },
    emptyPending: {
        backgroundColor: Colors.white,
        borderRadius: 15,
        padding: 30,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: '#e0e0e0',
        borderStyle: 'dashed',
    },
    emptyText: {
        color: Colors.grey,
        marginTop: 10,
        fontSize: 14,
        fontWeight: '600',
    },
    overdueItem: { backgroundColor: '#FFF8F8', borderRadius: 15, padding: 15, flexDirection: 'row', alignItems: 'center', marginBottom: 10, borderLeftWidth: 4, borderLeftColor: Colors.error },
    borrowerName: { fontSize: 14, fontWeight: 'bold', color: '#333' },
    overdueText: { fontSize: 13, color: Colors.error, fontWeight: 'bold' },
    contactActions: { flexDirection: 'row' },
    contactBtn: { width: 32, height: 32, borderRadius: 16, justifyContent: 'center', alignItems: 'center', marginLeft: 8 },
    statsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
    statCard: { backgroundColor: Colors.white, width: (width - 55) / 2, borderRadius: 15, padding: 15, flexDirection: 'row', alignItems: 'center', marginBottom: 15 },
    fullWidthStat: { width: '100%' },
    statIcon: { width: 34, height: 34, borderRadius: 10, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
    statTitle: { fontSize: 11, color: Colors.grey, fontWeight: 'bold' },
    statValue: { fontSize: 15, fontWeight: '900', color: '#333' }
});
