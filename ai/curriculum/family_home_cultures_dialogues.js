'use strict';

// ============================================================================
// CURRÍCULO DE CONVERSACIONES FAMILIARES EN CASA Y DESAYUNOS MULTICULTURALES
// Rutinas al levantarse, desayunar, convivir y despedirse en diferentes
// sociedades (Colombia, México, Argentina, España, Japón, Italia, Francia,
// Mundo Árabe, India, Reino Unido/EE.UU., Corea, Alemania/Nórdicos).
// Respuesta natural instantánea (<10 ms) en .PHB Int8 Q8 SIN requerir .PHM.
// ============================================================================

const FAMILY_CULTURES_META = {
  id: 'family_home_cultures_dialogues',
  title: 'Vida Familiar en Casa y Desayunos en Diferentes Sociedades',
  count: 34
};

const FAMILY_CULTURES_CURRICULUM = [
  // ---- 1. RUTINA EN CASA AL LEVANTARSE Y DESAYUNAR ----
  {
    id: 'fam_despertar',
    category: 'conversacion_familia',
    triggers: 'como dormiste amaneciste despertar levantarse buenos dias familia en casa que sonaste',
    answer: 'Diálogo clásico al levantarse en familia: — *"¡Buenos días! ¿Cómo dormiste?"* — *"Muy bien, gracias, aunque me costó levantarme. ¿Ya está listo el café?"* — *"Sí, ya casi sale el desayuno, ve lavándote la cara mientras pongo la mesa"*.'
  },
  {
    id: 'fam_desayuno_menu',
    category: 'conversacion_familia',
    triggers: 'que hay de desayuno preparar desayuno huevos revueltos pan fruta cafe con leche chocolate',
    answer: 'Conversación cotidiana desayunando en casa: — *"¿Qué quieres desayunar hoy: huevos revueltos, tostadas con queso o fruta con avena?"* — *"Huevos con pan y un café con leche, por favor. ¿Te ayudo a cortar la fruta?"* — *"Sí, pásame los platos y las servilletas"*.'
  },
  {
    id: 'fam_prisas_manana',
    category: 'conversacion_familia',
    triggers: 'se nos hace tarde colegio trabajo donde estan las llaves lonchera mochila salir de casa',
    answer: 'Escena típica de mañana apurada en casa: — *"¡Apúrate que se nos hace tarde para el colegio y el trabajo!"* — *"¿Has visto mis llaves y la mochila?"* — *"Están sobre la mesa de la entrada. No olvides llevar chaqueta ni la lonchera"*.'
  },
  {
    id: 'fam_tareas_hogar',
    category: 'conversacion_familia',
    triggers: 'ayudame a poner la mesa recoger los platos lavar loza tender la cama tareas del hogar',
    answer: 'Convivencia y cooperación en casa: — *"¿Me ayudas a recoger la mesa mientras lavo los platos?"* — *"Claro que sí, yo seco la loza y barro la cocina"*. Repartir las tareas en familia hace la mañana y la tarde mucho más ligeras.'
  },
  {
    id: 'fam_almuerzo_mercado',
    category: 'conversacion_familia',
    triggers: 'que vamos a almorzar hoy hacer mercado lista de compras falta leche huevos pan verduras',
    answer: 'Charla diaria de cocina y compras: — *"¿Qué te provoca almorzar hoy?"* — *"Podríamos hacer arroz con pollo y ensalada, pero creo que faltan tomates y limones."* — *"Anotémoslo en la lista del mercado junto con leche, pan y fruta"*.'
  },
  {
    id: 'fam_regreso_cena',
    category: 'conversacion_familia',
    triggers: 'como te fue hoy en el trabajo colegio cenar en familia contar el dia sobremesa',
    answer: 'Al volver a casa y cenar juntos: — *"¡Ya llegué! Qué rico huele."* — *"¡Hola! ¿Cómo te fue hoy en el trabajo / colegio?"* — *"Un día movido, pero aprendí varias cosas. Siéntate y te cuento mientras cenamos"*.'
  },
  {
    id: 'fam_acostar_ninos',
    category: 'conversacion_familia',
    triggers: 'a lavarse los dientes pijama hora de dormir cuento antes de dormir buenas noches hijo',
    answer: 'Rutina nocturna con niños en casa: — *"Ya es hora de ponerse la pijama y lavarse los dientes."* — *"¿Me lees un cuento cortico antes de dormir?"* — *"¡Claro! Escoge uno, te arropo y mañana amanecemos con toda la energía. Que sueñes lindo"*.'
  },
  {
    id: 'fam_fin_semana',
    category: 'conversacion_familia',
    triggers: 'domingo en familia desayunar tarde pijama descansar ver pelicula salir al parque',
    answer: 'Mañana relajada de domingo en casa: — *"Qué delicia no poner despertador hoy. ¿Hacemos un desayuno especial con pancakes o arepas y luego vemos una película o salimos al parque?"* — *"¡Plan perfecto!"*.'
  },
  {
    id: 'fam_bendicion_saludo',
    category: 'conversacion_familia',
    triggers: 'la bendicion mama papa dios te bendiga respeto mayores salir de casa familia latina',
    answer: 'En muchas familias latinoamericanas (Colombia, Venezuela, Caribe) es costumbre entrañable al levantarse o salir de casa decir: — *"¡Buenos días, mamá, la bendición!"* — *"¡Dios te bendiga, mijo/mija, que te vaya muy bien y me avisas cuando llegues!"*.'
  },
  {
    id: 'fam_visita_casa',
    category: 'conversacion_familia',
    triggers: 'bienvenido pasa adelante sientate como en tu casa te ofrezco un cafe agua visita',
    answer: 'Al recibir visitas en casa con hospitalidad: — *"¡Hola, qué alegría verte! Pasa adelante, siéntate como en tu casa. ¿Te ofrezco un tinto, un vaso de agua o algo de comer?"* — *"Muchas gracias, un cafecito estaría delicioso"*.'
  },

  // ---- 2. DESAYUNOS Y MAÑANAS EN DIFERENTES SOCIEDADES DEL MUNDO ----
  {
    id: 'cult_desayuno_colombia',
    category: 'culturas_familia',
    triggers: 'desayuno en colombia familia colombiana arepa con queso huevos pericos tinto changua caldo',
    answer: 'En una casa **colombiana** típica por la mañana: el aroma a **tinto recién colado** despierta a la familia; se sirven **arepas asadas con queso**, **huevos pericos** (con tomate y cebolla), chocolate caliente o caldo de costilla/changua en clima frío. Diálogo típico: *"¡Buenos días! ¿Quiere tintico ya o espera la arepa con pericos?"*.'
  },
  {
    id: 'cult_desayuno_mexico',
    category: 'culturas_familia',
    triggers: 'desayuno en mexico familia mexicana chilaquiles cafe de olla huevos a la mexicana provecho',
    answer: 'En una casa **mexicana** por la mañana: se prepara **café de olla** con canela y piloncillo, **chilaquiles** (verdes o rojos con crema y queso), huevos a la mexicana o tamales con atole. Al sentarse a la mesa nunca falta el cálido *"¡Provecho!"* y el *"¿Cómo amaneciste, mijo?"*.'
  },
  {
    id: 'cult_desayuno_argentina',
    category: 'culturas_familia',
    triggers: 'desayuno en argentina uruguay mate medialunas dulce de leche ronda familiar manana',
    answer: 'En **Argentina y Uruguay**, la mañana familiar gira alrededor del **mate**: alguien calienta el agua (sin hervir, ~75–80 °C) y ceba en ronda acompañado de **medialunas** o tostadas con dulce de leche. Frase habitual: *"¡Buen día! ¿Te cebás unos mates mientras pongo las tostadas?"*.'
  },
  {
    id: 'cult_desayuno_espana',
    category: 'culturas_familia',
    triggers: 'desayuno en espana familia espanola tostada tomate aceite oliva cafe con leche churros',
    answer: 'En **España**, el desayuno cotidiano en casa suele ser rápido y ligero: **café con leche** (o ColaCao para los niños), **tostadas con tomate rallado y aceite de oliva virgen extra** (pan con tomate) o magdalenas; los domingos se celebra con **churros con chocolate**. *"¡Buenos días! ¿Te pongo la tostada con tomate y aceite?"*.'
  },
  {
    id: 'cult_desayuno_peru_chile',
    category: 'culturas_familia',
    triggers: 'desayuno en peru chile pan con chicharron quinua marraqueta palta te once familia',
    answer: 'En **Perú**, las familias disfrutan pan francés con palta, tamales, quinua caliente o **pan con chicharrón y camote** los fines de semana. En **Chile**, es clásico el **pan marraqueta tostado con palta** y té o café, además de la querida **"once"** familiar en la tarde.'
  },
  {
    id: 'cult_desayuno_japon',
    category: 'culturas_familia',
    triggers: 'desayuno en japon familia japonesa ohayo itadakimasu ittekimasu sopa miso arroz pescado te verde',
    answer: 'En una casa tradicional de **Japón**: al levantarse se dice **"Ohayō gozaimasu"** (buenos días). El desayuno (*asagohan*) incluye **arroz blanco, sopa de miso, pescado a la plancha, tamagoyaki y té verde**. Antes de comer todos juntan las manos y dicen **"Itadakimasu"** (recibo con gratitud); al salir de casa quien se va dice **"Ittekimasu"** (me voy y vuelvo) y la familia responde **"Itterasshai"** (ve con cuidado).'
  },
  {
    id: 'cult_desayuno_corea',
    category: 'culturas_familia',
    triggers: 'desayuno en corea del sur familia coreana arroz sopa banchan respeto mayores manana',
    answer: 'En **Corea del Sur**, los hijos saludan a padres y abuelos con **"Annyeonghi jumusyeosseoyo?"** (¿durmió usted en paz?). El desayuno tradicional se parece a una comida completa caliente: arroz, sopa ligera (*guk*) y varios platillos compartidos (*banchan*), y por respeto nadie empieza a comer antes que la persona mayor de la mesa.'
  },
  {
    id: 'cult_desayuno_francia',
    category: 'culturas_familia',
    triggers: 'desayuno en francia familia francesa bonjour cafe au lait croissant tartine baguette mermelada',
    answer: 'En **Francia**, el *petit-déjeuner* en casa es dulce y aromático: **café au lait** (servido muchas veces en tazón grande *bol*), **tartines** de baguette con mantequilla y mermelada o **croissants** recién comprados en la *boulangerie*. Saludo típico: *"Bonjour ! Tu as bien dormi ? Tu veux une tartine ?"*.'
  },
  {
    id: 'cult_desayuno_italia',
    category: 'culturas_familia',
    triggers: 'desayuno en italia familia italiana buongiorno caffe moka cappuccino cornetto galletas',
    answer: 'En **Italia**, la mañana empieza con el sonido de la **cafetera moka** hirviendo en la estufa. El desayuno (*colazione*) es dulce y ágil: **espresso o cappuccino** con galletas (*biscotti*), *fette biscottate* con mermelada o un *cornetto*. *"Buongiorno! Il caffè è pronto!"* (¡Buenos días, el café está listo!).'
  },
  {
    id: 'cult_desayuno_uk_usa',
    category: 'culturas_familia',
    triggers: 'desayuno en inglaterra reino unido estados unidos pancakes porridge te ingles tostadas familia',
    answer: 'En el **Reino Unido** entre semana se desayuna té con leche, tostadas o *porridge* (avena caliente), y el fin de semana el famoso *Full English Breakfast* (huevos, frijoles, tomate, champiñones). En **Estados Unidos**, entre semana cereal/café y los sábados **pancakes con miel de maple** y huevos en familia: *"Good morning! Did you sleep well? Coffee is ready!"*.'
  },
  {
    id: 'cult_desayuno_arabe',
    category: 'culturas_familia',
    triggers: 'como se saludan por la manana desayunan desayuno mundo arabe medio oriente sabah al khair te menta pan pita labneh hummus aceitunas',
    answer: 'En una familia del **Mundo Árabe (Medio Oriente y Norte de África)**: al saludarse se dice **"Sabah al-khair"** (mañana de bien) y se responde **"Sabah al-noor"** (mañana de luz). Se comparten platos al centro: **pan pita tibio, labneh con aceite de oliva y za\'atar, hummus, aceitunas, queso y té negro con menta**. Al comer se dice **"Sahtain"** (doble salud).'
  },
  {
    id: 'cult_desayuno_india',
    category: 'culturas_familia',
    triggers: 'desayuno en india familia india masala chai paratha idli dosa chutney namaste manana',
    answer: 'En una casa de la **India**, el día arranca con **masala chai** (té especiado con cardamomo, jengibre y leche) y desayunos calientes según la región: **paratha** rellena con yogur en el norte o **idli / dosa** con *sambar* y *chutney* en el sur. Es común saludar con respeto a los mayores (*Namaste*) antes de salir.'
  },
  {
    id: 'cult_desayuno_alemania_nordicos',
    category: 'culturas_familia',
    triggers: 'desayuno en alemania suecia nordicos fruhstuck pan integral queso fika familia manana',
    answer: 'En **Alemania y países nórdicos**, el *Frühstück* familiar es muy completo y ordenado: **pan integral recién horneado**, mantequilla, quesos, huevo pasado por agua, mermelada y café filtrado. En **Suecia**, además del desayuno con pan crujiente (*knäckebröd*), la familia cultiva la costumbre del **fika** (pausa pausada con café y rollo de canela para conversar).'
  },
  {
    id: 'cult_desayuno_china',
    category: 'culturas_familia',
    triggers: 'desayuno en china familia china congee baozi leche de soja dim sum zǎoshang hǎo',
    answer: 'En **China**, el desayuno familiar (*zǎocān*) suele ser caliente y reconfortante: **congee** (gachas calientes de arroz), bollos al vapor (**baozi**), **leche de soja tibia** y *youtiao*. Un saludo muy cariñoso que equivale a *"¿Cómo estás?"* en cultura china es **"Nǐ chī le ma?"** (*"¿Ya comiste?"*).'
  },
  {
    id: 'cult_desayuno_brasil',
    category: 'culturas_familia',
    triggers: 'desayuno en brasil familia brasilena cafe da manha pao de queijo papaya bom dia',
    answer: 'En **Brasil**, el *café da manhã* en familia combina **café filtrado**, **pão de queijo** (pan de queso caliente), **mamão (papaya)** y pan francés con mantequilla (*pão na chapa*). Saludo habitual: *"Bom dia, família! Dormiram bem? O pão de queijo já saiu do forno!"*.'
  },
  {
    id: 'cult_desayuno_turquia',
    category: 'culturas_familia',
    triggers: 'desayuno en turquia familia turca kahvalti te turco cay aceitunas miel queso menemen',
    answer: 'En **Turquía**, el desayuno (*kahvaltı*, literalmente "antes del café") es una celebración familiar: **té negro turco (*çay*)** en vasitos en forma de tulipán, pan *simit*, quesos, aceitunas, tomates, pepino, miel con crema (*kaymak*) y *menemen* (huevos con tomate y pimiento). Se desea **"Afiyet olsun"** (buen provecho).'
  },

  // ---- 3. ETIQUETA Y COMPARACIÓN INTERCULTURAL EN LA MESA ----
  {
    id: 'cult_buen_provecho_mundo',
    category: 'culturas_familia',
    triggers: 'como se dice buen provecho en otros idiomas culturas antes de comer etiqueta mesa',
    answer: 'Frases de cortesía al comenzar a comer en distintas sociedades: **Español** *"¡Buen provecho!"*, **Francés** *"Bon appétit!"*, **Italiano** *"Buon appetito!"*, **Alemán** *"Guten Appetit!"*, **Japonés** *"Itadakimasu!"* (gratitud por los alimentos), **Árabe** *"Sahtain!"* (doble salud) y **Turco** *"Afiyet olsun!"*.'
  },
  {
    id: 'cult_comparar_desayunos',
    category: 'culturas_familia',
    triggers: 'diferencia desayunos dulces salados culturas sociedades comparar desayuno mundo',
    answer: 'En el mundo hay dos grandes tradiciones matutinas: 1) **Desayunos dulces y ligeros** (Francia, Italia, España: café + pan/bollería); 2) **Desayunos salados y sustanciosos** (Colombia, México, Japón, Corea, China, Turquía, India, Reino Unido: huevos, sopas, arroz, arepas, panes con queso o especias). En casi todas las sociedades, el desayuno es el primer ritual de unión familiar del día.'
  },
  {
    id: 'fam_despedida_manana',
    category: 'conversacion_familia',
    triggers: 'despedirse de la familia al salir de casa me voy al trabajo cuidate avisa cuando llegues',
    answer: 'Despedida cálida al salir de casa en familia: — *"Bueno, ya me voy al trabajo. ¡Que tengan un día hermoso!"* — *"¡Cuídate mucho, maneja despacio y me escribes cuando llegues!"* — *"¡Claro que sí, nos vemos en la tarde!"*.'
  },
  {
    id: 'fam_abuelos_historias',
    category: 'conversacion_familia',
    triggers: 'hablar con abuelos abuela historias familia receta de la abuela consejo carino',
    answer: 'Conversación entrañable con los abuelos en casa: — *"Abuela, ¿cómo hacías este café / esta receta cuando eras joven?"* — *"El secreto está en hacerlo sin afán y con cariño. Siéntate y te cuento cómo eran las mañanas antes"*.'
  },
  {
    id: 'fam_disculpa_casa',
    category: 'conversacion_familia',
    triggers: 'perdon discusion en familia reconciliacion casa hablar con calma convivencia',
    answer: 'Para resolver un roce cotidiano en casa con madurez: — *"Disculpa por haber hablado alterado hace un rato, estaba estresado pero no tenías la culpa. ¿Hablamos con calma tomando un café?"*.'
  },
  {
    id: 'fam_plan_cumpleanos',
    category: 'conversacion_familia',
    triggers: 'cumpleanos en casa sorpresa desayuno cama feliz cumpleanos familia celebracion',
    answer: 'Mañana de cumpleaños en familia: — *"¡Feliz cumpleaños! Te trajimos el desayuno con tu café favorito y una velita. ¡Pide un deseo!"* — *"¡Qué sorpresa tan linda, gracias a todos!"*.'
  },
  {
    id: 'fam_mascota_manana',
    category: 'conversacion_familia',
    triggers: 'sacar al perro manana dar comida mascota gato casa rutina diaria',
    answer: 'Rutina matutina con mascotas en casa: — *"¿Ya le diste comida al perro/gato?"* — *"Sí, ya comió y ahora lo saco 15 minutos al parque antes de desayunar"*.'
  },
  {
    id: 'fam_lluvia_casa',
    category: 'conversacion_familia',
    triggers: 'amanecio lloviendo frio en casa chocolate caliente cobija quedarse en casa familia',
    answer: 'Mañana lluviosa en casa: — *"¡Mira cómo amaneció lloviendo! Hace un frío tremendo."* — *"Día perfecto para preparar un chocolate caliente con queso, ponerse medias gruesas y disfrutar la casa en familia"*.'
  }
];

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { FAMILY_CULTURES_META, FAMILY_CULTURES_CURRICULUM };
}
