import React, { useState } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '../theme/colors';
import { User, Mail, Lock, Smartphone, ChevronLeft } from 'lucide-react-native';
import { authService } from '../api/services';

export default function RegisterScreen({ navigation }) {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [phone, setPhone] = useState('');
    const [password, setPassword] = useState('');
    const [identificacion, setIdentificacion] = useState('');
    const [loading, setLoading] = useState(false);

    const handleRegister = async () => {
        if (!name || !email || !password || !phone || !identificacion) {
            Alert.alert('Error', 'Todos los campos son obligatorios');
            return;
        }

        setLoading(true);
        try {
            const result = await authService.register({
                name,
                email,
                password,
                celular: phone,
                identificacion
            });

            if (result.status === 'ok') {
                Alert.alert('Éxito', 'Cuenta creada correctamente. Ahora puedes iniciar sesión.', [
                    { text: 'OK', onPress: () => navigation.navigate('Login') }
                ]);
            } else {
                Alert.alert('Error', result.msg || 'No se pudo crear la cuenta');
            }
        } catch (error) {
            console.error(error);
            Alert.alert('Error', error.msg || 'Error de conexión');
        } finally {
            setLoading(false);
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView contentContainerStyle={styles.scroll}>
                <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
                    <ChevronLeft size={30} color={Colors.primary} />
                </TouchableOpacity>

                <View style={styles.header}>
                    <Text style={styles.title}>Crear Cuenta</Text>
                    <Text style={styles.subtitle}>Únete a la red de préstamos más confiable</Text>
                </View>

                <View style={styles.form}>
                    <InputItem icon={<User size={20} color={Colors.grey} />} placeholder="Nombre completo" value={name} onChangeText={setName} editable={Boolean(!loading)} />
                    <InputItem icon={<User size={20} color={Colors.grey} />} placeholder="Identificación / Cédula" value={identificacion} onChangeText={setIdentificacion} keyboardType="numeric" editable={Boolean(!loading)} />
                    <InputItem icon={<Mail size={20} color={Colors.grey} />} placeholder="Correo electrónico" value={email} onChangeText={setEmail} keyboardType="email-address" editable={Boolean(!loading)} />
                    <InputItem icon={<Smartphone size={20} color={Colors.grey} />} placeholder="Celular" value={phone} onChangeText={setPhone} keyboardType="phone-pad" editable={Boolean(!loading)} />
                    <InputItem icon={<Lock size={20} color={Colors.grey} />} placeholder="Contraseña" value={password} onChangeText={setPassword} secureTextEntry={true} editable={Boolean(!loading)} />

                    <TouchableOpacity
                        style={[styles.registerButton, loading ? { opacity: 0.7 } : null]}
                        onPress={handleRegister}
                        disabled={loading}
                    >
                        {loading ? <ActivityIndicator color={Colors.white} /> : <Text style={styles.registerButtonText}>Registrarme</Text>}
                    </TouchableOpacity>
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}

function InputItem({ icon, ...props }) {
    return (
        <View style={styles.inputContainer}>
            <View style={styles.inputIcon}>{icon}</View>
            <TextInput style={styles.input} {...props} />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    scroll: {
        padding: 30,
    },
    backButton: {
        marginBottom: 20,
    },
    header: {
        marginBottom: 40,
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
    },
    inputIcon: {
        marginRight: 15,
    },
    input: {
        flex: 1,
        fontSize: 16,
    },
    registerButton: {
        backgroundColor: Colors.primary,
        height: 60,
        borderRadius: 15,
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 20,
    },
    registerButtonText: {
        color: Colors.white,
        fontSize: 18,
        fontWeight: '800',
    },
});
