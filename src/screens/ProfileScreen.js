import React, { useState, useEffect } from 'react';
import {
    StyleSheet, Text, View, ScrollView, TouchableOpacity,
    Alert, Switch, Dimensions, ActivityIndicator
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
    User, Mail, Phone, Shield, CreditCard, Calculator,
    Bell, HelpCircle, LogOut, ChevronRight, Lock,
    FileText, Star, Info, Settings, CheckCircle
} from 'lucide-react-native';
import { Colors } from '../theme/colors';
import { loanService } from '../api/services';
import { authService } from '../api/services';
import { formatCOP } from '../utils/currency';
import { showToast } from '../components/Toast';

const { width } = Dimensions.get('window');

const ROLE_LABEL = {
    admin: 'Administrador',
    Admin: 'Administrador',
    proveedor: 'Prestamista',
    Lender: 'Prestamista',
    user: 'Cliente',
};

export default function ProfileScreen({ navigation }) {
    const [user, setUser] = useState(null);
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [isAdmin, setIsAdmin] = useState(false);
    const [notificationsOn, setNotificationsOn] = useState(true);

    useEffect(() => {
        loadProfile();
    }, []);

    const loadProfile = async () => {
        try {
            const raw = await AsyncStorage.getItem('userData');
            if (raw) {
                const parsed = JSON.parse(raw);
                setUser(parsed);
                const roles = parsed.roles || [];
                const admin = roles.some(r =>
                    r.name === 'admin' || r.name === 'Admin' ||
                    r.name === 'proveedor' || r.name === 'Lender'
                ) || parsed.email?.includes('admin') || parsed.name?.toLowerCase().includes('admin');
                setIsAdmin(admin);

                // Cargamos estadísticas
                if (admin) {
                    const s = await loanService.getStats();
                    if (s.status === 'ok') setStats(s);
                } else {
                    const s = await loanService.getMyLoans();
                    if (s.status === 'ok') {
                        const loans = s.loans || [];
                        const active = loans.filter(l => l.status === 'approved').length;
                        const total = loans.reduce((a, l) => a + parseFloat(l.amount || 0), 0);
                        setStats({ loanCount: loans.length, active, total });
                    }
                }
            }
        } catch (e) {
            console.error('Profile load error:', e);
        } finally {
            setLoading(false);
        }
    };

    const handleLogout = async () => {
        Alert.alert(
            'Cerrar sesión',
            '¿Estás seguro de que deseas salir?',
            [
                { text: 'Cancelar', style: 'cancel' },
                {
                    text: 'Salir',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await authService.logout();
                        } catch (_) { }
                        await AsyncStorage.multiRemove(['token', 'userData']);
                        navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
                    },
                },
            ]
        );
    };

    const getInitials = (name = '') =>
        name.split(' ').slice(0, 2).map(w => w[0]?.toUpperCase()).join('');

    const getRoleLabel = (roles = []) => {
        for (const r of roles) {
            if (ROLE_LABEL[r.name]) return ROLE_LABEL[r.name];
        }
        return 'Cliente';
    };

    if (loading) return (
        <View style={styles.loader}>
            <ActivityIndicator size="large" color={Colors.primary} />
        </View>
    );

    /* ─── Secciones del menú ─── */
    const menuSections = [
        {
            title: 'Mi Cuenta',
            items: [
                {
                    icon: <User size={20} color="#6366F1" />,
                    bg: '#EEF2FF',
                    label: 'Información personal',
                    sub: 'Nombre, teléfono y correo',
                    onPress: () => showToast('info', 'Próximamente', 'Edición de perfil en desarrollo'),
                },
                {
                    icon: <Lock size={20} color="#8B5CF6" />,
                    bg: '#F5F3FF',
                    label: 'Cambiar contraseña',
                    sub: 'Actualiza tu clave de acceso',
                    onPress: () => showToast('info', 'Próximamente', ''),
                },
            ],
        },
        {
            title: 'Finanzas',
            items: [
                {
                    icon: <CreditCard size={20} color="#059669" />,
                    bg: '#ECFDF5',
                    label: isAdmin ? 'Gestión de Créditos' : 'Mis Créditos',
                    sub: isAdmin ? 'Ver y administrar todos los préstamos' : 'Historial y estado de tus préstamos',
                    onPress: () => isAdmin
                        ? navigation.navigate('AdminLoans')
                        : navigation.navigate(isAdmin ? 'Dashboard' : 'UserDashboard'),
                },
                {
                    icon: <Calculator size={20} color="#0284C7" />,
                    bg: '#E0F2FE',
                    label: 'Simulador de Crédito',
                    sub: 'Calcula cuotas e intereses',
                    onPress: () => navigation.navigate('Calculator'),
                },
            ],
        },
        {
            title: 'Preferencias',
            items: [
                {
                    icon: <Bell size={20} color="#D97706" />,
                    bg: '#FFFBEB',
                    label: 'Notificaciones',
                    sub: notificationsOn ? 'Activadas' : 'Desactivadas',
                    rightElement: (
                        <Switch
                            value={notificationsOn}
                            onValueChange={setNotificationsOn}
                            trackColor={{ false: '#D1D5DB', true: Colors.primary }}
                            thumbColor="#fff"
                        />
                    ),
                },
                {
                    icon: <Shield size={20} color="#10B981" />,
                    bg: '#ECFDF5',
                    label: 'Privacidad y seguridad',
                    sub: 'Gestiona tus permisos',
                    onPress: () => showToast('info', 'Próximamente', ''),
                },
            ],
        },
        {
            title: 'Soporte',
            items: [
                {
                    icon: <HelpCircle size={20} color="#7C3AED" />,
                    bg: '#EDE9FE',
                    label: 'Centro de ayuda',
                    sub: 'Preguntas frecuentes y tutoriales',
                    onPress: () => showToast('info', 'Próximamente', ''),
                },
                {
                    icon: <FileText size={20} color="#0369A1" />,
                    bg: '#E0F2FE',
                    label: 'Términos y condiciones',
                    sub: 'Lee nuestras políticas',
                    onPress: () => showToast('info', 'Próximamente', ''),
                },
                {
                    icon: <Info size={20} color="#64748B" />,
                    bg: '#F1F5F9',
                    label: 'Versión de la App',
                    sub: 'LendApp v1.0.0',
                    onPress: null,
                },
            ],
        },
    ];

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView showsVerticalScrollIndicator={false}>

                {/* ── Header ── */}
                <View style={styles.header}>
                    <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
                        <ChevronRight size={22} color="#fff" style={{ transform: [{ rotate: '180deg' }] }} />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Mi Perfil</Text>
                    <TouchableOpacity style={styles.settingsBtn}>
                        <Settings size={20} color="#fff" />
                    </TouchableOpacity>
                </View>

                {/* ── Avatar Card ── */}
                <View style={styles.avatarSection}>
                    <View style={styles.avatarRing}>
                        <View style={styles.avatar}>
                            <Text style={styles.avatarText}>{getInitials(user?.name)}</Text>
                        </View>
                    </View>
                    <Text style={styles.userName}>{user?.name || 'Usuario'}</Text>
                    <View style={styles.roleBadge}>
                        <Shield size={12} color={Colors.primary} />
                        <Text style={styles.roleText}>{getRoleLabel(user?.roles || [])}</Text>
                    </View>

                    {/* Info Row */}
                    <View style={styles.infoRow}>
                        <View style={styles.infoItem}>
                            <Mail size={14} color={Colors.grey} />
                            <Text style={styles.infoText} numberOfLines={1}>{user?.email}</Text>
                        </View>
                        {user?.phone ? (
                            <View style={styles.infoItem}>
                                <Phone size={14} color={Colors.grey} />
                                <Text style={styles.infoText}>{user.phone}</Text>
                            </View>
                        ) : null}
                    </View>
                </View>

                {/* ── Stats Cards ── */}
                {stats && (
                    <View style={styles.statsRow}>
                        {isAdmin ? (
                            <>
                                <StatCard
                                    value={stats.credits_this_month ?? '—'}
                                    label="Créditos (mes)"
                                    color="#6366F1"
                                />
                                <StatCard
                                    value={formatCOP(stats.total_profit ?? 0)}
                                    label="Ganancia Est."
                                    color="#059669"
                                    small
                                />
                                <StatCard
                                    value={stats.overdue_count ?? '—'}
                                    label="En mora"
                                    color="#DC2626"
                                />
                            </>
                        ) : (
                            <>
                                <StatCard value={stats.loanCount} label="Créditos" color="#6366F1" />
                                <StatCard value={stats.active} label="Activos" color="#059669" />
                                <StatCard value={formatCOP(stats.total)} label="Total" color="#0284C7" small />
                            </>
                        )}
                    </View>
                )}

                {/* ── Menú de opciones ── */}
                <View style={styles.menuContainer}>
                    {menuSections.map((section) => (
                        <View key={section.title} style={styles.section}>
                            <Text style={styles.sectionTitle}>{section.title}</Text>
                            <View style={styles.sectionCard}>
                                {section.items.map((item, idx) => (
                                    <MenuItem
                                        key={idx}
                                        icon={item.icon}
                                        bg={item.bg}
                                        label={item.label}
                                        sub={item.sub}
                                        onPress={item.onPress}
                                        rightElement={item.rightElement}
                                        isLast={idx === section.items.length - 1}
                                    />
                                ))}
                            </View>
                        </View>
                    ))}

                    {/* ── Cerrar Sesión ── */}
                    <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
                        <View style={[styles.iconBox, { backgroundColor: '#FEE2E2' }]}>
                            <LogOut size={20} color="#DC2626" />
                        </View>
                        <Text style={styles.logoutText}>Cerrar Sesión</Text>
                    </TouchableOpacity>

                    <View style={{ height: 40 }} />
                </View>

            </ScrollView>
        </SafeAreaView>
    );
}

/* ─── Sub-componentes ─── */

function MenuItem({ icon, bg, label, sub, onPress, rightElement, isLast }) {
    return (
        <TouchableOpacity
            style={[styles.menuItem, !isLast && styles.menuItemBorder]}
            onPress={onPress || undefined}
            activeOpacity={onPress ? 0.7 : 1}
        >
            <View style={[styles.iconBox, { backgroundColor: bg }]}>
                {icon}
            </View>
            <View style={styles.menuItemText}>
                <Text style={styles.menuLabel}>{label}</Text>
                {sub ? <Text style={styles.menuSub}>{sub}</Text> : null}
            </View>
            {rightElement
                ? rightElement
                : onPress
                    ? <ChevronRight size={18} color="#CBD5E1" />
                    : null
            }
        </TouchableOpacity>
    );
}

function StatCard({ value, label, color, small }) {
    return (
        <View style={styles.statCard}>
            <Text
                style={[styles.statValue, { color }, small && { fontSize: 13 }]}
                numberOfLines={1}
                adjustsFontSizeToFit
            >
                {value}
            </Text>
            <Text style={styles.statLabel}>{label}</Text>
        </View>
    );
}

/* ─── Estilos ─── */
const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F8FAFC' },
    loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },

    /* Header */
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: Colors.primary,
        paddingHorizontal: 20,
        paddingVertical: 16,
    },
    backBtn: { padding: 4 },
    settingsBtn: { padding: 4 },
    headerTitle: { fontSize: 18, fontWeight: '800', color: '#fff' },

    /* Avatar Section */
    avatarSection: {
        alignItems: 'center',
        backgroundColor: Colors.primary,
        paddingBottom: 32,
        paddingTop: 4,
        borderBottomLeftRadius: 32,
        borderBottomRightRadius: 32,
    },
    avatarRing: {
        width: 92,
        height: 92,
        borderRadius: 46,
        borderWidth: 3,
        borderColor: 'rgba(255,255,255,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 12,
    },
    avatar: {
        width: 82,
        height: 82,
        borderRadius: 41,
        backgroundColor: 'rgba(255,255,255,0.2)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatarText: {
        fontSize: 30,
        fontWeight: '900',
        color: '#fff',
        letterSpacing: 1,
    },
    userName: {
        fontSize: 22,
        fontWeight: '900',
        color: '#fff',
        marginBottom: 6,
    },
    roleBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.2)',
        paddingHorizontal: 12,
        paddingVertical: 4,
        borderRadius: 20,
        gap: 5,
        marginBottom: 14,
    },
    roleText: { fontSize: 12, fontWeight: '700', color: '#fff' },
    infoRow: {
        flexDirection: 'row',
        gap: 16,
        flexWrap: 'wrap',
        justifyContent: 'center',
        paddingHorizontal: 20,
    },
    infoItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        backgroundColor: 'rgba(255,255,255,0.15)',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 20,
    },
    infoText: { fontSize: 12, color: 'rgba(255,255,255,0.9)', maxWidth: 160 },

    /* Stats */
    statsRow: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        backgroundColor: '#fff',
        marginHorizontal: 20,
        borderRadius: 20,
        padding: 16,
        marginTop: -20,
        elevation: 8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.10,
        shadowRadius: 12,
    },
    statCard: { alignItems: 'center', flex: 1 },
    statValue: { fontSize: 17, fontWeight: '900', marginBottom: 2 },
    statLabel: { fontSize: 11, color: '#94A3B8', fontWeight: '600' },

    /* Menu */
    menuContainer: { paddingHorizontal: 20, paddingTop: 24 },
    section: { marginBottom: 20 },
    sectionTitle: {
        fontSize: 12,
        fontWeight: '800',
        color: '#94A3B8',
        textTransform: 'uppercase',
        letterSpacing: 1,
        marginBottom: 8,
        marginLeft: 4,
    },
    sectionCard: {
        backgroundColor: '#fff',
        borderRadius: 18,
        overflow: 'hidden',
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
    },
    menuItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 14,
    },
    menuItemBorder: {
        borderBottomWidth: 1,
        borderBottomColor: '#F1F5F9',
    },
    iconBox: {
        width: 40,
        height: 40,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 14,
    },
    menuItemText: { flex: 1 },
    menuLabel: { fontSize: 15, fontWeight: '700', color: '#1E293B' },
    menuSub: { fontSize: 12, color: '#94A3B8', marginTop: 1 },

    /* Logout */
    logoutBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fff',
        borderRadius: 18,
        padding: 16,
        marginTop: 4,
        elevation: 2,
        shadowColor: '#DC2626',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 8,
    },
    logoutText: {
        fontSize: 15,
        fontWeight: '800',
        color: '#DC2626',
        marginLeft: 14,
    },
});
