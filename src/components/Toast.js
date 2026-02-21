import Toast from 'react-native-toast-message';

const toastConfig = {
    // Sobreescribimos los tipos por defecto – pero usamos los de la librería
};

/**
 * showToast – wrapper simple sobre react-native-toast-message
 *
 * @param {'success'|'error'|'info'} type
 * @param {string} title
 * @param {string} [subtitle]
 */
export const showToast = (type, title, subtitle) => {
    Toast.show({
        type,
        text1: title,
        text2: subtitle,
        position: 'top',
        visibilityTime: 3500,
        topOffset: 58,
    });
};

export { toastConfig };
export default Toast;
