// Convierte los errores técnicos (de Supabase, de la red o del código) en mensajes
// en español que la persona pueda entender. El error original se sigue registrando
// en la consola desde cada lugar que lo captura.

const REDES = /failed to fetch|networkerror|network request failed|load failed|fetch failed/i

const MENSAJES_AUTH = [
  [/invalid login credentials/i, 'El correo o la contraseña no son correctos.'],
  [/email not confirmed/i, 'Todavía no confirmaste tu correo. Revisá tu bandeja de entrada.'],
  [/user already registered|already been registered/i, 'Ya existe una cuenta con ese correo.'],
  [/password should be at least|weak password|password is too short/i, 'La contraseña es muy corta o muy débil. Usá al menos 6 caracteres.'],
  [/unable to validate email|invalid format|email address .* is invalid/i, 'El correo no es válido.'],
  [/rate limit|too many requests|security purposes/i, 'Hiciste muchos intentos seguidos. Esperá un momento y probá de nuevo.'],
  [/signups? not allowed|signup is disabled/i, 'El registro de cuentas nuevas está deshabilitado.'],
  [/jwt expired|invalid jwt|refresh token/i, 'Tu sesión venció. Volvé a iniciar sesión.'],
]

const MENSAJES_BD = {
  '23505': 'Ya existe un registro igual.',
  '23514': 'Alguno de los datos no es válido. Revisá el monto y el texto.',
  '23502': 'Falta completar un dato obligatorio.',
  '23503': 'Ese registro depende de otro que ya no existe.',
  '22003': 'El monto es demasiado grande.',
  '22001': 'Alguno de los textos es demasiado largo.',
  '22P02': 'Alguno de los datos tiene un formato inválido.',
  '42501': 'No tenés permiso para hacer esto. Probá cerrar sesión y volver a entrar.',
  PGRST301: 'Tu sesión venció. Volvé a iniciar sesión.',
  PGRST116: 'No se encontró el registro. Puede que ya se haya eliminado.',
}

export function mensajeDeError(error, porDefecto = 'Ocurrió un error. Probá de nuevo.') {
  if (!error) return porDefecto

  const texto = typeof error === 'string' ? error : (error.message ?? '')

  if (error instanceof TypeError || REDES.test(texto)) {
    return 'No hay conexión con el servidor. Revisá tu internet y probá de nuevo.'
  }

  if (error.status === 429) return MENSAJES_AUTH[5][1]

  for (const [patron, mensaje] of MENSAJES_AUTH) {
    if (patron.test(texto)) return mensaje
  }

  if (error.code && MENSAJES_BD[error.code]) return MENSAJES_BD[error.code]
  if (/row-level security|violates row/i.test(texto)) return MENSAJES_BD['42501']

  // Errores de Supabase que no conocemos: no se muestra el texto técnico en inglés.
  const esDeSupabase = error.code || error.status || error.details !== undefined || /^Auth/.test(error.name ?? '')
  if (esDeSupabase) return porDefecto

  // Errores que lanza el propio código (ya vienen en español, como "No se encontró la cuota.").
  return texto || porDefecto
}
