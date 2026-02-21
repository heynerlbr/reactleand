/**
 * Utilidad de formato de moneda colombiana (COP – Peso colombiano)
 * Formato: $ 1.234.567
 * - Símbolo: $
 * - Separador de miles: punto (.)
 * - Sin decimales
 */

/**
 * Formatea un valor numérico como pesos colombianos.
 * Ejemplo: formatCOP(1234567.5)  → "$ 1.234.568"
 *
 * @param {number|string} value - Valor a formatear
 * @returns {string} Valor formateado en COP
 */
export const formatCOP = (value) => {
    const num = parseFloat(value) || 0;
    // Redondeamos al peso más cercano (sin decimales)
    const rounded = Math.round(num);
    // Separamos con puntos cada 3 dígitos
    const formatted = rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return `$ ${formatted}`;
};

/**
 * Formatea abreviando montos grandes:
 * - Menor a 1M → "$ 999.999"
 * - 1M – 999M  → "$ 1,5M"
 * - 1B+         → "$ 1,0B"
 *
 * @param {number|string} value
 * @returns {string}
 */
export const formatCOPShort = (value) => {
    const num = parseFloat(value) || 0;
    if (num >= 1_000_000_000) {
        return `$ ${(num / 1_000_000_000).toFixed(1).replace('.', ',')}B`;
    }
    if (num >= 1_000_000) {
        return `$ ${(num / 1_000_000).toFixed(1).replace('.', ',')}M`;
    }
    return formatCOP(num);
};

export default formatCOP;
