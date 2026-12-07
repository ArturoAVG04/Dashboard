// Candado con huella (WebAuthn, sensor del celular). Es un candado local de comodidad:
// la protección real de los datos es el login de Google + firestore.rules.
const CLAVE_CRED = 'dashHuellaId';
const CLAVE_DESBLOQUEO = 'dashDesbloqueadoDia';
const CLAVE_NO_PREGUNTAR = 'dashHuellaNoPreguntar';

const leer = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const guardar = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} };

const hoy = () => {
    const d = new Date();
    return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
};
const aleatorio = (n) => crypto.getRandomValues(new Uint8Array(n));
const aB64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const deB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

// Una vez desbloqueado, queda abierto el resto del día (hasta las 12 de la noche)
export const desbloqueadoHoy = () => leer(CLAVE_DESBLOQUEO) === hoy();
export const marcarDesbloqueado = () => guardar(CLAVE_DESBLOQUEO, hoy());
export const tieneHuella = () => !!leer(CLAVE_CRED);
export const noPreguntar = () => leer(CLAVE_NO_PREGUNTAR) === '1';
export const marcarNoPreguntar = () => guardar(CLAVE_NO_PREGUNTAR, '1');

export async function huellaDisponible() {
    try {
        return !!window.PublicKeyCredential &&
            await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
    } catch { return false; }
}

export async function activarHuella(correo) {
    const cred = await navigator.credentials.create({
        publicKey: {
            challenge: aleatorio(32),
            rp: { name: 'La Barra' },
            user: { id: aleatorio(16), name: correo, displayName: 'La Barra' },
            pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
            authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' },
            timeout: 60000,
        },
    });
    guardar(CLAVE_CRED, aB64(cred.rawId));
    return true;
}

export async function pedirHuella() {
    const id = leer(CLAVE_CRED);
    if (!id) return false;
    const r = await navigator.credentials.get({
        publicKey: {
            challenge: aleatorio(32),
            allowCredentials: [{ type: 'public-key', id: deB64(id), transports: ['internal'] }],
            userVerification: 'required',
            timeout: 60000,
        },
    });
    return !!r;
}

export function quitarHuella() {
    guardar(CLAVE_CRED, null);
    guardar(CLAVE_NO_PREGUNTAR, null);
}
