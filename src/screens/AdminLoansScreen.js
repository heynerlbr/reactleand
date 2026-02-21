import React, { useState, useEffect, useCallback } from 'react';
import {
    StyleSheet, Text, View, ScrollView, TouchableOpacity,
    ActivityIndicator, Alert, TextInput, FlatList, Dimensions
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '../theme/colors';
import {
    ChevronLeft, Search, Filter, User, DollarSign,
    Calendar, ChevronRight, CheckCircle, Clock, XCircle, CreditCard
} from 'lucide-react-native';
import { loanService } from '../api/services';
import { formatCOP, formatCOPShort } from '../utils/currency';
import { showToast } from '../components/Toast';

const { width } = Dimensions.get('window');

const STATUS_FILTERS = [
    { key: 'all', label: 'Todos', color: '#6B7280' },
    { key: 'pending', label: 'Pendientes', color: '#D97706' },
    { key: 'approved', label: 'Aprobados', color: '#059669' },
    { key: 'paid', label: 'Pagados', color: '#2563EB' },
    { key: 'rejected', label: 'Rechazados', color: '#DC2626' },
];

const STATUS_META = {
    pending: { label: 'Pendiente', color: '#D97706', bg: '#FEF3C7', Icon: Clock },
    approved: { label: 'Aprobado', color: '#059669', bg: '#D1FAE5', Icon: CheckCircle },
    paid: { label: 'Pagado', color: '#2563EB', bg: '#DBEAFE', Icon: CreditCard },
    rejected: { label: 'Rechazado', color: '#DC2626', bg: '#FEE2E2', Icon: XCircle },
};

export default function AdminLoansScreen({ navigation }) {
    const [loans, setLoans] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [activeFilter, setFilter] = useState('all');
    const [searchTimeout, setTO] = useState(null);

    const fetchLoans = useCallback(async (status, q) => {
        setLoading(true);
        try {
            const result = await loanService.getAllLoans({
                status: status !== 'all' ? status : undefined,
                search: q || undefined,
            });
            if (result.status === 'ok') setLoans(result.loans || []);
        } catch (err) {
            showToast('error', 'Error', err.msg || 'No se pudieron cargar los créditos');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { fetchLoans(activeFilter, search); }, [activeFilter]);

    // Debounce search
    const handleSearch = (text) => {
        setSearch(text);
        if (searchTimeout) clearTimeout(searchTimeout);
        const t = setTimeout(() => fetchLoans(activeFilter, text), 600);
        setTO(t);
    };

    const getLoanMeta = (status) => STATUS_META[status] || STATUS_META.pending;

    // Group by user for the summary panel
    const userSummary = loans.reduce((acc, loan) => {
        const uid = loan.user?.id;
        if (!uid) return acc;
        if (!acc[uid]) acc[uid] = { user: loan.user, total: 0, count: 0 };
        acc[uid].total += parseFloat(loan.total_to_pay || 0);
        acc[uid].count += 1;
        return acc;
    }, {});

    return (
        <SafeAreaView style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <ChevronLeft color={Colors.primary} size={26} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Gestión de Créditos</Text>
                <Text style={styles.headerCount}>{loans.length}</Text>
            </View>

            {/* Search Bar */}
            <View style={styles.searchContainer}>
                <Search size={18} color={Colors.grey} style={styles.searchIcon} />
                <TextInput
                    style={styles.searchInput}
                    placeholder="Buscar por nombre o correo…"
                    placeholderTextColor={Colors.grey}
                    value={search}
                    onChangeText={handleSearch}
                    autoCorrect={false}
                    autoCapitalize="none"
                />
                {search.length > 0 && (
                    <TouchableOpacity onPress={() => { setSearch(''); fetchLoans(activeFilter, ''); }}>
                        <XCircle size={18} color={Colors.grey} />
                    </TouchableOpacity>
                )}
            </View>

            {/* Filter Tabs */}
            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.filterScroll}
                contentContainerStyle={styles.filterContent}
            >
                {STATUS_FILTERS.map(f => {
                    const isActive = activeFilter === f.key;
                    return (
                        <TouchableOpacity
                            key={f.key}
                            style={[styles.filterChip, isActive && { backgroundColor: f.color }]}
                            onPress={() => setFilter(f.key)}
                        >
                            <Text style={[styles.filterLabel, isActive && styles.filterLabelActive]}>
                                {f.label}
                            </Text>
                        </TouchableOpacity>
                    );
                })}
            </ScrollView>

            {/* User Summary Strip (only on 'all' filter) */}
            {activeFilter === 'all' && Object.values(userSummary).length > 0 && (
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={styles.summaryStrip}
                    contentContainerStyle={{ paddingHorizontal: 16 }}
                >
                    {Object.values(userSummary).map((s) => (
                        <TouchableOpacity
                            key={s.user.id}
                            style={styles.userChip}
                            onPress={() => handleSearch(s.user.name)}
                        >
                            <View style={styles.userAvatar}>
                                <Text style={styles.userAvatarText}>
                                    {s.user.name?.charAt(0).toUpperCase()}
                                </Text>
                            </View>
                            <View>
                                <Text style={styles.userChipName} numberOfLines={1}>{s.user.name}</Text>
                                <Text style={styles.userChipSub}>{s.count} créd. · {formatCOPShort(s.total)}</Text>
                            </View>
                        </TouchableOpacity>
                    ))}
                </ScrollView>
            )}

            {/* Lista de préstamos */}
            {loading ? (
                <View style={styles.center}>
                    <ActivityIndicator size="large" color={Colors.primary} />
                    <Text style={styles.loadingText}>Cargando créditos…</Text>
                </View>
            ) : loans.length === 0 ? (
                <View style={styles.center}>
                    <Filter size={48} color={Colors.grey} />
                    <Text style={styles.emptyTitle}>Sin resultados</Text>
                    <Text style={styles.emptyText}>Prueba cambiando el filtro o la búsqueda</Text>
                </View>
            ) : (
                <FlatList
                    data={loans}
                    keyExtractor={(item) => String(item.id)}
                    contentContainerStyle={styles.listContent}
                    ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
                    renderItem={({ item }) => {
                        const meta = getLoanMeta(item.status);
                        const StatusIcon = meta.Icon;
                        const paid = item.installments?.filter(i => i.status === 'paid').length || 0;
                        const total = item.installments_count || 0;
                        const progress = total > 0 ? (paid / total) : 0;

                        return (
                            <TouchableOpacity
                                style={styles.loanCard}
                                onPress={() => navigation.navigate('LoanDetails', { loanId: item.id })}
                                activeOpacity={0.85}
                            >
                                {/* Status strip on left */}
                                <View style={[styles.statusStrip, { backgroundColor: meta.color }]} />

                                <View style={styles.cardBody}>
                                    {/* Top Row */}
                                    <View style={styles.cardTop}>
                                        <View style={styles.userInfo}>
                                            <View style={[styles.avatar, { backgroundColor: meta.bg }]}>
                                                <Text style={[styles.avatarText, { color: meta.color }]}>
                                                    {item.user?.name?.charAt(0).toUpperCase()}
                                                </Text>
                                            </View>
                                            <View style={{ flex: 1 }}>
                                                <Text style={styles.userName} numberOfLines={1}>
                                                    {item.user?.name || 'Sin nombre'}
                                                </Text>
                                                <Text style={styles.userEmail} numberOfLines={1}>
                                                    {item.user?.email}
                                                </Text>
                                            </View>
                                        </View>
                                        <View style={[styles.statusBadge, { backgroundColor: meta.bg }]}>
                                            <StatusIcon size={12} color={meta.color} />
                                            <Text style={[styles.statusText, { color: meta.color }]}>
                                                {meta.label}
                                            </Text>
                                        </View>
                                    </View>

                                    {/* Amount */}
                                    <View style={styles.amountRow}>
                                        <Text style={styles.amountLabel}>Total a pagar</Text>
                                        <Text style={styles.amountValue}>
                                            {formatCOP(item.total_to_pay)}
                                        </Text>
                                    </View>

                                    {/* Progress bar */}
                                    <View style={styles.progressRow}>
                                        <Text style={styles.progressLabel}>
                                            {paid}/{total} cuotas pagadas
                                        </Text>
                                        <Text style={styles.progressPct}>
                                            {Math.round(progress * 100)}%
                                        </Text>
                                    </View>
                                    <View style={styles.progressBg}>
                                        <View style={[styles.progressFill, {
                                            width: `${Math.round(progress * 100)}%`,
                                            backgroundColor: meta.color
                                        }]} />
                                    </View>

                                    {/* Footer */}
                                    <View style={styles.cardFooter}>
                                        <View style={styles.footerItem}>
                                            <DollarSign size={13} color={Colors.grey} />
                                            <Text style={styles.footerText}>
                                                {formatCOP(item.amount)}
                                            </Text>
                                        </View>
                                        <View style={styles.footerItem}>
                                            <Calendar size={13} color={Colors.grey} />
                                            <Text style={styles.footerText}>
                                                {new Date(item.created_at).toLocaleDateString()}
                                            </Text>
                                        </View>
                                        <ChevronRight size={18} color={Colors.grey} />
                                    </View>
                                </View>
                            </TouchableOpacity>
                        );
                    }}
                />
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F8FAFC' },
    header: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        paddingHorizontal: 16, paddingVertical: 12,
        backgroundColor: Colors.white,
        borderBottomWidth: 1, borderBottomColor: '#F0F0F0',
    },
    backBtn: { padding: 4 },
    headerTitle: { fontSize: 18, fontWeight: '800', color: Colors.text },
    headerCount: {
        backgroundColor: Colors.primary, color: Colors.white,
        fontSize: 12, fontWeight: 'bold',
        paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10,
        overflow: 'hidden',
    },
    searchContainer: {
        flexDirection: 'row', alignItems: 'center',
        margin: 16, paddingHorizontal: 14, paddingVertical: 10,
        backgroundColor: Colors.white, borderRadius: 14,
        borderWidth: 1, borderColor: '#E5E7EB',
    },
    searchIcon: { marginRight: 10 },
    searchInput: { flex: 1, fontSize: 14, color: Colors.text },
    filterScroll: { maxHeight: 46 },
    filterContent: { paddingHorizontal: 16, gap: 8, alignItems: 'center' },
    filterChip: {
        paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20,
        backgroundColor: '#F3F4F6', borderWidth: 1, borderColor: '#E5E7EB',
    },
    filterLabel: { fontSize: 13, fontWeight: '600', color: '#6B7280' },
    filterLabelActive: { color: Colors.white },
    // User summary strip
    summaryStrip: { maxHeight: 72, marginTop: 10 },
    userChip: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: Colors.white, borderRadius: 12,
        paddingVertical: 8, paddingHorizontal: 12,
        marginRight: 10, borderWidth: 1, borderColor: '#E5E7EB',
    },
    userAvatar: {
        width: 32, height: 32, borderRadius: 16,
        backgroundColor: Colors.primaryLight,
        justifyContent: 'center', alignItems: 'center', marginRight: 8,
    },
    userAvatarText: { color: Colors.primary, fontWeight: 'bold', fontSize: 14 },
    userChipName: { fontSize: 13, fontWeight: '700', color: Colors.text, maxWidth: 110 },
    userChipSub: { fontSize: 11, color: Colors.grey },
    // List
    listContent: { padding: 16, paddingBottom: 30 },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 30 },
    loadingText: { marginTop: 12, color: Colors.grey, fontSize: 14 },
    emptyTitle: { fontSize: 17, fontWeight: '700', color: Colors.text, marginTop: 14 },
    emptyText: { fontSize: 13, color: Colors.grey, marginTop: 6, textAlign: 'center' },
    // Card
    loanCard: {
        flexDirection: 'row', backgroundColor: Colors.white,
        borderRadius: 16, overflow: 'hidden',
        elevation: 2,
        shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08, shadowRadius: 6,
    },
    statusStrip: { width: 5 },
    cardBody: { flex: 1, padding: 14 },
    cardTop: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 10 },
    userInfo: { flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: 8 },
    avatar: {
        width: 38, height: 38, borderRadius: 19,
        justifyContent: 'center', alignItems: 'center', marginRight: 10,
    },
    avatarText: { fontWeight: '800', fontSize: 16 },
    userName: { fontSize: 15, fontWeight: '700', color: Colors.text },
    userEmail: { fontSize: 11, color: Colors.grey, marginTop: 1 },
    statusBadge: {
        flexDirection: 'row', alignItems: 'center',
        paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8,
    },
    statusText: { fontSize: 11, fontWeight: '700', marginLeft: 4 },
    amountRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
    amountLabel: { fontSize: 12, color: Colors.grey },
    amountValue: { fontSize: 16, fontWeight: '900', color: Colors.text },
    progressRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
    progressLabel: { fontSize: 11, color: Colors.grey },
    progressPct: { fontSize: 11, fontWeight: '700', color: Colors.text },
    progressBg: { height: 5, backgroundColor: '#F3F4F6', borderRadius: 4, marginBottom: 10 },
    progressFill: { height: 5, borderRadius: 4 },
    cardFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    footerItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    footerText: { fontSize: 11, color: Colors.grey, marginLeft: 3 },
});
