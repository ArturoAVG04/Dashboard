// Login con Google (Firebase Auth). Solo entran los correos de CORREOS_PERMITIDOS.
// Las reglas de Firestore (firestore.rules) piden lo mismo, así que saltarse esta pantalla no da acceso a los datos.
import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signInWithRedirect, getRedirectResult, signOut }
    from "https://www.gstatic.com/firebasejs/10.9.0/firebase-auth.js";
import { app } from '../config/firebase-config.js';

// Si alguien más debe entrar, agrega su correo aquí Y en firestore.rules
export const CORREOS_PERMITIDOS = ['artron.yeah@gmail.com'];

const auth = getAuth(app);
auth.languageCode = 'es';
const proveedor = new GoogleAuthProvider();
proveedor.setCustomParameters({ prompt: 'select_account' });

const permitido = (user) => !!user && user.emailVerified && CORREOS_PERMITIDOS.includes((user.email || '').toLowerCase());

// cb(user | null, motivo) — motivo: 'no-permitido' cuando entra un correo que no está en la lista
export function escucharSesion(cb) {
    getRedirectResult(auth).catch((e) => console.warn('Login por redirección:', e?.code));
    return onAuthStateChanged(auth, async (user) => {
        if (user && !permitido(user)) {
            await signOut(auth);
            cb(null, 'no-permitido');
            return;
        }
        cb(user, null);
    });
}

export async function entrarConGoogle() {
    try {
        return await signInWithPopup(auth, proveedor);
    } catch (e) {
        // Si el navegador bloquea la ventana (PWA instalada, iPhone), se usa redirección
        if (['auth/popup-blocked', 'auth/operation-not-supported-in-this-environment', 'auth/cancelled-popup-request'].includes(e?.code)) {
            await signInWithRedirect(auth, proveedor);
            return;
        }
        if (e?.code === 'auth/popup-closed-by-user') return;
        throw e;
    }
}

export function cerrarSesion() {
    return signOut(auth);
}
