import React, { useState } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform, Alert, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '../theme/colors';
import { LogIn, Mail, Lock } from 'lucide-react-native';
import { authService } from '../api/services';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function LoginScreen({ navigation }) {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);

    const handleLogin = async () => {
        if (!email || !password) {
            Alert.alert('Error', 'Por favor llena todos los campos');
            return;
        }

        setLoading(true);
        try {
            const result = await authService.login(email, password);
            console.log('Login Result:', JSON.stringify(result));

            if (result.status === 'ok') {
                await AsyncStorage.setItem('userToken', result.token);
                await AsyncStorage.setItem('userData', JSON.stringify(result.user));

                // Extraemos user y roles del resultado
                const user = result.user || {};
                const roles = user.roles || [];

                const isAdmin = roles.some(r =>
                    r.name === 'admin' ||
                    r.name === 'proveedor' ||
                    r.name === 'Admin' ||
                    r.name === 'Lender'
                ) ||
                    user.email?.includes('admin') ||
                    user.name?.toLowerCase().includes('admin');

                console.log('Es Admin:', isAdmin, '| Roles:', roles.map(r => r.name));

                if (isAdmin) {
                    navigation.replace('Dashboard');
                } else {
                    navigation.replace('UserDashboard');
                }
            } else {
                Alert.alert('Error', result.msg || 'Credenciales inválidas');
            }
        } catch (error) {
            console.error('Login error:', JSON.stringify(error));
            Alert.alert('Error de conexión', error.msg || 'No se pudo conectar con el servidor');
        } finally {
            setLoading(false);
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                style={styles.flex}
            >
                <View style={styles.header}>
                    <View style={styles.logoContainer}>
                        <LogIn size={50} color={Colors.primary} />
                    </View>
                    <Text style={styles.title}>LendApp</Text>
                    <Text style={styles.subtitle}>Tu crédito rápido y seguro</Text>
                </View>

                <View style={styles.form}>
                    <View style={styles.inputContainer}>
                        <Mail size={20} color={Colors.grey} style={styles.inputIcon} />
                        <TextInput
                            style={styles.input}
                            placeholder="Correo electrónico"
                            value={email}
                            onChangeText={setEmail}
                            keyboardType="email-address"
                            autoCapitalize="none"
                            editable={!loading}
                        />
                    </View>

                    <View style={styles.inputContainer}>
                        <Lock size={20} color={Colors.grey} style={styles.inputIcon} />
                        <TextInput
                            style={styles.input}
                            placeholder="Contraseña"
                            value={password}
                            onChangeText={setPassword}
                            secureTextEntry={true}
                            editable={!loading}
                        />
                    </View>

                    <TouchableOpacity
                        style={styles.forgotButton}
                        onPress={() => navigation.navigate('ForgotPassword')}
                        disabled={!!loading}
                    >
                        <Text style={styles.forgotText}>¿Olvidaste tu contraseña?</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.loginButton, loading ? styles.disabledButton : null]}
                        onPress={handleLogin}
                        disabled={!!loading}
                    >
                        {loading ? <ActivityIndicator color={Colors.white} /> : <Text style={styles.loginButtonText}>Ingresar</Text>}
                    </TouchableOpacity>

                    <View style={styles.footer}>
                        <Text style={styles.footerText}>¿No tienes una cuenta? </Text>
                        <TouchableOpacity onPress={() => navigation.navigate('Register')} disabled={!!loading}>
                            <Text style={styles.registerText}>Regístrate</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    flex: {
        flex: 1,
        padding: 30,
        justifyContent: 'center',
    },
    header: {
        alignItems: 'center',
        marginBottom: 50,
    },
    logoContainer: {
        width: 100,
        height: 100,
        borderRadius: 50,
        backgroundColor: Colors.white,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 10,
        elevation: 5,
    },
    title: {
        fontSize: 32,
        fontWeight: '900',
        color: Colors.primary,
    },
    subtitle: {
        fontSize: 16,
        color: Colors.textLight,
        marginTop: 5,
    },
    form: {
        width: '100%',
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.white,
        borderRadius: 15,
        marginBottom: 20,
        paddingHorizontal: 15,
        height: 60,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 5,
        elevation: 2,
    },
    inputIcon: {
        marginRight: 15,
    },
    input: {
        flex: 1,
        fontSize: 16,
        color: '#333',
    },
    forgotButton: {
        alignSelf: 'flex-end',
        marginBottom: 30,
    },
    forgotText: {
        color: Colors.primary,
        fontWeight: '600',
    },
    loginButton: {
        backgroundColor: Colors.primary,
        height: 60,
        borderRadius: 15,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: Colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 10,
        elevation: 5,
    },
    disabledButton: {
        opacity: 0.7,
    },
    loginButtonText: {
        color: Colors.white,
        fontSize: 18,
        fontWeight: '800',
    },
    footer: {
        flexDirection: 'row',
        justifyContent: 'center',
        marginTop: 30,
    },
    footerText: {
        color: Colors.textLight,
    },
    registerText: {
        color: Colors.primary,
        fontWeight: 'bold',
    },
});
