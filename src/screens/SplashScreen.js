import React, { useEffect, useRef } from 'react';
import {
    View, Text, Image, StyleSheet, Animated,
    Dimensions, StatusBar
} from 'react-native';
import { Colors } from '../theme/colors';

const { width, height } = Dimensions.get('window');

export default function SplashScreen({ navigation }) {
    const logoScale = useRef(new Animated.Value(0.25)).current;
    const logoOpacity = useRef(new Animated.Value(0)).current;
    const textOpacity = useRef(new Animated.Value(0)).current;
    const cardOpacity = useRef(new Animated.Value(0)).current;
    const barWidth = useRef(new Animated.Value(0)).current;
    const screenOpacity = useRef(new Animated.Value(1)).current;

    useEffect(() => {
        // 1. Logo entra con spring
        Animated.parallel([
            Animated.spring(logoScale, {
                toValue: 1,
                damping: 12,
                stiffness: 90,
                useNativeDriver: true,
            }),
            Animated.timing(logoOpacity, {
                toValue: 1,
                duration: 500,
                useNativeDriver: true,
            }),
        ]).start(() => {
            // 2. Card + texto aparecen
            Animated.parallel([
                Animated.timing(cardOpacity, {
                    toValue: 1,
                    duration: 400,
                    useNativeDriver: true,
                }),
                Animated.timing(textOpacity, {
                    toValue: 1,
                    duration: 400,
                    useNativeDriver: true,
                }),
            ]).start(() => {
                // 3. Barra de progreso
                Animated.timing(barWidth, {
                    toValue: width * 0.52,
                    duration: 1800,
                    useNativeDriver: false,
                }).start(() => {
                    // 4. Fade out total → Login
                    Animated.timing(screenOpacity, {
                        toValue: 0,
                        duration: 400,
                        useNativeDriver: true,
                    }).start(() => navigation.replace('Login'));
                });
            });
        });
    }, []);

    return (
        <Animated.View style={[styles.container, { opacity: screenOpacity }]}>
            <StatusBar backgroundColor={Colors.background} barStyle="dark-content" />

            {/* Manchas de color tipo Login */}
            <View style={styles.blob1} />
            <View style={styles.blob2} />

            {/* ── Logo con sombra tipo tarjeta del Login ── */}
            <Animated.View style={[
                styles.logoCard,
                { transform: [{ scale: logoScale }], opacity: logoOpacity }
            ]}>
                <Image
                    source={require('../../assets/splash-icon.png')}
                    style={styles.logo}
                    resizeMode="contain"
                />
            </Animated.View>

            {/* ── Textos ── */}
            <Animated.View style={[styles.textBlock, { opacity: textOpacity }]}>
                <Text style={styles.appName}>LendApp</Text>
                <Text style={styles.slogan}>Tu crédito rápido y seguro</Text>
            </Animated.View>

            {/* ── Barra de carga (igual que el botón del Login) ── */}
            <Animated.View style={[styles.barTrack, { opacity: cardOpacity }]}>
                <Animated.View style={[styles.barFill, { width: barWidth }]} />
            </Animated.View>

            {/* ── Footer ── */}
            <Animated.Text style={[styles.footer, { opacity: textOpacity }]}>
                © 2025 LendApp · Premium Financial Solutions
            </Animated.Text>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    /*  Fondo igual al Login: Colors.background = #F1F8E9  */
    container: {
        flex: 1,
        backgroundColor: Colors.background,
        alignItems: 'center',
        justifyContent: 'center',
    },

    /* Manchas decorativas verdes suaves (misma paleta) */
    blob1: {
        position: 'absolute',
        width: 320,
        height: 320,
        borderRadius: 160,
        backgroundColor: Colors.primaryLight,   // #C8E6C9
        opacity: 0.45,
        top: -80,
        right: -80,
    },
    blob2: {
        position: 'absolute',
        width: 220,
        height: 220,
        borderRadius: 110,
        backgroundColor: Colors.primaryLight,
        opacity: 0.30,
        bottom: 40,
        left: -60,
    },

    /* Tarjeta del logo: idéntica al logoContainer del Login */
    logoCard: {
        width: 170,
        height: 170,
        borderRadius: 85,
        backgroundColor: Colors.white,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 28,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.12,
        shadowRadius: 14,
        elevation: 8,
    },
    logo: {
        width: 148,
        height: 148,
        borderRadius: 74,
    },

    /* Textos: mismo estilo que title / subtitle del Login */
    textBlock: { alignItems: 'center', marginBottom: 40 },
    appName: {
        fontSize: 36,
        fontWeight: '900',
        color: Colors.primary,       // #2E7D32
        letterSpacing: 1,
    },
    slogan: {
        fontSize: 15,
        color: Colors.textLight,     // #616161
        marginTop: 6,
        fontWeight: '500',
    },

    /* Barra: mismo color y radio que el botón del Login */
    barTrack: {
        width: width * 0.52,
        height: 5,
        backgroundColor: Colors.primaryLight,   // #C8E6C9
        borderRadius: 10,
        overflow: 'hidden',
        marginBottom: 50,
    },
    barFill: {
        height: '100%',
        backgroundColor: Colors.primary,        // #2E7D32
        borderRadius: 10,
    },

    /* Footer */
    footer: {
        position: 'absolute',
        bottom: 28,
        fontSize: 11,
        color: Colors.grey,
        fontWeight: '500',
        letterSpacing: 0.5,
    },
});
