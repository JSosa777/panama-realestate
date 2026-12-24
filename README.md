# Panamá Inmuebles — Plataforma de compraventa inmobiliaria (MVP)

Plataforma web para gestionar compraventas de bienes raíces en Panamá: mercado
público de propiedades, transacciones privadas sobre propiedades no listadas,
checklist documental dinámico, generación de promesa de compraventa en DOCX,
seguimiento de abono (registro administrativo, no escrow), y panel de
administración.

**Esta es una versión de demostración (MVP).** No sustituye asesoría legal,
notarial, bancaria ni verificación registral oficial. Ver la sección
[Fuera de alcance](#fuera-de-alcance-por-diseño).

## Stack técnico

- **Frontend:** Next.js 16 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS 4
- **Backend:** Next.js Server Actions y Route Handlers, Zod
- **Base de datos:** PostgreSQL vía Prisma ORM 7 (driver adapter `@prisma/adapter-pg`)
- **Autenticación:** Auth.js v5, credenciales (correo/contraseña), sesiones JWT
- **Documentos:** generación de DOCX con la librería `docx`
- **Almacenamiento:** Vercel Blob privado en producción/preview; sistema de
  archivos local en desarrollo (`.private-storage/`, nunca servido públicamente)
- **Correo:** Resend si existe `RESEND_API_KEY`; en caso contrario, un
  proveedor de consola (no se requiere entrega real de correo)
- **Pruebas:** Vitest (unitarias) y Playwright (end-to-end)

## Requisitos previos

- Node.js 20.9+ (recomendado 22+)
- npm
- Una base de datos PostgreSQL, por cualquiera de estas dos vías:
  - **Docker Compose** (incluido en este repo), o
  - Cualquier PostgreSQL administrado (Neon, Supabase, RDS, Prisma Postgres, etc.)

## Configuración del entorno

1. Copia `.env.example` a `.env` y `.env.local`, y completa `DATABASE_URL`.
   - Para usar Docker Compose: `DATABASE_URL="postgresql://panama:panama@localhost:5432/panama_realestate"`
2. Genera un `AUTH_SECRET` aleatorio y colócalo en ambos archivos:
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
   ```

> Nota: Prisma 7 lee la URL de conexión desde `prisma.config.ts` (que a su vez
> lee `DATABASE_URL` vía `dotenv`), no desde `schema.prisma`. Los comandos de
> Prisma CLI (`migrate`, `studio`, `db seed`) leen `.env`; Next.js lee
> `.env.local` en tiempo de ejecución. Mantén ambos archivos con el mismo
> `DATABASE_URL` en desarrollo.

## Instalación y arranque (local, con Docker Compose)

```bash
npm install
docker compose up -d          # levanta PostgreSQL en localhost:5432
npm run db:migrate            # aplica las migraciones
npm run db:seed               # carga datos de demostración
npm run dev                   # http://localhost:3000
```

## Instalación y arranque (con un PostgreSQL administrado)

```bash
npm install
# Define DATABASE_URL en .env y .env.local apuntando a tu base de datos
npm run db:migrate
npm run db:seed
npm run dev
```

## Cuentas de demostración

Todas las cuentas usan la contraseña **`Demo1234!`**. Son datos ficticios,
no representan personas, propiedades ni transacciones reales.

| Rol | Correo |
| --- | --- |
| Administrador | `admin@demo.panama-inmuebles.local` |
| Comprador 1 | `comprador1@demo.panama-inmuebles.local` |
| Comprador 2 | `comprador2@demo.panama-inmuebles.local` |
| Vendedor 1 (individual) | `vendedor1@demo.panama-inmuebles.local` |
| Vendedor 2 (corporativo) | `vendedor2@demo.panama-inmuebles.local` |

El seed crea 6 anuncios públicos, 1 propiedad privada y 4 transacciones de
demostración (apartamento PH, casa de vendedor individual, propiedad de
vendedor corporativo y propiedad privada con hipoteca), cada una en una etapa
distinta del flujo para poder explorar el panel de transacción sin pasos
previos.

## Comandos disponibles

| Comando | Descripción |
| --- | --- |
| `npm run dev` | Servidor de desarrollo (Turbopack) |
| `npm run build` / `npm run start` | Build y arranque de producción |
| `npm run db:migrate` | Crea/aplica migraciones de Prisma (entorno interactivo) |
| `npm run db:deploy` | Aplica migraciones existentes (entorno no interactivo/CI) |
| `npm run db:seed` | Carga los datos de demostración |
| `npm run db:studio` | Abre Prisma Studio |
| `npm run test` | Pruebas unitarias (Vitest) |
| `npm run test:e2e` | Pruebas end-to-end (Playwright; requiere `npm run dev` corriendo en otra terminal) |
| `npm run lint` | ESLint |

## Arquitectura (resumen)

- **Monolito modular** en `src/`:
  - `app/` — rutas App Router: `(public)` mercado y marketing, `(dashboard)`
    panel autenticado, `admin/` panel de administración, `api/` route handlers
    (NextAuth, descarga autorizada de documentos y contratos).
  - `actions/` — Server Actions, agrupadas por dominio (auth, properties,
    transactions, invitations, documents, contracts, deposits, tasks, status).
  - `lib/` — Prisma client, Auth.js config, máquina de estados de la
    transacción (`state-machine.ts`), checklist documental dinámico
    (`checklist.ts`), control de acceso (`access.ts`), abstracciones de
    almacenamiento y correo, generador de DOCX, validaciones Zod.
  - `components/` — componentes de UI (estilo shadcn/ui hecho a mano sobre
    Radix + Tailwind) y componentes específicos de la transacción.
- **Máquina de estados** (`src/lib/state-machine.ts`): centraliza todas las
  transiciones permitidas del estado de una transacción, quién puede
  ejecutarlas y si requieren evidencia registrada por un administrador
  (hitos externos como firma de escritura o inscripción). Ninguna transición
  hacia `REGISTERED` ocurre automáticamente.
- **Control de acceso** (`src/lib/access.ts`): una transacción solo es visible
  para su comprador, su vendedor y administradores. Una invitación no
  aceptada nunca otorga acceso.
- **Cierre** (`src/lib/closing.ts`): la fecha de cierre siempre se calcula. Son 10
  días hábiles (sin fines de semana ni feriados nacionales, ver `src/lib/holidays.ts`) desde la entrega de la
  Carta Promesa de Pago (CPP) que registra un administrador; antes de eso se
  proyecta desde el plazo de la CPP. La pestaña "Cierre" reúne la cita en la
  notaría, los originales que lleva cada parte y el representante que custodia
  la escritura y gestiona banco y Registro Público.
- **Identificación fiscal** (`src/lib/ruc.ts`): una finca se identifica por su número
  más el código de ubicación, y ambos forman su RUC. El dígito verificador y el
  estado tributario se consultan a mano en e-Tax de la DGI. El NIT, opcional,
  es la clave de acceso de la finca en e-Tax: se guarda cifrado con una llave derivada de
  `AUTH_SECRET` (si esta cambia, hay que registrar los NIT de nuevo) y cada
  consulta queda en auditoría.
- **Escrow (simulado)** (`src/lib/escrow.ts`): un administrador registra a mano la
  firma, la recepción de fondos por el agente fiduciario (2 días hábiles) y el KYC
  (5 días hábiles). **No hay firma electrónica, banco ni verificación KYC reales, y
  la plataforma no mueve fondos.** Si vence un plazo, la transacción se cancela con
  su motivo la próxima vez que alguien abre el panel (`src/lib/escrow-expiry.ts`,
  sin cron). Un hito que sí ocurrió a tiempo puede registrarse después y la reactiva.
- **Documentos privados**: se almacenan fuera de `public/` y solo se sirven
  mediante rutas autenticadas y autorizadas (`/api/documents/[id]`,
  `/api/contracts/[id]`) que verifican la relación del usuario con la
  transacción antes de transmitir el archivo.

## Fuera de alcance (por diseño)

Esta versión **no** implementa, intencionalmente:

- Verificación en tiempo real contra el Registro Público ni la DGI/e-Tax
- Cálculo oficial de impuestos
- Escrow real, transferencias bancarias ni desembolsos
- KYC/AML en vivo ni verificación de identidad
- Integraciones con registros corporativos
- Análisis o redacción asistida por IA, OCR
- Generación automática de la escritura pública
- Programación de citas notariales en vivo
- Presentación electrónica ante el Registro
- Automatización de cancelación de hipoteca ni pago de impuestos
- Firmas electrónicas con validez legal
- Integración con WhatsApp
- Reportes financieros avanzados

Todo texto generado (incluida la promesa de compraventa) se presenta como
borrador sujeto a revisión legal profesional.

## Estado conocido / limitaciones del MVP

- El almacenamiento usa Vercel Blob si existe `BLOB_READ_WRITE_TOKEN` (o
  `BLOB_STORE_ID`), y `.private-storage/` en caso contrario; ambos implementan
  `ObjectStorage` en `src/lib/storage/index.ts`.
- Los archivos están limitados a 4MB: pasan por Server Actions y Vercel rechaza
  peticiones de más de 4.5MB. Un límite mayor exige subida directa a Blob.
- Las invitaciones y notificaciones se envían por correo solo si existe
  `RESEND_API_KEY`. El remitente es `EMAIL_FROM`, que debe pertenecer a un
  dominio verificado en Resend; sin él se usa el remitente de pruebas de
  Resend, que solo entrega al dueño de la cuenta. Un fallo de envío nunca
  bloquea el flujo: siempre se puede generar y compartir el enlace de
  invitación desde la transacción. No se escribe a dominios reservados como
  `.local` (cuentas de demostración).
- El límite de tasa de inicio de sesión/registro es en memoria (por proceso),
  adecuado para una sola instancia; una implementación multi-instancia
  necesitaría un almacén compartido (p. ej. Redis).
- El perfil permite cambiar nombre y contraseña, pero no el correo. Cambiar la
  contraseña no cierra otras sesiones abiertas, y las cuentas de demostración
  no pueden cambiarla.
- Las pruebas end-to-end escriben datos (usuarios, anuncios, transacciones) en
  la base a la que apunte el servidor. Usa una base desechable, p. ej.
  `npx prisma dev`, y define `DATABASE_URL`, `DATABASE_URL_POOLED` y
  `PLAYWRIGHT_BASE_URL` al ejecutar servidor y pruebas. Reinicia el servidor
  entre corridas seguidas: el límite de 10 inicios de sesión por cuenta cada
  10 minutos también aplica a las pruebas.
