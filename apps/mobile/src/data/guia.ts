// Contenido de la guía «Fuerza y definición» (plan de 8 semanas).
// Fuente: PDF de la rutina de cinco días. Las fotos y los mapas musculares no se incluyen.

// video: URL de un MP4 propio o con licencia (opcional). Sin video, la ficha muestra solo los pasos.
export type Ficha = {
  id: string;
  name: string;
  days: string;
  target: string;
  steps: string[];
  primary: string;
  secondary: string;
  tip: string;
  video?: string;
};
export type Section = {title: string; body: string};

export const fichas: Ficha[] = [
  {
    id: '01',
    name: 'Press inclinado con mancuernas',
    days: 'Lun',
    target: '4 × 6-10',
    steps: [
      'Incliná el respaldo unos 20-30°. Apoyá los pies y llevá las mancuernas a ambos lados del pecho.',
      'Con muñecas sobre los codos, empujá hacia arriba. Mantené los hombros apoyados.',
      'Bajá despacio hasta recuperar la posición inicial.',
    ],
    primary: 'Pectoral mayor, con énfasis en la parte superior.',
    secondary: 'Hombro anterior y tríceps.',
    tip: 'Evitá abrir los codos en cruz. Elegí un ángulo cómodo para los hombros.',
  },
  {
    id: '02',
    name: 'Dominadas neutras',
    days: 'Lun',
    target: '4 × 5-8',
    steps: [
      'Elegí agarres paralelos, con las palmas enfrentadas.',
      'Desde los brazos extendidos, llevá los codos hacia abajo y acercá el pecho al agarre.',
      'Descendé con control, sin balancearte.',
    ],
    primary: 'Dorsal ancho, a los lados de la espalda.',
    secondary: 'Bíceps, antebrazos y trapecio.',
    tip: 'Usá asistencia si perdés recorrido. Si la rodilla duele al arrodillarte en la máquina, usá un jalón neutro.',
  },
  {
    id: '03',
    name: 'Elevaciones laterales',
    days: 'Lun · Vie',
    target: 'Lun 3 × 12-20 / Vie 2 × 12-20',
    steps: [
      'Parate erguido con una mancuerna en cada mano y los codos apenas flexionados.',
      'Elevá los brazos hacia afuera y un poco hacia delante, hasta cerca de la altura de los hombros.',
      'Frená un instante y bajá sin dejar caer el peso.',
    ],
    primary: 'Deltoides medio, en el lateral del hombro.',
    secondary: 'Trapecio y otros músculos que guían la escápula.',
    tip: 'Si necesitás impulso del tronco o encogés los hombros para completar la serie, bajá la carga.',
  },
  {
    id: '04',
    name: 'Crunch en máquina',
    days: 'Lun',
    target: '3 × 10-15',
    steps: [
      'Ajustá el asiento para apoyar pies, espalda y brazos en los soportes de tu máquina.',
      'Exhalá y acercá las costillas a la pelvis. Dejá que se redondee suavemente el tronco.',
      'Volvé despacio sin soltar la tensión de golpe.',
    ],
    primary: 'Recto abdominal, en la parte frontal del abdomen.',
    secondary: 'Oblicuos a ambos lados de la cintura.',
    tip: 'Usá las manos para acompañar. Si tirás con el cuello o los brazos, reducí el peso.',
  },
  {
    id: '05',
    name: 'Remo con pecho apoyado',
    days: 'Lun · Vie',
    target: 'Lun 3 × 8-12 / Vie 4 × 8-12',
    steps: [
      'Apoyá el pecho sobre el banco inclinado, afirmá los pies y dejá las mancuernas bajo los hombros.',
      'Llevá los codos hacia las costillas. Acercá suavemente los omóplatos al final del recorrido.',
      'Extendé los brazos sin despegar el pecho.',
    ],
    primary: 'Dorsales, romboides y trapecio medio.',
    secondary: 'Bíceps y parte posterior del hombro.',
    tip: 'Mantené el cuello alineado con la espalda. Evitá levantar la cabeza para mirar al frente.',
  },
  {
    id: '06',
    name: 'Tríceps con cuerda',
    days: 'Lun',
    target: '2 × 10-15',
    steps: [
      'Tomá la cuerda en la polea alta. Mantené los codos cerca de las costillas y las muñecas rectas.',
      'Empujá los extremos hacia abajo y separalos apenas al terminar la extensión.',
      'Volvé lentamente, sin mover los brazos hacia delante.',
    ],
    primary: 'Tríceps, en la parte de atrás del brazo.',
    secondary: 'Antebrazos y abdomen estabilizan.',
    tip: 'El movimiento sale de los codos. Si tenés que volcar el torso sobre la cuerda, usá menos peso.',
  },
  {
    id: '07',
    name: 'Bicicleta fija',
    days: 'Lun · Mié · Jue · Vie',
    target: 'Según el día / Miércoles 15 min de base',
    steps: [
      'Con el pedal abajo, buscá una leve flexión de rodilla sin balancear la pelvis.',
      'Pedaleá con poca resistencia. Mantené las manos relajadas y el torso cómodo.',
      'Usá un ritmo al que todavía puedas hablar en frases.',
    ],
    primary: 'Cuádriceps y glúteos al empujar el pedal.',
    secondary: 'Isquiotibiales y pantorrillas.',
    tip: 'Si aparece dolor, frená. Podés usar el ergómetro de brazos de la ficha 33 si te resulta cómodo.',
  },
  {
    id: '08',
    name: 'Caminata en plano',
    days: 'Lun · Mar · Vie',
    target: '10-18 min según el día',
    steps: [
      'Empezá con la cinta sin inclinación o elegí un recorrido llano. Mirá al frente.',
      'Caminá con pasos naturales. Dejá que los brazos acompañen el movimiento.',
      'Aumentá el ritmo solo si podés seguir conversando.',
    ],
    primary: 'Glúteos y pantorrillas.',
    secondary: 'Cuádriceps, isquiotibiales y tibial anterior.',
    tip: 'Si la rodilla cambia tu pisada, terminá la caminata. El cardio extra es opcional.',
  },
  {
    id: '09',
    name: 'Sentadilla goblet con pesa rusa',
    days: 'Mar · Jue',
    target: 'Mar 3 × 8-12 / Jue solo como alternativa',
    steps: [
      'Sostené la pesa por los costados del asa, pegada al pecho. Afirmá toda la planta del pie.',
      'Flexioná cadera y rodillas siguiendo la dirección de los pies. Bajá solo hasta donde estés cómodo.',
      'Empujá el piso para volver a ponerte de pie.',
    ],
    primary: 'Cuádriceps y glúteo mayor.',
    secondary: 'Aductores y abdomen estabilizan el movimiento.',
    tip: 'Conservá el recorrido que ya toleraste. Empezá con dos series.',
  },
  {
    id: '10',
    name: 'Peso muerto rumano',
    days: 'Mar',
    target: '3 × 6-10',
    steps: [
      'Parate con la barra delante de los muslos. Flexioná apenas las rodillas y sostené esa posición.',
      'Llevá la cadera atrás con la barra cerca de las piernas hasta sentir tensión detrás de los muslos.',
      'Extendé la cadera hasta quedar erguido.',
    ],
    primary: 'Isquiotibiales y glúteo mayor.',
    secondary: 'Erectores de la columna, antebrazos y abdomen.',
    tip: 'La barra no necesita tocar el piso. Terminá la bajada antes de redondear la espalda.',
  },
  {
    id: '11',
    name: 'Curl femoral sentado',
    days: 'Mar',
    target: '3 × 10-15',
    steps: [
      'Alineá la rodilla con el eje de la máquina y apoyá el rodillo detrás de la pierna, sobre el tobillo.',
      'Llevá los talones hacia abajo y atrás sin despegar la cadera ni empujar con la espalda.',
      'Volvé despacio hasta una extensión cómoda.',
    ],
    primary: 'Isquiotibiales, detrás del muslo.',
    secondary: 'El gastrocnemio ayuda a flexionar la rodilla.',
    tip: 'Si sentís dolor en la articulación, frená. Revisá la posición del asiento y la carga antes de repetir.',
  },
  {
    id: '12',
    name: 'Gemelos de pie',
    days: 'Mar',
    target: '3 × 12-20',
    steps: [
      'Apoyá el antepié en la plataforma y sujetate. Mantené las rodillas extendidas, sin trabarlas.',
      'Subí los talones sin desplazar los tobillos hacia afuera. Hacé una pausa arriba.',
      'Bajá lentamente hasta un estiramiento cómodo.',
    ],
    primary: 'Gastrocnemio, la parte más visible de la pantorrilla.',
    secondary: 'Sóleo, por debajo del gastrocnemio.',
    tip: 'Si la máquina te incomoda, empezá con tu peso y un apoyo estable. Evitá los rebotes.',
  },
  {
    id: '13',
    name: 'Prensa de piernas',
    days: 'Mar · Jue',
    target: 'Mar opcional 2 × 10-15 / Jue 4 × 8-12',
    steps: [
      'Apoyá la pelvis y la espalda. Poné los pies sobre la plataforma y ajustá los topes de seguridad.',
      'Flexioná las rodillas siguiendo la línea de los pies. Frená antes de que se levante la pelvis.',
      'Empujá con todo el pie, sin bloquear las rodillas.',
    ],
    primary: 'Cuádriceps y glúteo mayor.',
    secondary: 'Aductor mayor, en la cara interna del muslo.',
    tip: 'Semana 1, omití la prensa del martes. El jueves probá dos series livianas sin dolor. Si molesta, frená.',
  },
  {
    id: '14',
    name: 'Abducción de cadera',
    days: 'Mar',
    target: '2 × 15-20',
    steps: [
      'Apoyá espalda y pies. Ajustá las almohadillas por fuera de los muslos, sin presión en la rodilla.',
      'Abrí las piernas desde las caderas sin inclinar el tronco. Sostené un instante.',
      'Juntá las piernas de forma lenta y controlada.',
    ],
    primary: 'Glúteos medio y menor, al costado de la cadera.',
    secondary: 'Parte superior del glúteo mayor y tensor de la fascia lata.',
    tip: 'Si para abrir más tenés que girar la pelvis, acortá el recorrido. Priorizá un movimiento cómodo.',
  },
  {
    id: '15',
    name: 'Clean y press estricto',
    days: 'Mié',
    target: '3 series por lado / 1 clean + 5 presses',
    steps: [
      'Con la pesa entre los pies, extendé la cadera y guiá la pesa cerca del cuerpo.',
      'Pasá la mano por el asa y recibí la pesa suavemente sobre el antebrazo, junto al hombro.',
      'Hacé 5 presses sin impulso de piernas. Volvé al hombro tras cada repetición. Cambiá de lado.',
    ],
    primary: 'Glúteos en el clean. Hombro y tríceps en el press.',
    secondary: 'Isquiotibiales, abdomen y antebrazos.',
    tip: 'Si el clean molesta, pasá al press sentado de la ficha 31. No dejes que la pesa golpee la muñeca.',
  },
  {
    id: '16',
    name: 'Caminata con una pesa rusa',
    days: 'Mié',
    target: '3 × 25 m por lado',
    steps: [
      'Sostené una pesa a un costado. Alineá hombros y caderas y mantené la mirada al frente.',
      'Caminá 25 metros con pasos cortos, sin inclinarte ni dejar que la pesa se balancee.',
      'Apoyá la pesa con control y repetí del otro lado.',
    ],
    primary: 'Oblicuos y cuadrado lumbar resisten la inclinación.',
    secondary: 'Agarre, trapecio y glúteo medio.',
    tip: 'Si la rodilla molesta o cambia tu pisada, frená. Usá el Pallof sentado de la ficha 32 en su lugar.',
  },
  {
    id: '17',
    name: 'Curl de bíceps con mancuernas',
    days: 'Mié',
    target: '2 × 10-15',
    steps: [
      'Tomá las mancuernas con las palmas hacia delante. Mantené los brazos cerca del torso.',
      'Doblá los codos y llevá las mancuernas hacia los hombros sin mover los brazos hacia delante.',
      'Bajá con control hasta estirar los codos.',
    ],
    primary: 'Bíceps braquial y braquial, en la cara anterior del brazo.',
    secondary: 'Braquiorradial y músculos del agarre.',
    tip: 'Evitá impulsarte con la cadera. Si el tronco se mueve para iniciar la repetición, bajá la carga.',
  },
  {
    id: '18',
    name: 'Tríceps en polea con barra',
    days: 'Mié',
    target: '2 × 10-15',
    steps: [
      'Agarrá la barra de la polea alta con las palmas hacia abajo. Mantené las muñecas rectas.',
      'Extendé los codos y acercá la barra a los muslos, sin llevar los hombros hacia delante.',
      'Controlá la subida y mantené los codos en su sitio.',
    ],
    primary: 'Tríceps, en la parte de atrás del brazo.',
    secondary: 'Antebrazos y abdomen estabilizan.',
    tip: 'Podés alternar con el curl de bíceps. Hacé una pausa de 45-60 segundos después de completar los dos.',
  },
  {
    id: '19',
    name: 'Press Pallof en polea',
    days: 'Mié',
    target: '2 × 10 por lado',
    steps: [
      'Ubicate de costado a la polea a la altura del pecho. Sostené la manija con ambas manos.',
      'Empujá al frente sin dejar que la polea gire el tronco. Pausá un segundo y respirá.',
      'Volvé al pecho. Al terminar la serie, cambiá de lado.',
    ],
    primary: 'Oblicuos y abdomen profundo resisten el giro del tronco.',
    secondary: 'Glúteos y hombros sostienen la posición.',
    tip: 'Si la posición de pie incomoda a la rodilla, usá un banco firme y la variante de la ficha 32.',
  },
  {
    id: '20',
    name: 'Vuelos posteriores con apoyo',
    days: 'Mié',
    target: '3 × 12-20',
    steps: [
      'Apoyá el pecho en un banco inclinado. Dejá las mancuernas abajo con los codos algo flexionados.',
      'Abrí los brazos hacia los lados, conservando el ángulo del codo hasta alinearlos con el torso.',
      'Volvé lentamente sin despegar el pecho.',
    ],
    primary: 'Deltoides posterior, detrás del hombro.',
    secondary: 'Romboides y trapecio medio entre los omóplatos.',
    tip: 'Si doblás demasiado los codos, se parece a un remo. Aligerá el peso para poder abrir los brazos.',
  },
  {
    id: '21',
    name: 'Swing ruso a dos manos',
    days: 'Jue',
    target: '4 × 6 / Descanso de 60-90 s',
    steps: [
      'Tomá el asa con las dos manos. Llevá la cadera atrás y pasá la pesa entre los muslos.',
      'Extendé la cadera con rapidez. Dejá que la pesa flote hasta la altura del pecho, sin tirar con los brazos.',
      'Esperá a que la pesa vuelva hacia vos antes de llevar la cadera atrás. Frená si perdés velocidad.',
    ],
    primary: 'Glúteo mayor e isquiotibiales aceleran la cadera.',
    secondary: 'Abdomen, zona lumbar y agarre estabilizan.',
    tip: 'Primero probá la bisagra sin peso. Si duele al acelerar, omití el swing. Evitá arquear la espalda al terminar.',
  },
  {
    id: '22',
    name: 'Hip thrust con barra',
    days: 'Jue',
    target: '3 × 8-12',
    steps: [
      'Usá un banco firme bajo los omóplatos. Colocá una protección entre la barra y la cadera.',
      'Empujá el piso con ambos pies. Elevá la pelvis hasta alinear hombros, caderas y rodillas.',
      'Pausá un segundo arriba y bajá lentamente.',
    ],
    primary: 'Glúteo mayor al extender la cadera.',
    secondary: 'Isquiotibiales, cuádriceps y abdomen.',
    tip: 'Evitá terminar arqueando la zona lumbar. Ajustá la distancia de los pies para que la rodilla esté cómoda.',
  },
  {
    id: '23',
    name: 'Curl femoral acostado',
    days: 'Jue',
    target: '3 × 10-15',
    steps: [
      'Alineá las rodillas con el eje de la máquina. El rodillo va sobre la parte baja de las pantorrillas.',
      'Flexioná las rodillas y acercá los talones hacia los glúteos hasta donde estés cómodo.',
      'Bajá sin dejar que las placas choquen.',
    ],
    primary: 'Isquiotibiales, en la parte posterior del muslo.',
    secondary: 'El gastrocnemio también flexiona la rodilla.',
    tip: 'Si elevás la cadera, reducí la carga. Si duele la flexión, frená. La variante sentada figura en la ficha 11.',
  },
  {
    id: '24',
    name: 'Extensión de cuádriceps',
    days: 'Jue',
    target: '2 × 12-15 / Opcional desde la semana 2',
    steps: [
      'Alineá la rodilla con el eje de la máquina. Ajustá el rodillo encima del tobillo, sobre la tibia.',
      'Extendé las piernas con poca carga y solo dentro de un recorrido indoloro.',
      'Bajá despacio sin separar la cadera del asiento.',
    ],
    primary: 'Cuádriceps, en la parte de delante del muslo.',
    secondary: 'El abdomen ayuda a mantener estable el tronco.',
    tip: 'No fuerces la extensión final. Si hay molestias, omití este extra y consultá con kinesiología.',
  },
  {
    id: '25',
    name: 'Gemelos sentado',
    days: 'Jue',
    target: '3 × 12-20',
    steps: [
      'Apoyá los antepiés. Ajustá la almohadilla sobre los muslos, sin presionar las rótulas.',
      'Empujá desde la parte delantera del pie para elevar los talones. Hacé una pausa arriba.',
      'Bajá de forma lenta hasta un estiramiento cómodo.',
    ],
    primary: 'Sóleo, el músculo profundo de la pantorrilla.',
    secondary: 'El gastrocnemio también participa.',
    tip: 'Mantené las rodillas flexionadas y los pies alineados. Evitá el rebote en la parte baja.',
  },
  {
    id: '26',
    name: 'Press plano con mancuernas',
    days: 'Vie',
    target: '4 × 6-10',
    steps: [
      'Apoyá la cabeza, los hombros y la cadera en el banco. Mantené los pies firmes.',
      'Con las muñecas sobre los codos, empujá ambas mancuernas hasta extender los brazos.',
      'Bajá lentamente a los lados del pecho.',
    ],
    primary: 'Pectoral mayor, en el pecho.',
    secondary: 'Tríceps y parte anterior del hombro.',
    tip: 'Evitá chocar las mancuernas arriba o forzar el estiramiento abajo. Podés alternar con el remo.',
  },
  {
    id: '27',
    name: 'Jalón al pecho',
    days: 'Vie',
    target: '2 × 8-12',
    steps: [
      'Ajustá el apoyo sobre los muslos. Para el jalón neutro, usá un agarre con las palmas enfrentadas.',
      'Llevá los codos hacia abajo y acercá la barra a la parte alta del pecho con el torso estable.',
      'Dejá que la barra suba lentamente hasta estirar los brazos.',
    ],
    primary: 'Dorsal ancho y redondo mayor.',
    secondary: 'Bíceps, trapecio y antebrazos.',
    tip: 'El lunes podés usar el agarre neutro. Llevá el agarre al pecho sin tironear.',
  },
  {
    id: '28',
    name: 'Crunch inverso en banco',
    days: 'Vie',
    target: '2 × 10-15',
    steps: [
      'Acostate en un banco plano o en una colchoneta. Flexioná las caderas y rodillas unos 90°.',
      'Exhalá y despegá apenas la pelvis. Mantené la parte alta de la espalda apoyada.',
      'Bajá vértebra a vértebra y frená antes de tomar impulso.',
    ],
    primary: 'Recto abdominal, al enrollar la pelvis hacia las costillas.',
    secondary: 'Oblicuos y musculatura profunda del abdomen.',
    tip: 'Alcanza con despegar la pelvis unos centímetros sin cargar el cuello.',
  },
  {
    id: '29',
    name: 'Aperturas en polea',
    days: 'Vie',
    target: '2 × 12-15',
    steps: [
      'Tomá una manija a cada lado. Adelantá un pie si te resulta cómodo, sin hacer una estocada.',
      'Con los codos apenas flexionados, cerrá los brazos en arco delante del pecho.',
      'Volvé hasta sentir un estiramiento cómodo.',
    ],
    primary: 'Pectoral mayor, que acerca los brazos al centro.',
    secondary: 'Hombro anterior y abdomen.',
    tip: 'Conservá el ángulo de los codos. Si te molesta la posición escalonada, apoyá los pies en paralelo.',
  },
  {
    id: '30',
    name: 'Curl martillo',
    days: 'Vie',
    target: '2 × 10-15',
    steps: [
      'Sostené las mancuernas con las palmas enfrentadas, como si agarraras dos martillos.',
      'Flexioná los codos manteniendo los pulgares hacia arriba y las muñecas alineadas.',
      'Bajá con control hasta estirar los brazos.',
    ],
    primary: 'Braquiorradial y braquial, entre antebrazo y brazo.',
    secondary: 'El bíceps también ayuda a flexionar el codo.',
    tip: 'La diferencia con el curl del miércoles es el agarre. Mantené el torso quieto durante la serie.',
  },
  {
    id: '31',
    name: 'Press sentado con mancuernas',
    days: 'Mié · alternativa',
    target: 'Alternativa al clean y press / 3 × 5',
    steps: [
      'Sentate con respaldo alto y apoyá los pies. Colocá las mancuernas junto a los hombros.',
      'Empujá hacia arriba sin arquear la espalda ni usar las piernas para tomar impulso.',
      'Bajá despacio a una altura cómoda para los hombros.',
    ],
    primary: 'Deltoides, sobre todo su parte anterior.',
    secondary: 'Tríceps y trapecio.',
    tip: 'Reemplaza el bloque de clean y press. Elegí una carga con la que te queden tres repeticiones posibles.',
  },
  {
    id: '32',
    name: 'Press Pallof sentado',
    days: 'Mié · alternativa',
    target: '2 × 10 por lado',
    steps: [
      'Sentate de costado a la polea, en un banco estable. Ubicá el cable a la altura del esternón.',
      'Con las dos manos juntas, alejá la manija del pecho sin girar los hombros ni la pelvis.',
      'Volvé con control. Hacé ambos lados.',
    ],
    primary: 'Oblicuos y abdomen profundo resisten la rotación.',
    secondary: 'Los hombros sostienen los brazos al frente.',
    tip: 'Si reemplaza la caminata con pesa, contalo como el trabajo de Pallof del día. No hace falta repetirlo.',
  },
  {
    id: '33',
    name: 'Bicicleta de brazos',
    days: 'Mié · alternativa',
    target: 'Alternativa a la bici / 15 min o menos',
    steps: [
      'Ajustá el asiento para alinear el eje con tus hombros. Apoyá los pies de forma cómoda.',
      'Girá las manivelas con poca resistencia sin estirar por completo los codos.',
      'Subí el ritmo de a poco mientras puedas conversar y mantener el tronco estable.',
    ],
    primary: 'Hombros, bíceps y tríceps mueven las manivelas.',
    secondary: 'Pecho y espalda colaboran en el empuje y la tracción.',
    tip: 'Si los hombros ya están cansados por los presses, acortá la sesión en lugar de forzar el ritmo.',
  },
];

export function fichaFor(exerciseId: string): Ficha | undefined {
  const alias: Record<string, string> = {
    'jalon-neutro': '27',
    'cardio-extra': '07',
    'cardio-mixto': '07',
  };
  return fichas.find((f) => f.id === (alias[exerciseId] ?? exerciseId));
}

/** Resumen de cada día para la vista Semana y textos del detalle del día. */
export const dias: Record<number, {summary: string; intro: string; tip: Section}> = {
  1: {
    summary: 'Press inclinado, dominadas y abdomen con carga.',
    intro: 'Calentá 5 min. Alterná press y tirón con pausas de 75-90 s.',
    tip: {
      title: 'Si llegás cansado',
      body: 'Cambiá las dominadas por jalón neutro. Hacé 3 × 8-12, o 2 × 10-12 livianas si estás muy cansado.',
    },
  },
  2: {
    summary: 'Sentadilla con pesa rusa y peso muerto rumano.',
    intro: '5 min suaves y 2 series de prueba de sentadilla, de menos a más.',
    tip: {
      title: 'La sentadilla como referencia',
      body: 'Ya toleraste la goblet. Conservá esa profundidad y empezá con margen. Si duele, cortá ese ejercicio. Dejá afuera las estocadas mientras siga la molestia.',
    },
  },
  3: {
    summary: 'Press a una mano, caminata con carga y cardio.',
    intro: '5 min de movilidad de hombros, cardio suave y press liviano.',
    tip: {
      title: 'Un día de trabajo moderado',
      body: 'Dejá 3 repeticiones en reserva. Si el clean molesta, hacé press sentado (31). Si duele caminar con carga, hacé Pallof sentado (32).',
    },
  },
  4: {
    summary: 'Potencia de cadera, prensa y glúteos.',
    intro: '5 min suaves, bisagras de cadera sin peso y una serie liviana.',
    tip: {
      title: 'Cuándo cambiar el ejercicio',
      body: 'Si la bisagra rápida duele, omití el swing. Si la prensa molesta, volvé a la goblet solo si sigue sin dolor. Dejá el snatch para más adelante.',
    },
  },
  5: {
    summary: 'Remo, press plano, hombros y control de pelvis.',
    intro: '5 min de cardio suave y 1 serie liviana de remo y de press.',
    tip: {
      title: 'Cuándo progresar en abdomen',
      body: 'Cuando controles las 15 repeticiones del crunch inverso, pausá 2 segundos arriba. Para el crunch del lunes, usá la misma regla de carga que en el press.',
    },
  },
};

export const plan = {
  name: 'Fuerza y definición',
  weeks: 8,
  intro:
    'Cinco días para ganar músculo y reducir grasa. El foco está en espalda, hombros y pecho superior, con dos días de piernas y tres de abdomen.',
  minutes:
    'Base de 40 min con entrada en calor. Sumá extras en orden hasta llegar a 75 min. Si vas justo, sacá extras y mantené los descansos.',
  weekend: 'Descanso o paseo cómodo',
};

export const cargas: {sections: Section[]; highlight: Section; knee: Section; urgent: string} = {
  sections: [
    {
      title: 'Primera semana',
      body: 'Usá cargas conocidas y dejá 3 repeticiones posibles al final de cada serie. Probá la prensa y la goblet con solo 2 series cada una. Saltá los extras de cuádriceps.',
    },
    {
      title: 'Desde la segunda semana',
      body: 'Si la rodilla sigue sin dolor al día siguiente, sumá una serie por semana de goblet y prensa hasta el total indicado. Dejá 1-2 repeticiones en reserva en musculación. En swings y cleans, frená al perder velocidad o técnica.',
    },
    {
      title: 'Pausas y fatiga',
      body: 'Descansá 2 min en los ejercicios grandes y 60-90 s en los demás, salvo indicación del día. En los unilaterales hacé ambos lados y luego descansá. Si rendís menos dos veces seguidas, quitá extras por una semana.',
    },
  ],
  highlight: {
    title: 'Cuándo subir la carga',
    body: 'En un press de 4 × 6-10, si lograste 10, 10, 9 y 8, mantené el peso. Cuando hagas 10 en las cuatro con margen, subí el mínimo disponible y volvé a 6-8. Nunca subas si duele.',
  },
  knee: {
    title: 'Si la rodilla sigue molestando',
    body: 'Pedí una evaluación con kinesiología antes de subir cargas. Suspendé el movimiento que duela. Si al otro día estás peor, no repitas esa carga ni ese recorrido.',
  },
  urgent:
    'Buscá atención urgente si la rodilla se bloquea, falla, se hincha mucho, duele intensamente o no podés apoyar el peso.',
};

export const meta: {example: string; sections: Section[]; note: Section} = {
  example: 'Un punto de partida. Por ejemplo, cuatro comidas de unos 40 g de proteína.',
  sections: [
    {
      title: 'Cómo ajustar la alimentación',
      body: 'Si querés bajar grasa, buscá un déficit pequeño. Mantené la proteína y achicá una porción de algún extra habitual. Comer muy poco puede limitar la ganancia muscular.',
    },
    {
      title: 'Qué mirar cada semana',
      body: 'Medí la cintura en el mismo punto y a la misma hora. Anotá el promedio de tres pesajes matutinos y tu primera serie de press. Compará cada 3-4 semanas.',
    },
    {
      title: 'Cómo leer la tendencia',
      body: 'Si la cintura baja y la fuerza se mantiene o sube, seguí igual aunque la balanza cambie poco. Si peso y cintura se mantienen 3-4 semanas y querés bajar grasa, revisá las porciones o sumá 10 min de cardio dos días si no duele.',
    },
  ],
  note: {
    title: 'Lo que estos datos no miden',
    body: 'Si baja tu cintura y pasás de 8 a 10 repeticiones con igual carga, vas bien aunque la balanza no cambie. Estos datos no miden cuántos kilos de músculo ganaste.',
  },
};

export const avances: {
  intro: string;
  stages: {from: number; to: number; title: string; body: string}[];
  adjust: Section;
} = {
  intro:
    'Buscamos reducir grasa y ganar o conservar músculo. En 40 estudios, la primera mejora de fuerza se midió en promedio a las 4,3 semanas. Tu ritmo puede variar.',
  stages: [
    {
      from: 1,
      to: 2,
      title: 'Fijá el punto de partida',
      body: 'Registrá carga y repeticiones en cada sesión. Observá la técnica y la rodilla al día siguiente. Medí la cintura cada semana. Sacá fotos de frente, perfil y espalda.',
    },
    {
      from: 3,
      to: 4,
      title: 'Buscá avances en fuerza',
      body: 'Compará el press y el remo a igual técnica y esfuerzo. Una repetición más con el mismo peso ya cuenta. Revisá la tendencia de cintura y repetí las fotos.',
    },
    {
      from: 5,
      to: 8,
      title: 'Revisá el cambio físico',
      body: 'En la semana 8, compará fotos con igual luz y postura. Podrías ver cambios en la cintura y el torso. Si son sutiles, repetí en la semana 12. La fuerza suele avanzar antes.',
    },
  ],
  adjust: {
    title: 'Cuándo conviene ajustar',
    body: 'Si en 3-4 semanas la cintura y el rendimiento siguen iguales, revisá primero la constancia, las porciones y el descanso. Si perdés fuerza o te duele la rodilla, evitá aumentar la exigencia.',
  },
};
