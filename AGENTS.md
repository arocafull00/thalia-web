# Thalia — Guía para agentes

App de gestión de clínicas estéticas y dentales en España. **Stack:** Next.js 16 (App Router) · React 19 · TypeScript · Supabase · Tailwind CSS v4 · shadcn/ui · Zustand · Zod · sonner.

Arquitectura y convenciones: `CLAUDE.md` y `DESIGN.md`.

## Documentación

Next.js cambia entre versiones. Antes de escribir o modificar código de Next.js, consulta la documentación **exacta** de esta versión en `node_modules/next/dist/docs/`.

No asumas APIs de versiones anteriores ni de la documentación sin versionar.

## TypeScript

**Contrato de parámetros:** No marques parámetros como opcionales (`?`) si en la práctica son obligatorios (por ejemplo, si se lanza un error cuando faltan). La firma debe reflejar el comportamiento real (`param: string`) para que el contrato sea claro en compile time.

**Validaciones:** No dupliques comprobaciones (`null`/`undefined`, `Array.isArray`, etc.) en varias capas si ya están cubiertas en funciones internas. Centraliza la responsabilidad en un solo lugar.

**Nombres:** No renombres propiedades intermedias sin aportar valor. Eso dificulta seguir el flujo de datos.

**Tipos:** No exportes tipos desde un módulo solo para satisfacer dependencias de helpers. Mantén los tipos en su dominio o muévelos a un módulo compartido para evitar acoplamiento y dependencias circulares.

**Control de flujo:** Usa early returns en condicionales en lugar de anidar bloques `else`.

## React y Next.js

**Un componente por archivo:** Nunca declares más de un componente React en el mismo archivo. Extrae subcomponentes a archivos propios.

**Listas:** Si dentro de un `map` hay JSX con lógica o estructura propia, extrae ese elemento a un componente reutilizable en otro archivo.

**Barrel files:** No crees `index.ts` que reexporten módulos.

**UI:** No uses emojis. Usa iconos de la librería del proyecto (shadcn/ui o Lucide React).

**Server vs Client Components:** Por defecto usa Server Components. Añade `"use client"` solo cuando sea estrictamente necesario (interactividad, hooks de estado, efectos).

**Server Actions:** Usa Server Actions para mutaciones. Valida la entrada con Zod en el servidor.

**Detección de móvil (lógica):** Para decidir comportamiento en JavaScript (render condicional, qué componente montar, handlers distintos, etc.), usa `useIsMobile()` de `@/hooks/use-mobile`. No uses `window.matchMedia`, `window.innerWidth` ni breakpoints de Tailwind (`md:`, `lg:`, `hidden lg:block`, etc.) para lógica de programación. Tailwind sigue siendo válido para estilos responsivos (layout, espaciado, tipografía); la regla aplica solo cuando el código necesita saber si es móvil en runtime.

## Formularios

Todo formulario con 2 o más campos usa **react-hook-form** (`useForm`) con **zodResolver** sobre un schema de `src/lib/schemas/`. Nunca uses `useState` individual por campo ni un `reset` manual que limpie cada setter.

- El **hook** del formulario (`hooks/use-[feature].ts` o `src/lib/hooks/use-*-dialog.ts`) configura `useForm`, define `defaultValues`, expone `register`, `control`, `handleSubmit`, `formState.errors`, `reset` e `isPending`. Los campos que el usuario no rellena (p. ej. `clinic_id`) se omiten del schema de formulario con `.omit()` y se inyectan en el submit.
- El **subcomponente de formulario** recibe `register`, `control` y `errors` por props; muestra errores de campo con `text-danger`. No recibe `value`/`onChange` por campo.
- Inputs nativos (`input`, `textarea`) → `{...register("campo")}`.
- Selects y desplegables → **nunca** `<select>` ni `<option>` nativos. Usa siempre `AppSearchableCombobox` de `@/components/ui/app-searchable-combobox` (envuelve el combobox de shadcn en `@/components/ui/combobox`). Con react-hook-form, usa `Controller`. Referencias: `src/components/patients/components/gallery/patient-image-uploader-form.tsx`, `src/components/appointments/components/appointment-status-select.tsx`, `src/components/patients/components/gallery/patient-gallery-filters.tsx`.
- Componentes custom (date pickers, combobox, multi-select) → `Controller` de react-hook-form.
- Estado auxiliar de UI que no es un campo persistido (p. ej. texto de búsqueda en un picker) puede quedarse en `useState` aparte del formulario.
- Errores de validación globales o de submit siguen usando `toast.error(...)` además de los mensajes inline por campo.
- Referencia: `src/lib/hooks/use-patient-create-dialog.ts` + `src/components/patients/components/form/patient-create-form.tsx`.

## Arquitectura de componentes: separación por capas

Todo componente que mezcle lógica de negocio con JSX debe dividirse en tres capas:

**1. Custom hook** (`hooks/use-[feature].ts`) — toda la lógica: estado, derivaciones, handlers, efectos de datos.
**2. Subcomponentes** (`components/`) — JSX puro, solo props, sin lógica de negocio ni acceso directo a stores.
**3. Page/contenedor** (`[dominio]-page-client.tsx`) — orquesta hook + subcomponentes, JSX mínimo, side effects de navegación en `useEffect`.

### Reglas concretas

- Si un componente supera ~80 líneas, es señal de que necesita separarse.
- Las derivaciones van en el hook como variables computadas, nunca como estado (`const x = a ?? b`, no `useState`).
- El copy/strings van en objetos constantes tipados fuera del JSX, nunca inline.
- Los subcomponentes reciben solo lo que necesitan por props; no acceden a stores directamente.
- El redirect y otros side effects van en `useEffect` explícito en el contenedor, nunca como `if` en medio del render.

### Estructura de carpetas

```
components/[dominio]/[feature]/
├── [dominio]-page-client.tsx
├── hooks/
│   └── use-[feature].ts
├── components/
│   ├── [feature]-form.tsx
│   └── [feature]-sidebar.tsx
└── [feature]-copy.ts
```

### Señales de que un componente necesita refactor

- Hay un `useEffect` que setea estado (ver regla de dependencias circulares).
- El JSX tiene lógica ternaria compleja o strings largos inline.
- El componente accede a más de 2 stores de Zustand directamente.
- Los handlers (`handleSubmit`, etc.) tienen más de 10 líneas.

## Notificaciones al usuario

Para **todos** los mensajes de error o éxito mostrados al usuario, usa **siempre** `sonner` (`import { toast } from "sonner"`). No uses `alert`, `confirm`, ni ningún otro mecanismo nativo o custom. Llama a `toast.error(...)` para errores y `toast.success(...)` para operaciones exitosas.

## Logging y errores

Usa **siempre** `logger` de `@/lib/logger`. Nunca importes `@sentry/nextjs` directamente en `src/`.

Patrones obligatorios:

- Estructurado: `logger.info(logger.fmt\`Patient ${patientId} created\`)`
- Excepción con contexto: `logger.captureException(error, { patientId, clinicId })`
- Aviso: `logger.warn(logger.fmt\`Retry ${n} for ${operationName}\`)`

El único archivo autorizado a importar `@sentry/nextjs` es `src/lib/logger.ts` y los archivos de configuración raíz (`sentry.*.config.ts`).

**Dashboard Sentry (proyecto `thalia-project`, org `thalia-tu`):** los eventos del deploy en Vercel llegan con environment `vercel-production`, no `production`. En Issues, filtra por `vercel-production` o All Environments; con `production` no aparece nada.

## Alcance del trabajo

- Cambios mínimos y enfocados: no toques código no relacionado con la tarea.
- Sigue convenciones del código circundante (nombres, imports, estructura de carpetas).
- No añadas comentarios al código.
- No crees tests, documentación nueva ni archivos de ejemplo salvo petición explícita.
- No ejecutes el proyecto (`next dev`, etc.) salvo petición explícita.
- No uses git salvo petición explícita del usuario.

## Capa de acceso a datos (DAL)

Todas las queries a Supabase viven en `src/dal/`, nunca directamente en stores, componentes ni hooks.

El flujo de datos es siempre: **UI → Store → DAL → Supabase**.

### Estructura

```
src/dal/
├── appointments.dal.ts   — appointments, appointment_treatments, appointment_inventory_items, treatment_inventory_items
├── auth.dal.ts           — employees (perfil del usuario autenticado)
├── clinics.dal.ts        — clinic_memberships (+ join clinics)
├── dashboard.dal.ts      — appointments (citas de hoy)
├── employees.dal.ts      — employees, appointments (stats y lista por empleado)
├── finances.dal.ts       — transactions
├── inventory.dal.ts      — inventory_items, inventory_movements
├── patients.dal.ts       — patients, appointments (historial por paciente)
└── treatments.dal.ts     — treatment, treatment_inventory_items
```

### Reglas

- Las funciones DAL son funciones `async` puras: no acceden a Zustand ni a React.
- Reciben parámetros explícitos (p. ej. `clinicId: string | null`); no llaman a `getActiveClinicId()`.
- Usan `unwrapSupabase` / `unwrapSupabaseList` de `@/lib/supabase-query` para el manejo de errores.
- Los stores llaman a `getActiveClinicId()` y pasan el resultado como argumento al DAL.
- Nunca importes `supabase` fuera de `src/dal/`. Los stores importan exclusivamente desde `@/dal/*`.

## Migraciones de Supabase

### La regla

**Todo cambio de esquema vive en un fichero commiteado de `supabase/migrations/`.** Sin excepciones: ni el SQL editor del panel, ni un `db push` desde una rama sin fusionar, ni «es un arreglo rápido de un minuto».

Cuando esto se salta, producción y el repositorio dejan de coincidir. A partir de ahí `supabase db reset` en local ya no reproduce producción, los tests pasan en una y fallan en la otra, y nadie entiende por qué. Ya ha pasado.

### Nunca contra producción

- **`supabase db reset --linked` borra la base de producción.** No lo ejecutes nunca, con ningún pretexto.
- El SQL editor del panel es para **consultar**. Para modificar esquema, una migración.

### Flujo

1. Crear el fichero: `supabase/migrations/AAAAMMDDHHMMSS_descripcion_en_snake_case.sql`
2. `pnpm exec supabase db reset` — reaplica todo desde cero en local
3. **Verificar el comportamiento, no solo que no dé error.** Una migración que aplica limpia puede seguir haciendo lo contrario de lo que pretendía
4. `pnpm typecheck && pnpm test:run && pnpm test:e2e`
5. **Commitear el fichero**
6. `pnpm exec supabase db push`

El orden de 5 y 6 importa. Si empujas primero y luego renombras el fichero, el historial remoto se queda con un nombre que ya no existe en el repositorio.

### Si sale «Remote migration versions not found»

Significa que producción tiene aplicada una migración que en local no existe. Antes de tocar nada:

```bash
pnpm exec supabase migration list
pnpm exec supabase db query --linked \
  "select version, name from supabase_migrations.schema_migrations where version = '<la que falta>';"
```

Para ver el SQL exacto que se ejecutó:

```sql
select statements from supabase_migrations.schema_migrations where version = '<version>';
```

**No lances `migration repair --status reverted` solo porque el CLI lo sugiera.** Ese comando marca la migración como no aplicada; si de verdad lo está y el fichero local no la reproduce, el historial pasa a mentir y el esquema deja de estar descrito por el repositorio.

Solo es seguro cuando se cumplen las dos cosas:

- El SQL remoto y el local son **idénticos** (compáralos, no lo supongas)
- Las sentencias son **idempotentes**, así que reaplicarlas no cambia nada

Si difieren, la salida no es reparar: es traer el fichero que falta al repositorio con su marca de tiempo original.

### Escribe migraciones reaplicables

`CREATE OR REPLACE FUNCTION`, `CREATE INDEX IF NOT EXISTS`, `ON CONFLICT DO NOTHING`. Cuesta lo mismo escribirlo así y convierte un incidente de historial en un no-evento.

### Migraciones que dependen del entorno

Si una migración necesita algo que puede no existir —`pg_cron`, un secreto en Vault, una extensión—, **comprueba y avisa en lugar de fallar**, para que el entorno local no se quede a medias:

```sql
IF to_regnamespace('cron') IS NULL THEN
  RAISE NOTICE '[#96] pg_cron no está disponible: no se programa nada.';
  RETURN;
END IF;
```

Referencias reales: `20260910100000_schedule_send_reminders_cron.sql` y `20260919150000_schedule_calendar_sync_cron.sql`.

### Secretos

Nunca incrustes un secreto en el cuerpo de una migración: `cron.job.command` es una tabla legible. Guárdalo en Vault y resuélvelo en cada ejecución.

## Enums en PostgreSQL (Supabase Studio)

Para conjuntos cerrados de valores (estados, roles, tipos), usa **tipos `ENUM` nativos de PostgreSQL**, no `TEXT + CHECK (... IN (...))`. Supabase Studio solo muestra un selector desplegable con enums nativos.

**Cuándo usar enum:** valores fijos definidos por la app (p. ej. `appointment_status`, `employee_role`).

**Cuándo no:** validaciones de formato (`CHECK (name ~ '...')`), conjuntos abiertos o propensos a crecer sin control (p. ej. canales de recordatorio), o campos de texto libre.

### Nueva columna o conversión

1. Crear el tipo en `public`: `CREATE TYPE public.appointment_status AS ENUM ('scheduled', ...);`
2. Validar datos existentes antes de convertir.
3. Si la columna tiene dependencias, eliminarlas y recrearlas en la misma migración:
   - vistas que exponen la columna (p. ej. `appointments_search`)
   - políticas RLS que la referencian directamente
   - triggers, índices parciales o FKs compuestas que la usen
4. `DROP DEFAULT` si la columna tiene default.
5. Eliminar el `CHECK` de conjunto cerrado (no los de negocio ni formato).
6. Convertir: `ALTER COLUMN status TYPE public.appointment_status USING status::text::public.appointment_status;`
7. Restaurar defaults con cast explícito: `SET DEFAULT 'scheduled'::public.appointment_status`
8. Recrear vista, políticas, triggers, FKs y grants tal como estaban.
9. Conceder uso del tipo: `GRANT USAGE ON TYPE public.appointment_status TO anon, authenticated, service_role;`

Referencia completa: `supabase/migrations/20260916165000_native_enum_types.sql`.

### Añadir un valor

```sql
ALTER TYPE public.appointment_status ADD VALUE 'new_status';
```

No se puede eliminar ni renombrar un label de enum sin crear un tipo sustituto y volver a convertir todas las columnas que lo usan.

### Funciones y RPC

Conserva firmas públicas con `TEXT` para no romper PostgREST ni Edge Functions. Haz el cast en el límite:

- lectura: `employee.role::text`
- escritura: `p_status::public.clinic_membership_status`
- comparación con `TEXT[]`: `employee.role::text = ANY(p_roles)`

Los literales SQL en triggers y políticas (`status = 'active'`) siguen funcionando.

### TypeScript

PostgREST serializa enums como strings; la app no cambia. Actualiza `Database.public.Enums` en `src/types/database.types.ts` mapeando cada nombre de enum al alias exportado existente. Compara con `pnpm exec supabase gen types typescript --local` sin reemplazar el archivo curado entero.

Tras desplegar, recarga el schema cache de PostgREST si Studio no refleja el cambio (`NOTIFY pgrst, 'reload schema'`).

## Estructura prevista

- `app/` — rutas Next.js App Router
- `src/components/` — UI por dominio (`ui/`, `auth/`, `dashboard/`, …)
- `src/dal/` — capa DAL: queries y mutaciones de Supabase, una función por operación, organizadas por dominio
- `src/lib/` — utilidades, helpers, cliente Supabase, schemas Zod
- `src/stores/` — stores Zustand (estado global, sin acceso directo a Supabase)
- `src/types/` — tipos de la base de datos (`database.types.ts`)

## Nunca setState en useEffect con dependencia circular

Si el estado que seteas está en las `deps` del efecto, es un bug.

**❌**

```tsx
useEffect(() => {
  setFullName(user.name);
}, [user, fullName]);
```

**✅ Lazy initializer**

```tsx
const [fullName, setFullName] = useState(() => user?.name ?? "");
```

**✅ Valor derivado**

```tsx
const fullName = user?.name ?? "";
```

**✅ Zustand: inicializar en el listener de auth, no en efectos de componentes hijos**

> Si un `useEffect` setea estado que está en sus propias `deps`, rediseña: el valor es derivado, no independiente.

Utiliza siempre pnpm.
Para comandos remotos de Supabase, usa `pnpm supabase …` (carga `SUPABASE_ACCESS_TOKEN` desde `.env.local`). No uses `pnpm exec supabase` ni `supabase login`: no pidas login interactivo. No uses `--profile thalia`. Comprueba acceso con `pnpm db:login` (lista proyectos).
Utiliza siempre tailwind.
Utiliza siempre lucide icons, nunca emojis.
Los estados deben ser globales en muchas ocasiones. Evita el prop drilling. Si un componente no usa una prop, no deberia pasarlo a su hijo. Deberia accederse desde un estado de zustand.
Coloca código nuevo en la carpeta que corresponda al dominio, no en rutas genéricas.

## Colores y tema

Los colores viven en `app/globals.css` como variables CSS en `:root` y se exponen a Tailwind v4 vía `@theme inline`. **Nunca uses colores hardcodeados** en componentes, layouts ni estilos inline salvo datos dinámicos de usuario (p. ej. color de empleado desde la base de datos).

**Usa siempre clases del tema semántico:**

| Rol                   | Clases Tailwind                                                 |
| --------------------- | --------------------------------------------------------------- |
| Fondo app             | `bg-canvas`                                                     |
| Paneles / inputs      | `bg-surface`                                                    |
| Acciones / nav activa | `bg-primary`, `hover:bg-primary-hover`, `text-on-primary`       |
| Texto                 | `text-ink`, `text-ink-secondary`, `text-ink-muted`              |
| Bordes                | `border-border`, `border-border-subtle`, `divide-border-subtle` |
| Focus                 | `ring-primary`                                                  |
| Estado error          | `text-danger`, `bg-danger`                                      |
| Estado aviso          | `text-warning`, `bg-warning`                                    |
| Estado éxito          | `text-success`, `bg-success`                                    |
| Acentos suaves        | `bg-primary-subtle`, `text-primary-light`                       |

**Prohibido en UI:** valores hex/rgb/oklch literales, paletas de Tailwind no definidas en el tema (`zinc-*`, `red-500`, `emerald-600`, etc.) y `style={{ color: '...' }}` / `backgroundColor` con valores fijos.

**Si falta un token:** añádelo primero en `:root` y `@theme inline` de `globals.css`, luego úsalo en el componente. No introduzcas el color directamente en el JSX.

**Excepción:** colores dinámicos persistidos (color de empleado, marca de clínica). Usa `style` solo con el valor de datos; el fallback cuando falte debe ser una clase del tema (`bg-border`), no un hex.

## Estilo integrado (vistas de detalle)

En pantallas de **detalle de entidad** (empleado, paciente, etc.) el contenido debe sentirse parte del layout de la app, no como bloques flotantes. Este es el patrón de referencia; no uses cards para estructurar estas vistas.

**Referencia:** `src/components/employees/employee-detail-page-client.tsx`, `src/components/patients/patient-detail-page-client.tsx`, `src/components/ui/profile/profile-timeline.tsx` (`variant="integrated"`).

### Qué evitar

- Envolver secciones en cards: `rounded-2xl border border-border bg-surface` como contenedor de página.
- Banners horizontales tipo `ProfileHeader` en vistas de detalle con sidebar (reservar `ProfileHeader` para otros contextos si aplica).
- Empty states en caja punteada (`border-dashed`) dentro de vistas integradas.
- Apilar perfil + historial verticalmente cuando caben dos columnas.

### Layout de página

- Contenedor: `flex min-h-0 flex-1 flex-col` para ocupar todo el alto del `main`.
- Enlace “volver” arriba, fuera del grid (`shrink-0 px-8 pt-6 pb-4`).
- Grid principal: `grid min-h-0 flex-1 lg:grid-cols-[20%_1fr]`.
- Columna izquierda (~20%): sidebar de perfil a altura completa.
- Columna derecha (~80%): contenido secundario (p. ej. historial) con scroll propio: `flex min-h-0 flex-1 flex-col overflow-y-auto px-6 py-8`.

### Sidebar de perfil

- Sin card: solo `flex h-full min-h-0 flex-col border-r border-border-subtle`.
- Secciones separadas con `border-t border-border-subtle`, no con cajas independientes.
- **Identidad** arriba: avatar, nombre y contacto centrados en vertical (`px-6 py-8 text-center`).
- **Datos / stats** en zona central con scroll: `min-h-0 flex-1 overflow-y-auto`, filas con `divide-y divide-border-subtle` o grid compacto, padding `px-6 py-6`.
- **Acciones rápidas** abajo fijas: `mt-auto shrink-0 border-t border-border-subtle`, botones apilados a ancho completo (`flex flex-col gap-2`, `[&>button]:w-full`), con icono Lucide en `ActionButton`.

### Historial / listas secundarias

- Usar `ProfileTimeline` con `variant="integrated"`.
- Título de sección con `border-b border-border-subtle pb-4`, sin card alrededor del listado.
- Items como filas o links directos sobre `bg-canvas`; hover sutil (`hover:bg-canvas`) en filas clicables.
- Empty state: texto simple (`text-sm text-ink-secondary`), sin caja.

### Cuándo sí usar `bg-surface` y bordes redondeados

- Diálogos, sheets, dropdowns, inputs y controles puntuales.
- Filas interactivas puntuales en listados del dashboard u otras vistas no integradas.
- **No** como contenedor principal de una vista de detalle con sidebar.
