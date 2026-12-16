# Sumo

MVP personal con Expo y Go. Incluye una rutina de cinco días, escáner de comidas, registro de series y consultas sobre tu progreso. Usa el horario de Buenos Aires.

## Arranque en la computadora

Requisitos: Node.js 22 LTS o posterior, npm y Go 1.22 o posterior.

    cd server
    go run .

En otra terminal, desde la raíz del proyecto:

    cd mobile
    npm ci
    npm run web

Abrí la URL que indica Expo. La app se conecta a http://127.0.0.1:8080. El servidor crea server/data/diario.json al guardar el primer registro. Respaldá ese archivo para conservar el historial.

## Probar en el celular

Conectá el celular y la computadora a la misma Wi-Fi privada. Iniciá Go con un código de acceso largo elegido para tu prueba:

    cd server
    APP_ADDR=0.0.0.0:8080 APP_TOKEN='reemplazar-por-codigo-largo' go run .

En mobile/.env.local, configurá la IP local de tu computadora y el mismo código:

    EXPO_PUBLIC_API_URL=http://192.168.1.10:8080
    EXPO_PUBLIC_APP_TOKEN=reemplazar-por-codigo-largo

Corré npx expo start --lan desde mobile y escaneá el QR con Expo Go compatible con SDK 58. Serví la API por HTTPS si la probás fuera de localhost o de tu red privada. El código EXPO_PUBLIC_APP_TOKEN queda accesible al cliente y solo sirve como acceso del prototipo. La clave de OpenAI se configura exclusivamente en Go.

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
| DELETE | /api/{meals,sets}/{id} | Eliminar registro |
| GET | /api/products/{barcode} | Buscar código |
| POST | /api/scan | Analizar una foto en base64 |
| POST | /api/chat | Consultar progreso |

En server, ejecutá go test -race ./... y go vet ./.... Las pruebas de proveedores externos usan respuestas simuladas. En mobile, ejecutá npm run typecheck, npm run lint y npx expo export --platform web.

El diario es de un solo usuario y usa un archivo JSON con escritura atómica. Este MVP requiere conexión al servidor para guardar cambios. Las cámaras requieren permisos y, en web fuera de localhost, un origen HTTPS.

## CI y seguridad

- Cada PR corre la CI (`.github/workflows/ci.yml`). El job de Go corre gofmt, vet y las pruebas con -race. El job de mobile corre typecheck, lint y el export web. La revisión de dependencias bloquea las que traen vulnerabilidades altas. SonarCloud revisa calidad y duplicación.
- main está protegida: los cambios entran solo por PR con todos los checks en verde, y no admite force push ni borrado.
- Las actions están fijadas por SHA y los workflows usan permisos de solo lectura. Dependabot propone actualizaciones semanales. CodeQL y OpenSSF Scorecard corren sobre main.
- Para reportar vulnerabilidades, seguí [SECURITY.md](SECURITY.md).

## Licencia

Sumo se distribuye bajo la [licencia MIT](LICENSE). El código base de Expo conserva su [aviso de licencia](mobile/LICENSE).
