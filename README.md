# Sumo

MVP personal con Expo y Go. Incluye el plan «Fuerza y definición» de 8 semanas con una rutina de cinco días, las 33 fichas de técnica, escáner de comidas, registro de series, diario semanal de progreso y consultas sobre tu historial. Usa el horario de Buenos Aires.

## Pantallas

La app tiene cuatro pestañas:

- **Hoy**: proteína del día, escáner de código de barras, foto o carga manual, y las comidas registradas. «Tu objetivo» explica la meta de proteína y cómo leer la tendencia. La foto de un plato preparado devuelve un rango de calorías, una descripción breve y macros. Elegís porción chica, normal o grande antes de guardar. La foto no se guarda.
- **Entrenar**: la semana del plan (semana N de 8) y los cinco días. Cada día muestra el bloque base de 40 min, los extras hasta 75 min y su consejo. «Empezar sesión» abre el registro de series. Desde ahí se llega a las fichas de técnica, al índice de ejercicios, a la guía de cargas y rodilla y al calendario. El calendario marca en verde bosque los días de fuerza y en lima los días solo de cardio (series en minutos), con totales del mes.
- **Progreso**: la mejor serie del press inclinado por semana y el registro semanal de peso, cintura y rodilla. «Tendencias» grafica peso, cintura y press por semana. «Fotos al espejo» guía frente, perfil y espalda con una silueta, una foto por pose y semana, y «Comparar» las pone lado a lado. Las fotos se guardan solo en el teléfono, en la carpeta de documentos de la app, y nunca se suben al servidor. En la web quedan en memoria. «Cuándo ver avances» marca la etapa actual del plan.
- **Chat**: preguntas sobre tu historial con respuestas en burbujas.

Además:

- **Primer uso**: con cuenta, antes de las pestañas se carga el objetivo (bajar grasa, ganar músculo, ganar fuerza o empezar de cero), el año de nacimiento, el peso y la altura. En modo local es opcional, desde «Tu meta».
- **Tu meta**: calorías y proteína del día. La meta inicial usa Mifflin-St Jeor con actividad 1,5. Cada semana compara la tendencia del peso semanal con las calorías cargadas y mueve la meta hasta 150 kcal. Necesita al menos dos pesos semanales y 10 días con comidas.
- **Buscar comida**: platos caseros argentinos con su porción típica (`server/foods.json`). Los valores son aproximados y conviene que los revise una nutricionista antes de publicar.
- **Rutinas**: cuatro listas por objetivo (`server/templates.json`); crear y editar las propias con ejercicios de las fichas o propios; importar la rutina del profe desde foto, PDF o texto (usa OpenAI y el límite diario de IA). Siempre se revisa antes de guardar. Activar una rutina reinicia el plan de 8 semanas y conserva el historial. Quien ya anotaba series sigue con la rutina de 5 días hasta elegir otra; una cuenta nueva empieza sin rutina.
- **Fichas con video**: si una ficha de `apps/mobile/src/data/guia.ts` tiene `video` (URL de un MP4 propio o con licencia), se muestra arriba de los pasos.

El contenido de las fichas, la guía de cargas, el objetivo y los avances está en `apps/mobile/src/data/guia.ts`. Las fotos y los mapas musculares del PDF no se incluyen.

## Arranque en la computadora

## Estructura

| Carpeta | Contenido |
| --- | --- |
| apps/mobile | App en Expo para iOS, Android y web |
| apps/web | Web de marketing en Astro: inicio, privacidad, términos y soporte |
| packages/shared | Tipos de la API y colores de la marca, compartidos por la app y la web |
| server | API en Go |

Las partes en JavaScript usan npm workspaces y comparten un solo package-lock.json en la raíz. El servidor en Go queda aparte.

Requisitos: Node.js 22 LTS o posterior, npm y Go 1.22 o posterior.

    cd server
    go run .

En otra terminal, desde la raíz del proyecto:

    npm ci
    npm run mobile

Para la web de marketing, corré npm run web y abrí http://localhost:4321.

Abrí la URL que indica Expo. La app se conecta a http://127.0.0.1:8080. El servidor crea server/data/diario.json al guardar el primer registro. Respaldá ese archivo para conservar el historial.

Después de cada git pull, volvé a correr npm ci en la raíz. La app suma dependencias nativas, como react-native-svg y expo-file-system, y un node_modules viejo rompe el bundle.

## Variables del servidor

| Variable | Por defecto | Uso |
| --- | --- | --- |
| APP_ADDR | 127.0.0.1:8080 | Dirección donde escucha Go |
| APP_TOKEN | (vacío) | Código de acceso. Es obligatorio si APP_ADDR no es local |
| APP_DB | data/diario.json | Archivo del diario |
| APP_TIMEZONE | America/Argentina/Buenos_Aires | Zona horaria de los días y semanas |
| OPENAI_API_KEY | (vacío) | Habilita fotos y chat con IA |
| OPENAI_MODEL | gpt-4.1-mini | Modelo de OpenAI |
| OPENAI_BASE_URL | https://api.openai.com/v1 | Endpoint compatible con OpenAI |
| OFF_BASE_URL | https://world.openfoodfacts.org | API de Open Food Facts |
| OFF_USER_AGENT | Sumo/0.1 (+URL del repo) | User-Agent para Open Food Facts |
| SUPABASE_URL | (vacío) | Activa el login con Supabase. Cada usuario tiene su propio diario |
| SUPABASE_SECRET_KEY | (vacío) | Permite borrar la cuenta desde la app |
| DATABASE_URL | (vacío) | Postgres de Supabase. Requiere SUPABASE_URL. Sin ella se usa APP_DB |
| AI_DAILY_LIMIT | 40 | Análisis con IA por usuario y día. 0 lo desactiva |

Sin SUPABASE_URL el servidor funciona en modo local: un solo diario en un archivo JSON y, opcionalmente, el código APP_TOKEN. Para producción, seguí [docs/despliegue.md](docs/despliegue.md).

## Probar en el celular

Conectá el celular y la computadora a la misma Wi-Fi privada. Iniciá Go con un código de acceso largo elegido para tu prueba:

    cd server
    APP_ADDR=0.0.0.0:8080 APP_TOKEN='reemplazar-por-codigo-largo' go run .

En apps/mobile/.env.local, configurá la IP local de tu computadora y el mismo código:

    EXPO_PUBLIC_API_URL=http://192.168.1.10:8080
    EXPO_PUBLIC_APP_TOKEN=reemplazar-por-codigo-largo

Corré npx expo start --lan desde apps/mobile y escaneá el QR con Expo Go compatible con SDK 58. Serví la API por HTTPS si la probás fuera de localhost o de tu red privada. El código EXPO_PUBLIC_APP_TOKEN queda accesible al cliente y solo sirve como acceso del prototipo. La clave de OpenAI se configura exclusivamente en Go.

## Comidas y fotos

- El lector permite usar la cámara o ingresar a mano el EAN/UPC. El backend consulta Open Food Facts. Revisá la ficha contra el envase y confirmá la cantidad. Los campos ausentes quedan en blanco.
- La carga manual acepta datos por porción, por 100 g o por 100 ml. El formulario calcula el aporte según la cantidad consumida.
- Para habilitar fotos y el chat de IA, configurá OPENAI_API_KEY en el proceso de Go. Por defecto usa gpt-4.1-mini. Podés cambiarlo con OPENAI_MODEL. La vista previa de una etiqueta o plato es editable. Un plato fotografiado queda marcado como estimado.
- Al utilizar IA, el servicio recibe la foto o la pregunta con el resumen de progreso y la rutina. La aplicación no guarda fotos ni conversaciones. Para uso regular de Open Food Facts, configurá OFF_USER_AGENT con el nombre de la app y un contacto.

## Entrenamiento y chat

- Elegí el día, anotá kilos y repeticiones. Los desplazamientos se registran en metros y el cardio en minutos. Podés anotar el lado. En mancuernas, usá kilos por mano para poder comparar.
- La rutina incluye base y extras, prensa inclinada, jalón neutro como alternativa a las dominadas del lunes y las alternativas del miércoles.
- El chat local responde «¿Mejoré en el press inclinado?», «¿Cuánta proteína me falta hoy?» y «¿Cómo viene mi semana?». Compara la serie de mayor carga, con repeticiones como desempate, en fechas distintas para un mismo ejercicio y lado. El resumen semanal toma los últimos siete días.
- Con la clave de OpenAI, el asistente puede responder preguntas más abiertas con los datos calculados en Go. Si el proveedor falla, vuelve al modo local. Las preguntas no modifican el historial.

## API y verificación

| Método | Ruta | Acción |
| --- | --- | --- |
| GET | /health | Comprobar el servidor |
| GET | /api/routine | Leer la rutina |
| GET | /api/state | Leer el diario |
| POST | /api/meals | Registrar comida |
| POST | /api/sets | Registrar serie o bloque |
| POST | /api/plan | Fijar el inicio del plan (`start`, por defecto hoy) |
| POST | /api/checkins | Guardar el registro de la semana actual (peso, cintura, rodilla) |
| DELETE | /api/{meals,sets,checkins}/{id} | Eliminar registro |
| DELETE | /api/account | Borrar la cuenta y todos sus registros |
| GET | /api/products/{barcode} | Buscar código |
| POST | /api/scan | Analizar una foto en base64. Para platos devuelve además `caloriesMin`, `caloriesMax` y `description` |
| POST | /api/chat | Consultar progreso |
| POST | /api/profile | Guardar objetivo y datos; calcula la meta |
| GET | /api/foods?q= | Buscar platos caseros |
| GET | /api/exercises | Ejercicios de las fichas y propios |
| GET, POST | /api/routines | Listar (listas por objetivo, propias y activa) o crear |
| PUT, DELETE | /api/routines/{id} | Editar o borrar una rutina propia |
| POST | /api/routines/{id}/activate | Activar una rutina; una lista para usar se copia a Mis rutinas |
| POST | /api/routines/import | Leer una rutina de foto, PDF o texto (`kind`: image, pdf o text; `data`: base64 o texto) |

En server, ejecutá go test -race ./... y go vet ./.... Las pruebas de proveedores externos usan respuestas simuladas. En la raíz, ejecutá npm run typecheck, npm run lint, npm run format:check, npm test y npm run build. Para el export de la app, corré npx expo export --platform web desde apps/mobile.

SonarCloud analiza cada PR con análisis automático. La configuración está en .sonarcloud.properties. apps/mobile/src/data/ queda fuera de la detección de duplicados porque es contenido estático del plan, no lógica.

El diario es de un solo usuario y usa un archivo JSON con escritura atómica. Si no fijaste el inicio del plan, la semana se cuenta desde tu primera serie registrada. Cada semana admite un registro; guardar de nuevo lo reemplaza. Este MVP requiere conexión al servidor para guardar cambios. Las cámaras requieren permisos y, en web fuera de localhost, un origen HTTPS.

## UI de la app

- **Estilos:** NativeWind (Tailwind) con `className`. Los colores, radios y fuentes viven en `packages/shared/src/tokens.json` y los comparten la app y el preset de Tailwind. No uses `StyleSheet` ni objetos `style` salvo para valores calculados en tiempo de ejecución.
- **Componentes base:** `apps/mobile/src/components/ui.tsx` (`T`, `Card`, `Button` con `loading`, `Field` con `error`, `Sheet` arrastrable, `ListItem` animado, `ProgressBar` animada).
- **Movimiento:** Reanimated 4 y Gesture Handler. Las animaciones responden a acciones (entrar o salir de una lista, abrir una hoja, confirmar) y respetan la preferencia de reducir movimiento del sistema. expo-haptics da la respuesta táctil al tocar, guardar o fallar.
- **Datos:** TanStack Query en `src/state.tsx`. Las altas y bajas son optimistas y se revierten si el servidor falla.
- **Formularios:** react-hook-form con los esquemas zod de `@sumo/shared`, que reflejan los límites del servidor.
- **Listas e imágenes:** FlashList para listas largas, expo-image para las fotos y react-native-keyboard-controller para el teclado.
- **Formato y pruebas:** `npm run format` (Prettier ordena las clases de Tailwind) y `npm test` (Jest con jest-expo y Testing Library).

## CI y seguridad

- Cada PR corre la CI (`.github/workflows/ci.yml`). El job de Go corre gofmt, vet y las pruebas con -race. El job de mobile corre typecheck, lint, el chequeo de formato, las pruebas y el export web. El job de web corre astro check y el build. La revisión de dependencias bloquea las que traen vulnerabilidades altas. SonarCloud revisa calidad y duplicación.
- main está protegida: los cambios entran solo por PR con todos los checks en verde, y no admite force push ni borrado.
- Las actions están fijadas por SHA y los workflows usan permisos de solo lectura. Dependabot propone actualizaciones semanales. CodeQL y OpenSSF Scorecard corren sobre main.
- Para reportar vulnerabilidades, seguí [SECURITY.md](SECURITY.md).

## Web de marketing en Vercel

En Vercel, importá el repositorio y configurá Root Directory en apps/web. Vercel detecta Astro y los npm workspaces. Cuando tengas el dominio, definí SITE_URL en las variables del proyecto. Antes de publicar en las tiendas, completá contactEmail en apps/web/src/site.ts.

## Licencia

Sumo se distribuye bajo la [licencia MIT](LICENSE). El código base de Expo conserva su [aviso de licencia](apps/mobile/LICENSE).
