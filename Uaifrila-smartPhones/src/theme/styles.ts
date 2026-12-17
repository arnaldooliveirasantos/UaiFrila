// Estilos do app = espelho do uaifrila.styles.ts do frontend.
// makeStyles(isDark) mantido por compatibilidade; telas novas usam
// useTheme().styles / useUaiFrilaStyles().
import { criarStyles, AppStyles } from './uaifrila.styles';
export const makeStyles = (isDark: boolean): AppStyles => criarStyles(isDark);
export type { AppStyles };
