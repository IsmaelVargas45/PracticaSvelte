# Gestor de gastos

Aplicación web para llevar las finanzas personales. Cada persona crea su cuenta y anota sus **sueldos, ingresos extra, gastos, ahorros, servicios y cuotas**. La app calcula cuánto entró, cuánto salió y cuánto queda cada mes, y lo muestra en tarjetas y gráficas.

## Para quién es

- Personas que cobran un sueldo mensual y quieren saber cuánto les queda.
- Quienes pagan en cuotas o tienen servicios fijos y no quieren perder el hilo.
- Quienes están empezando a ahorrar y quieren ver cuánto juntan cada mes.

## Qué hace

- **Resumen del mes:** ingresos, gastos, ahorros y cuánto te queda (o "Te pasaste"), más el gasto por categoría en una gráfica de dona.
- **Gráfica del año:** los 12 meses con ingresos, gastos y ahorro, en **líneas o en barras** (se recuerda la última elección).
- **Movimientos:** formularios para anotar gastos, ingresos extra (aguinaldo, bono, extra), ahorros y el sueldo del mes.
- **Historial:** todos los movimientos con filtros por mes, tipo y categoría, orden por fecha o por precio, paginación, y edición o eliminación.
- **Cuotas y servicios:** se cuentan solos cada mes, con número de cuota, pausa, reactivación y baja sin perder el historial.
- **Cuentas de usuario:** registro e inicio de sesión. Cada persona ve únicamente sus propios datos.
- **Adaptable:** funciona en celular y en computadora, con modo claro y oscuro.
- **Validaciones y errores claros:** los formularios validan los datos y los errores se muestran en español.

## Tecnologías

| Tecnología | Para qué se usa |
| --- | --- |
| [Svelte 5](https://svelte.dev) | Interfaz y reactividad (`$state`, `$derived`, `$props`, `$effect`) |
| [Vite](https://vite.dev) | Servidor de desarrollo y empaquetado |
| [Supabase](https://supabase.com) | Base de datos PostgreSQL e inicio de sesión |
| [Chart.js](https://www.chartjs.org) | Gráficas del mes y del año |
| CSS propio | Estilos por componente, con variables de color globales |

## Requisitos

- Node.js `20.19` o superior (o `22.12` o superior).
- Un proyecto de Supabase (el plan gratuito alcanza).

## Instalación

1. Instalar las dependencias:

   ```bash
   npm install
   ```

2. Crear un archivo `.env` en la raíz con los datos de tu proyecto de Supabase (están en *Project Settings > API*):

   ```env
   VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
   VITE_SUPABASE_ANON_KEY=tu-clave-anon
   ```

3. Crear las tablas ejecutando `supabase/esquema.sql` en el SQL Editor de Supabase (ver la sección *Base de datos*).

4. Iniciar la app:

   ```bash
   npm run dev
   ```

## Comandos

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Inicia el servidor de desarrollo |
| `npm run build` | Genera la versión final en `dist/` |
| `npm run preview` | Sirve la versión final para probarla localmente |

## Base de datos (carpeta `supabase/`)

Hay dos scripts. Se pegan en **Supabase > SQL Editor > Run**.

| Archivo | Para qué sirve |
| --- | --- |
| `esquema.sql` | **Obligatorio.** Crea las 5 tablas (`gastos`, `ingresos`, `ahorros`, `cuotas` y `sueldos`), la seguridad por usuario y las reglas de validación. Se puede ejecutar más de una vez sin duplicar ni borrar nada |
| `datos-prueba.sql` | **Opcional.** Carga un año completo de movimientos (2026) en una cuenta, para ver los resúmenes y las gráficas con datos |

Para usar los datos de prueba:

1. Registrá una cuenta desde la app.
2. Abrí `datos-prueba.sql` y cambiá el correo que figura al principio por el de esa cuenta.
3. Ejecutalo. Se puede volver a ejecutar sin duplicar datos, porque antes borra lo de 2026 de esa cuenta y todas sus cuotas. Usalo solo con cuentas de prueba.
4. Para dejar la cuenta vacía otra vez, cambiá `v_solo_borrar` a `true` y ejecutalo.

Sobre la seguridad y las reglas:

- Todas las tablas usan **Row Level Security**: cada persona solo puede leer y modificar sus propias filas. La columna `user_id` se completa en la base con `auth.uid()`.
- Las reglas de validación de la base: monto mayor a cero, descripción de 1 a 80 caracteres, categorías válidas, tipos de ingreso válidos y al menos 1 cuota. Se aplican a lo que se guarde desde ahora.

## Estructura del proyecto

```text
src/
├── main.js                  Arranque: tema, sesión y montaje de la app
├── App.svelte               Elige entre "comprobando sesión", Acceso y Tablero
├── app.css                  Estilos globales y colores de los modos claro y oscuro
├── lib/                     Lógica y datos
│   ├── supabase.js          Cliente de Supabase
│   ├── repositorio.js       Único archivo que habla con las tablas
│   ├── sesion.svelte.js     Usuario logueado
│   ├── tema.svelte.js       Modo claro y oscuro
│   ├── gastos / ingresos / ahorros / sueldos / cuotas  (.svelte.js)
│   │                        Un almacén de estado por tipo de dato
│   ├── periodo.svelte.js    Mes elegido y todos los totales
│   ├── validaciones.js      Validación de los formularios
│   ├── errores.js           Traduce los errores técnicos a mensajes en español
│   └── fechas, formato, paginacion, categorias, movimientos, movil
└── components/
    ├── auth/                Acceso (inicio de sesión y registro)
    ├── pantallas/           Tablero, Resumen, Movimientos, Historial, Cuotas
    ├── gastos/              Formulario, tabla y gráficas
    ├── ingresos/            Formulario de ingresos y sueldo mensual
    ├── ahorros/             Formulario de ahorros
    └── ui/                  Piezas reutilizables (tarjeta, indicador, aviso, selectores...)
```

## Cómo funciona

1. Al iniciar sesión, el **Tablero** carga una sola vez todos los datos de la persona.
2. Cada tipo de dato vive en un **almacén de estado** (`src/lib/*.svelte.js`). Las pantallas leen de ahí y no piden datos por su cuenta.
3. Cuando se agrega, edita o elimina algo, el almacén llama al **repositorio**, que guarda en Supabase, y después actualiza su lista. Svelte redibuja solo lo que depende de esa lista: tablas, totales y gráficas.
4. Los totales se calculan en `periodo.svelte.js`:
   - **Ingresos del mes** = sueldo del mes + ingresos extra.
   - **Gastos del mes** = gastos anotados + cuotas y servicios del mes.
   - **Te quedan** = ingresos − gastos − ahorros.
5. Una cuota o servicio eliminado no se borra si ya tuvo meses anteriores: se le pone una fecha de baja, para no alterar el historial ni la gráfica del año.

## Seguridad y validación

- **Base de datos:** Row Level Security por usuario y reglas de validación, todo en `esquema.sql`.
- **Formularios:** validación nativa de HTML más validación en JavaScript (`validaciones.js`): descripción no vacía y de hasta 80 caracteres, monto positivo con hasta 2 decimales, fechas reales, cantidad de cuotas entera, correo con formato válido y contraseña de al menos 6 caracteres al registrarse.
- **Errores:** `errores.js` traduce los mensajes de Supabase y de la red, y no muestra textos técnicos en inglés.
