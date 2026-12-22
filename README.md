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
- **Almacenamiento:** abstracción S3-compatible, con un driver local de sistema
  de archivos para desarrollo (`.private-storage/`, nunca servido públicamente)
- **Correo:** abstracción de proveedor de correo con un proveedor de consola
  para desarrollo local (no se requiere entrega real de correo)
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

- El almacenamiento de archivos usa el sistema de archivos local
  (`.private-storage/`) detrás de una interfaz que imita un cliente
  S3-compatible; sustituir por un backend S3 real implica solo escribir una
  nueva clase que implemente `ObjectStorage` en `src/lib/storage/index.ts`.
- El correo usa un proveedor de consola (registra el correo en los logs del
  servidor); sustituirlo por un proveedor real implica implementar
  `EmailProvider` en `src/lib/email/index.ts`.
- El límite de tasa de inicio de sesión/registro es en memoria (por proceso),
  adecuado para una sola instancia; una implementación multi-instancia
  necesitaría un almacén compartido (p. ej. Redis).
- La edición de perfil de usuario no está implementada en este MVP.
