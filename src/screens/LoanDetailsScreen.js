import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, ActivityIndicator, Alert, Dimensions, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '../theme/colors';
import { ChevronLeft, CreditCard, Calendar, CheckCircle, Clock, ArrowRight, Wallet, Info, Check, X, User } from 'lucide-react-native';
import { loanService } from '../api/services';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ConfirmModal from '../components/ConfirmModal';
import { showToast } from '../components/Toast';
import { formatCOP } from '../utils/currency';

const { width } = Dimensions.get('window');

export default function LoanDetailsScreen({ route, navigation }) {
    const { loanId } = route.params;
    const [loan, setLoan] = useState(null);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [isAdmin, setIsAdmin] = useState(false);
    // Estado para los modales de confirmación
    const [modal, setModal] = useState({ visible: false, type: null });

    const showModal = (type) => setModal({ visible: true, type });
    const hideModal = () => setModal({ visible: false, type: null });

    const fetchLoanDetails = async () => {
        try {
            const userData = await AsyncStorage.getItem('userData');
            let adminFlag = false;

            if (userData) {
                const parsedUser = JSON.parse(userData);
                const roles = parsedUser.roles || [];
                adminFlag = roles.some(r =>
                    r.name === 'admin' || r.name === 'Admin' ||
                    r.name === 'proveedor' || r.name === 'Lender'
                ) ||
                    parsedUser.email?.includes('admin') ||
                    parsedUser.name?.toLowerCase().includes('admin');
                setIsAdmin(adminFlag);
            }

            // Usamos getAllLoans (admin) o getMyLoans (usuario) — ambos existen en producción
            const result = adminFlag
                ? await loanService.getAllLoans()
                : await loanService.getMyLoans();

            if (result.status === 'ok') {
                const found = result.loans?.find(l => l.id === loanId);
                setLoan(found || null);
            }
        } catch (error) {
            console.error('LoanDetails error:', JSON.stringify(error));
            Alert.alert('Error', error.msg || 'No se pudieron cargar los detalles');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        fetchLoanDetails();
    }, [loanId]);

    const onRefresh = () => {
        setRefreshing(true);
        fetchLoanDetails();
    };

    const handleAdminAction = async (action) => {
        hideModal();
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
                setTimeout(() => navigation.goBack(), 1200);
            }
        } catch (error) {
            showToast('error', 'Error', error.msg || 'No se pudo procesar la acción');
        } finally {
            setActionLoading(false);
        }
    };

    const handlePayInstallment = async () => {
        hideModal();
        const nextInstallment = loan.installments?.find(i => i.status === 'pending');
        if (!nextInstallment) return;
        setActionLoading(true);
        try {
            const result = await loanService.payInstallment(loanId);
            if (result.status === 'ok') {
                showToast('success', '¡Cuota Pagada!', `Cuota #${nextInstallment.installment_number} registrada con éxito`);
                fetchLoanDetails();
            }
        } catch (error) {
            showToast('error', 'Error de Pago', error.msg || 'No se pudo procesar el pago');
        } finally {
            setActionLoading(false);
        }
    };

    const handlePayFull = async () => {
        hideModal();
        setActionLoading(true);
        try {
            const result = await loanService.payFull(loanId);
            if (result.status === 'ok') {
                showToast('success', '¡Préstamo Liquidado!', 'Todas las cuotas han sido pagadas');
                fetchLoanDetails();
            }
        } catch (error) {
            showToast('error', 'Error', error.msg || 'No se pudo procesar el pago total');
        } finally {
            setActionLoading(false);
        }
    };

    if (loading) return (
        <View style={styles.loaderContainer}>
            <ActivityIndicator size="large" color={Colors.primary} />
        </View>
    );

    if (!loan) return (
        <SafeAreaView style={styles.container}>
            <Text style={{ textAlign: 'center', marginTop: 20 }}>No se encontró el préstamo</Text>
        </SafeAreaView>
    );

    const pendingInstallments = loan.installments?.filter(i => i.status === 'pending') || [];
    const nextInstallment = pendingInstallments.length > 0 ? pendingInstallments[0] : null;

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <ChevronLeft color={Colors.primary} size={28} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Gestión de Préstamo</Text>
                <View style={{ width: 40 }} />
            </View>

            <ScrollView
                contentContainerStyle={styles.scrollContent}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
            >
                {/* User Info for Admin */}
                {isAdmin && (
                    <View style={styles.userInfoCard}>
                        <User size={24} color={Colors.primary} />
                        <View style={{ marginLeft: 15 }}>
                            <Text style={styles.userName}>{loan.user?.name}</Text>
                            <Text style={styles.userEmail}>{loan.user?.email}</Text>
                        </View>
                    </View>
                )}

                {/* Loan Summary Card */}
                <View style={styles.summaryCard}>
                    <View style={styles.summaryRow}>
                        <View>
                            <Text style={styles.summaryLabel}>Total a Pagar</Text>
                            <Text style={styles.summaryValue}>{formatCOP(loan.total_to_pay)}</Text>
                        </View>
                        <View style={[styles.statusBadge, styles[loan.status]]}>
                            <Text style={styles.statusText}>{loan.status.toUpperCase()}</Text>
                        </View>
                    </View>
                    <View style={styles.divider} />
                    <View style={styles.statsRow}>
                        <View style={styles.statItem}>
                            <Text style={styles.statLabel}>Monto Base</Text>
                            <Text style={styles.statValue}>{formatCOP(loan.amount)}</Text>
                        </View>
                        <View style={styles.statItem}>
                            <Text style={styles.statLabel}>Cuotas</Text>
                            <Text style={styles.statValue}>{loan.installments_count}</Text>
                        </View>
                    </View>
                </View>

                {/* Admin Specific Actions */}
                {isAdmin && loan.status === 'pending' && (
                    <View style={styles.adminActionContainer}>
                        <TouchableOpacity
                            style={[styles.approveBtn, actionLoading && styles.disabledButton]}
                            onPress={() => showModal('approve')}
                            disabled={actionLoading}
                        >
                            <Check color={Colors.white} size={20} />
                            <Text style={styles.approveBtnText}>APROBAR CRÉDITO</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[styles.rejectBtn, actionLoading && styles.disabledButton]}
                            onPress={() => showModal('reject')}
                            disabled={actionLoading}
                        >
                            <X color={Colors.white} size={20} />
                            <Text style={styles.rejectBtnText}>RECHAZAR CRÉDITO</Text>
                        </TouchableOpacity>
                    </View>
                )}

                {/* User Payments Section */}
                {!isAdmin && loan.status === 'approved' && (
                    <View style={styles.actionContainer}>
                        <TouchableOpacity
                            style={[styles.payButton, actionLoading && styles.disabledButton]}
                            onPress={() => showModal('pay')}
                            disabled={actionLoading || !nextInstallment}
                        >
                            <CreditCard color={Colors.white} size={20} />
                            <Text style={styles.payButtonText}>Pagar Próxima Cuota</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[styles.payFullButton, actionLoading && styles.disabledButton]}
                            onPress={() => showModal('payFull')}
                            disabled={actionLoading}
                        >
                            <Wallet color={Colors.primary} size={20} />
                            <Text style={styles.payFullButtonText}>Liquidar Préstamo Completo</Text>
                        </TouchableOpacity>
                    </View>
                )}

                {/* Info Message for Users */}
                {!isAdmin && loan.status === 'pending' && (
                    <View style={styles.infoBox}>
                        <Info size={20} color={Colors.primary} />
                        <Text style={styles.infoText}>Este préstamo está pendiente de aprobación. Podrás realizar pagos una vez sea aprobado.</Text>
                    </View>
                )}

                {/* Installments List */}
                <Text style={styles.sectionTitle}>Plan de Pagos Detallado</Text>
                {loan.installments?.map((item) => (
                    <View key={item.id} style={styles.installmentCard}>
                        <View style={styles.installmentLeft}>
                            <View style={[styles.numberCircle, item.status === 'paid' ? styles.paidCircle : styles.pendingCircle]}>
                                <Text style={styles.numberText}>{item.installment_number}</Text>
                            </View>
                            <View style={styles.installmentInfo}>
                                <Text style={styles.installmentAmount}>{formatCOP(item.amount)}</Text>
                                <Text style={styles.installmentDate}>Vence: {new Date(item.due_date).toLocaleDateString()}</Text>
                            </View>
                        </View>
                        <View style={styles.installmentRight}>
                            {item.status === 'paid' ? (
                                <View style={styles.paidBadge}>
                                    <CheckCircle size={14} color="#059669" />
                                    <Text style={styles.paidText}>Pagado</Text>
                                </View>
                            ) : (
                                <View style={styles.pendingBadge}>
                                    <Clock size={14} color="#D97706" />
                                    <Text style={styles.pendingText}>Pendiente</Text>
                                </View>
                            )}
                        </View>
                    </View>
                ))}
            </ScrollView>

            {/* Modales de confirmación */}
            <ConfirmModal
                visible={modal.visible && modal.type === 'approve'}
                title="¿Aprobar Crédito?"
                message={`Vas a aprobar el crédito de ${loan.user?.name}. Se generará el plan de pagos.`}
                confirmText="Sí, Aprobar"
                variant="success"
                loading={actionLoading}
                onConfirm={() => handleAdminAction('approve')}
                onCancel={hideModal}
            />
            <ConfirmModal
                visible={modal.visible && modal.type === 'reject'}
                title="¿Rechazar Crédito?"
                message={`Rechazarás la solicitud de ${loan.user?.name}. Esta acción no se puede deshacer.`}
                confirmText="Rechazar"
                variant="danger"
                loading={actionLoading}
                onConfirm={() => handleAdminAction('reject')}
                onCancel={hideModal}
            />
            <ConfirmModal
                visible={modal.visible && modal.type === 'pay'}
                title="¿Pagar Cuota?"
                message={`Cuota #${nextInstallment?.installment_number || ''} por ${formatCOP(nextInstallment?.amount || 0)}`}
                confirmText="Pagar Ahora"
                variant="info"
                loading={actionLoading}
                onConfirm={handlePayInstallment}
                onCancel={hideModal}
            />
            <ConfirmModal
                visible={modal.visible && modal.type === 'payFull'}
                title="¿Liquidar Préstamo?"
                message="Pagarás la totalidad del saldo pendiente incluyendo intereses. Esta acción no se puede deshacer."
                confirmText="Liquidar Todo"
                variant="warning"
                loading={actionLoading}
                onConfirm={handlePayFull}
                onCancel={hideModal}
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.background },
    loaderContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 15, backgroundColor: Colors.white },
    headerTitle: { fontSize: 18, fontWeight: 'bold', color: Colors.text },
    backButton: { padding: 5 },
    scrollContent: { padding: 20 },
    userInfoCard: { backgroundColor: Colors.white, borderRadius: 15, padding: 15, flexDirection: 'row', alignItems: 'center', marginBottom: 20, borderWidth: 1, borderColor: '#eee' },
    userName: { fontSize: 16, fontWeight: 'bold', color: Colors.text },
    userEmail: { fontSize: 13, color: Colors.textLight },
    summaryCard: { backgroundColor: Colors.primary, borderRadius: 20, padding: 25, marginBottom: 20, elevation: 8 },
    summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    summaryLabel: { color: 'rgba(255, 255, 255, 0.8)', fontSize: 14, marginBottom: 5 },
    summaryValue: { color: Colors.white, fontSize: 28, fontWeight: '900' },
    statusBadge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10, backgroundColor: 'rgba(255, 255, 255, 0.2)' },
    statusText: { color: Colors.white, fontSize: 12, fontWeight: 'bold' },
    divider: { height: 1, backgroundColor: 'rgba(255, 255, 255, 0.2)', marginVertical: 20 },
    statsRow: { flexDirection: 'row', justifyContent: 'space-between' },
    statItem: { flex: 1 },
    statLabel: { color: 'rgba(255, 255, 255, 0.8)', fontSize: 12, marginBottom: 5 },
    statValue: { color: Colors.white, fontSize: 16, fontWeight: 'bold' },
    adminActionContainer: { marginBottom: 25 },
    approveBtn: { backgroundColor: '#4CAF50', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 16, borderRadius: 15, marginBottom: 12 },
    approveBtnText: { color: Colors.white, fontSize: 16, fontWeight: 'bold', marginLeft: 10 },
    rejectBtn: { backgroundColor: '#F44336', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 16, borderRadius: 15 },
    rejectBtnText: { color: Colors.white, fontSize: 16, fontWeight: 'bold', marginLeft: 10 },
    actionContainer: { marginBottom: 25 },
    payButton: { backgroundColor: Colors.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 16, borderRadius: 15, marginBottom: 12 },
    payButtonText: { color: Colors.white, fontSize: 16, fontWeight: 'bold', marginLeft: 10 },
    payFullButton: { backgroundColor: Colors.white, borderWidth: 1, borderColor: Colors.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 16, borderRadius: 15 },
    payFullButtonText: { color: Colors.primary, fontSize: 16, fontWeight: 'bold', marginLeft: 10 },
    disabledButton: { opacity: 0.6 },
    sectionTitle: { fontSize: 18, fontWeight: 'bold', color: Colors.text, marginBottom: 15 },
    installmentCard: { backgroundColor: Colors.white, borderRadius: 15, padding: 15, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, borderWidth: 1, borderColor: '#f0f0f0' },
    installmentLeft: { flexDirection: 'row', alignItems: 'center' },
    numberCircle: { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center', marginRight: 15 },
    paidCircle: { backgroundColor: '#ecfdf5' },
    pendingCircle: { backgroundColor: '#fffbeb' },
    numberText: { fontWeight: 'bold', fontSize: 14 },
    installmentInfo: { justifyContent: 'center' },
    installmentAmount: { fontSize: 16, fontWeight: 'bold', color: Colors.text },
    installmentDate: { fontSize: 12, color: Colors.textLight, marginTop: 2 },
    paidBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#ecfdf5', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
    paidText: { color: '#059669', fontSize: 11, fontWeight: 'bold', marginLeft: 4 },
    pendingBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fffbeb', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
    pendingText: { color: '#D97706', fontSize: 11, fontWeight: 'bold', marginLeft: 4 },
    infoBox: { flexDirection: 'row', backgroundColor: '#ebf5ff', padding: 15, borderRadius: 12, alignItems: 'center', marginBottom: 25, borderWidth: 1, borderColor: '#bfdbfe' },
    infoText: { color: '#1e40af', fontSize: 14, marginLeft: 10, flex: 1 },
    pending: { backgroundColor: 'rgba(255, 255, 255, 0.2)' },
    approved: { backgroundColor: '#4CAF50' },
    rejected: { backgroundColor: '#F44336' },
    paid: { backgroundColor: '#2196F3' },
});
