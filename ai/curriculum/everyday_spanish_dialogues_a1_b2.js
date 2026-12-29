'use strict';

// ============================================================================
// CURRÍCULO DE CONVERSACIONES COTIDIANAS Y TURISMO EN ESPAÑOL (NIVELES A1–B2)
// Basado en situaciones reales de clases de español, viajes y foros diarios.
// Respuesta natural instantánea (<15 ms) en .PHB SIN requerir .PHM.
// ============================================================================

const EVERYDAY_SPANISH_META = {
  id: 'everyday_spanish_dialogues_a1_b2',
  title: 'Conversaciones Cotidianas, Turismo y Foros en Español (A1–B2)',
  count: 42
};

const EVERYDAY_SPANISH_CURRICULUM = [
  // ---- 1. RESTAURANTE Y CAFÉ ----
  {
    id: 'es_rest_carta',
    category: 'conversacion_turismo',
    triggers: 'me puede traer la carta por favor me trae la carta el menu que tienen para comer restaurante mesa para dos',
    answer: '¡Claro que sí! En un restaurante puedes decir: *"Buenas tardes, ¿tiene una mesa para dos? ¿Me puede traer la carta, por favor?"*. Si quieres practicar el diálogo: ¡Bienvenido! Aquí tiene la carta, ¿le traigo algo de beber mientras decide?'
  },
  {
    id: 'es_rest_pedir',
    category: 'conversacion_turismo',
    triggers: 'quiero pedir de primero de segundo postre para beber plato tipico recomendar comida',
    answer: 'Para ordenar comida de forma natural di: *"De primero quiero una sopa de verduras, de segundo pescado a la plancha y para beber agua sin gas, por favor"*. Si quieres probar algo local, pregunta: *"¿Cuál es el plato típico o la especialidad de la casa?"*.'
  },
  {
    id: 'es_rest_cuenta',
    category: 'conversacion_turismo',
    triggers: 'la cuenta por favor cuanto es pagar la comida propina tarjeta efectivo restaurante',
    answer: 'Para pedir la cuenta con cortesía di: *"Disculpe, ¿me puede traer la cuenta, por favor? ¿Aceptan tarjeta o solo efectivo?"*. En muchos países de habla hispana también te preguntarán si deseas incluir el servicio o propina.'
  },
  {
    id: 'es_rest_alergia',
    category: 'conversacion_turismo',
    triggers: 'soy alergico alergia comida vegetariano vegano sin gluten mariscos nueces lactosa',
    answer: 'Para avisar sobre alergias o dieta en español di: *"Disculpe, soy alérgico/a a los mariscos (o frutos secos/lactosa). ¿Este plato lleva alguno de esos ingredientes? ¿Tienen opciones vegetarianas o sin gluten?"*.'
  },
  {
    id: 'es_cafe_pedir',
    category: 'conversacion_turismo',
    triggers: 'un cafe por favor cafeteria tinto capuchino latte para llevar desayuno',
    answer: 'En una cafetería puedes pedir así: *"Buenos días, me pones un café con leche (o un tinto / capuchino) y un croissant, por favor. ¿Es para tomar aquí o para llevar?"* — *"Para llevar, muchas gracias"*.'
  },

  // ---- 2. HOTEL Y ALOJAMIENTO ----
  {
    id: 'es_hotel_checkin',
    category: 'conversacion_turismo',
    triggers: 'tengo una reserva hotel check in habitacion doble individual pasaporte recepcion',
    answer: 'En la recepción del hotel di: *"Buenas tardes, tengo una reserva a nombre de [tu nombre] por tres noches. Aquí tiene mi pasaporte"*. El recepcionista suele responder: *"Perfecto, su habitación es la 302 en el tercer piso, aquí tiene su tarjeta y el ascensor está a la derecha"*.'
  },
  {
    id: 'es_hotel_desayuno_wifi',
    category: 'conversacion_turismo',
    triggers: 'a que hora es el desayuno clave del wifi contrasena internet habitacion hotel',
    answer: 'Preguntas clave en el hotel: *"¿El desayuno está incluido y a qué hora lo sirven?"* y *"¿Cuál es la contraseña del Wi-Fi?"*. Normalmente el desayuno se sirve de 7:00 a 10:00 en el comedor de la planta baja.'
  },
  {
    id: 'es_hotel_checkout',
    category: 'conversacion_turismo',
    triggers: 'check out dejar la habitacion guardar maletas equipaje recepcion salida hotel',
    answer: 'Al salir del hotel puedes decir: *"Buenos días, vengo a hacer el check-out de la habitación 302. Mi vuelo sale tarde, ¿podrían guardarme las maletas en recepción hasta las 5?"*.'
  },
  {
    id: 'es_hotel_problema',
    category: 'conversacion_turismo',
    triggers: 'aire acondicionado no funciona falta toalla agua caliente ruido habitacion hotel',
    answer: 'Si algo falla en tu habitación, comunícalo amablemente: *"Disculpe, en la habitación 302 no funciona el aire acondicionado (o no sale agua caliente / necesitamos dos toallas más). ¿Podrían revisarlo, por favor?"*.'
  },

  // ---- 3. AEROPUERTO Y VIAJES ----
  {
    id: 'es_aero_puerta',
    category: 'conversacion_turismo',
    triggers: 'aeropuerto puerta de embarque tarjeta de embarque vuelo a que hora sale retraso',
    answer: 'En el aeropuerto puedes preguntar: *"Disculpe, ¿dónde está la puerta de embarque para el vuelo a Bogotá? ¿Sabe si tiene algún retraso?"*. Ten siempre a mano tu pasaporte y tarjeta de embarque.'
  },
  {
    id: 'es_aero_maleta',
    category: 'conversacion_turismo',
    triggers: 'facturar maleta equipaje de mano mostrador aerolinea sobrepeso maleta perdida',
    answer: 'En el mostrador de la aerolínea di: *"Hola, quiero facturar esta maleta y llevar esta mochila como equipaje de mano. ¿Me puede dar asiento de ventanilla o pasillo?"*. Si se pierde tu equipaje, pregunta por la oficina de *Equipaje Perdido* con tu etiqueta de reclamo.'
  },
  {
    id: 'es_aero_migracion',
    category: 'conversacion_turismo',
    triggers: 'migracion aduana motivo del viaje turismo cuantos dias se queda donde se aloja',
    answer: 'En migración suelen preguntar: *"¿Cuál es el motivo de su viaje?"* → *"Vengo de turismo (o por trabajo)"*. *"¿Cuántos días se queda y dónde se aloja?"* → *"Me quedo una semana en el Hotel Central, aquí tengo mi reserva y el tiquete de regreso"*.'
  },
  {
    id: 'es_dinero_cambio',
    category: 'conversacion_turismo',
    triggers: 'casa de cambio cambiar dolares euros moneda local cajero automatico comision',
    answer: 'Para cambiar dinero o buscar efectivo pregunta: *"Disculpe, ¿dónde hay un cajero automático o una casa de cambio segura cerca? ¿A cuánto está el cambio hoy y cobran comisión?"*.'
  },

  // ---- 4. DIRECCIONES Y TURISMO ----
  {
    id: 'es_dir_como_llegar',
    category: 'conversacion_turismo',
    triggers: 'como puedo llegar donde esta todo recto a la izquierda a la derecha esquina semaforo',
    answer: 'Para pedir indicaciones: *"Disculpe, ¿cómo puedo llegar al centro histórico (o al museo)?"*. Respuesta típica: *"Siga dos cuadras todo recto, en el semáforo gire a la izquierda y lo verá en la esquina; está a unos cinco minutos a pie"*.'
  },
  {
    id: 'es_tur_recomendar',
    category: 'conversacion_turismo',
    triggers: 'que lugares recomiendas visitar turismo que hacer en la ciudad museo plaza mirador',
    answer: 'Para pedir recomendaciones locales di: *"Es mi primera vez aquí, ¿qué lugares me recomienda visitar? Me gustan los sitios históricos, los miradores y probar comida local auténtica"*.'
  },
  {
    id: 'es_tur_foto',
    category: 'conversacion_turismo',
    triggers: 'me puede tomar una foto hacer una foto por favor camara celular',
    answer: 'Una frase muy útil al viajar: *"Disculpe, ¿sería tan amable de tomarnos una foto, por favor? Solo tiene que pulsar este botón de aquí. ¡Muchísimas gracias!"*.'
  },
  {
    id: 'es_tur_horarios',
    category: 'conversacion_turismo',
    triggers: 'a que hora abren cierran cuanto cuesta la entrada boleto museo parque',
    answer: 'En taquillas o museos pregunta: *"Buenas tardes, ¿a qué hora cierran hoy y cuánto cuesta la entrada general? ¿Tienen audioguía o visitas guiadas en español?"*.'
  },

  // ---- 5. TRANSPORTE URBANO ----
  {
    id: 'es_trans_metro_bus',
    category: 'conversacion_turismo',
    triggers: 'estacion de metro autobus bus tiquete billete pasaje linea parada hacia el centro',
    answer: 'En transporte público puedes decir: *"Disculpe, ¿dónde compro el tiquete/tarjeta para el metro? ¿Esta línea va hacia el centro? ¿Me podría avisar cuando lleguemos a la parada de la Plaza Mayor?"*.'
  },
  {
    id: 'es_trans_taxi',
    category: 'conversacion_turismo',
    triggers: 'taxi uber me lleva a esta direccion cuanto cuesta el viaje hasta el aeropuerto taximetro',
    answer: 'Al subir a un taxi di: *"Buenas tardes, ¿me puede llevar a esta dirección, por favor? ¿Aproximadamente cuánto cuesta el viaje hasta allá y usa taxímetro?"*.'
  },

  // ---- 6. COMPRAS Y TIENDAS ----
  {
    id: 'es_comp_precio',
    category: 'conversacion_cotidiana',
    triggers: 'cuanto cuesta cuanto vale esta caro barato precio oferta descuento tienda',
    answer: 'En una tienda pregunta: *"Hola, ¿cuánto cuesta esta chaqueta? ¿Tiene algún descuento o está en oferta?"*. Si quieres pensar un momento di: *"Muchas gracias, solo estoy mirando por ahora"*.'
  },
  {
    id: 'es_comp_talla',
    category: 'conversacion_cotidiana',
    triggers: 'talla mas grande pequena probador me lo puedo probar otro color me lo llevo',
    answer: 'Para probarte ropa di: *"Disculpe, ¿tiene esta camisa en talla M (o una talla más grande/pequeña) y en otro color? ¿Dónde están los probadores?"*. Si te gusta: *"Me queda perfecta, me la llevo"*.'
  },
  {
    id: 'es_comp_cambio',
    category: 'conversacion_cotidiana',
    triggers: 'cambiar devolver producto recibo factura garantia tienda reclamo',
    answer: 'Para un cambio o devolución di: *"Hola, compré esto ayer y tengo la factura. ¿Podría cambiarlo por otra talla o pedir el reembolso, por favor?"*.'
  },

  // ---- 7. SALUD, MÉDICO Y FARMACIA ----
  {
    id: 'es_med_consulta',
    category: 'conversacion_turismo',
    triggers: 'necesito ver a un medico hospital me duele la cabeza fiebre mareos nauseas sintomas',
    answer: 'En una consulta médica o urgencias di: *"Necesito ver a un médico, por favor. Tengo fiebre y me duele mucho la cabeza (o el estómago) desde ayer. No tengo alergias a medicamentos"* (o indica si tienes alergia a la penicilina u otro fármaco).'
  },
  {
    id: 'es_med_farmacia',
    category: 'conversacion_turismo',
    triggers: 'farmacia abierta dolor de cabeza estomago tos receta medica como debo tomar medicamento',
    answer: 'En la farmacia puedes decir: *"Buenos días, ¿tiene algo para el dolor de cabeza (o la acidez / la tos)? ¿Necesito receta médica y cada cuántas horas debo tomarlo?"*.'
  },
  {
    id: 'es_emergencia',
    category: 'conversacion_turismo',
    triggers: 'ayuda emergencia policia ambulancia me robaron perdi el pasaporte telefono',
    answer: 'En una emergencia di con claridad: *"¡Necesito ayuda, por favor! Llame a la policía / a una ambulancia. Perdí mi pasaporte (o me robaron el teléfono), ¿dónde queda la comisaría o embajada más cercana?"*.'
  },

  // ---- 8. CLIMA Y CHARLA LIGERA (SMALL TALK) ----
  {
    id: 'es_clima_hoy',
    category: 'conversacion_cotidiana',
    triggers: 'que calor que frio hace hoy va a llover esta nublado despejado clima tiempo hoy',
    answer: '¡Totalmente! Hablar del clima es la mejor forma de romper el hielo: *"Hoy hace un día espectacular para caminar"* o *"Parece que va a llover esta tarde, mejor llevar paraguas o chaqueta"*. ¿Cómo está el clima por donde estás?'
  },
  {
    id: 'es_charla_origen',
    category: 'conversacion_cotidiana',
    triggers: 'de donde eres de que pais vienes donde vives ciudad bonita',
    answer: 'En una charla amigable puedes responder: *"Soy de Colombia (o de tu país/ciudad), estoy de visita conociendo el lugar. ¡La gente ha sido muy amable y la comida es deliciosa! ¿Y tú eres de aquí?"*.'
  },
  {
    id: 'es_charla_hobbies',
    category: 'conversacion_cotidiana',
    triggers: 'que te gusta hacer tiempo libre hobbies pasatiempos fin de semana planes',
    answer: 'Para hablar de gustos y tiempo libre di: *"En mi tiempo libre me encanta escuchar música, aprender tecnología, ver películas, cocinar o salir a caminar. ¿Qué planes tienes para este fin de semana?"*.'
  },
  {
    id: 'es_charla_idioma',
    category: 'conversacion_cotidiana',
    triggers: 'no hablo bien espanol puede hablar mas despacio no entendi que significa esta palabra',
    answer: 'Si estás aprendiendo un idioma, estas frases te salvan siempre: *"Disculpe, estoy aprendiendo español, ¿puede hablar un poco más despacio, por favor?"*, *"¿Puede repetir eso?"* y *"¿Qué significa esta palabra?"*.'
  },
  {
    id: 'es_charla_edad_familia',
    category: 'conversacion_cotidiana',
    triggers: 'tienes hermanos familia mascotas perro gato a que te dedicas trabajas estudias',
    answer: 'Preguntas cotidianas para conocer a alguien: *"¿A qué te dedicas? ¿Trabajas o estudias?"*, *"¿Tienes mascotas?"*. Respuesta natural: *"Trabajo en proyectos de tecnología y en mi tiempo libre me gusta crear herramientas e investigar"*.'
  },

  // ---- 9. FOROS, OPINIONES Y VIDA DIARIA ----
  {
    id: 'es_foro_opinion',
    category: 'conversacion_foros',
    triggers: 'que opinas de esto cual es tu opinion que me aconsejas foro debate punto de vista',
    answer: 'Para dar una opinión constructiva en un foro o charla usa conectores claros: *"Desde mi punto de vista..."*, *"Por un lado tiene la ventaja de..., pero por otro conviene revisar..."*, *"En mi experiencia, lo que mejor funciona es..."*. Cuéntame el tema y lo analizamos juntos.'
  },
  {
    id: 'es_foro_recomendar_app',
    category: 'conversacion_foros',
    triggers: 'alguien recomienda alguna recomendacion pelicula serie libro musica restaurante bueno',
    answer: '¡Claro! En foros suele funcionar muy bien especificar qué buscas: *"¿Alguien recomienda una película de ciencia ficción o un buen libro para el fin de semana? Me gustan las historias con lógica y buen ritmo"*. Si me dices tu género favorito, te doy ideas.'
  },
  {
    id: 'es_foro_acuerdo_desacuerdo',
    category: 'conversacion_foros',
    triggers: 'estoy de acuerdo tienes razon no estoy de acuerdo difiero respeto tu opinion',
    answer: 'Para coincidir o discrepar con respeto en español: *"Totalmente de acuerdo contigo, diste en el clavo"* o *"Entiendo tu punto y lo respeto, aunque yo lo veo un poco diferente por esta razón..."*.'
  },
  {
    id: 'es_cita_reunion',
    category: 'conversacion_cotidiana',
    triggers: 'quedamos manana a que hora nos vemos agendar reunion cita confirmar asistencia',
    answer: 'Para coordinar una reunión o salida di: *"¿Te parece si nos vemos mañana a las 3:00 p.m. en la cafetería de la esquina? Avísame si te queda bien o si prefieres otra hora"*.'
  },
  {
    id: 'es_pedir_favor',
    category: 'conversacion_cotidiana',
    triggers: 'me puedes hacer un favor podrias ayudarme con algo te puedo molestar un momento',
    answer: 'Para pedir un favor con amabilidad: *"Disculpa que te moleste, ¿tendrías un momento para ayudarme con algo? Te lo agradecería muchísimo"*. Y claro, dime en qué te puedo ayudar ahora mismo.'
  },
  {
    id: 'es_dar_animos',
    category: 'conversacion_cotidiana',
    triggers: 'estoy preocupado nervioso examen entrevista trabajo dificil miedo fallar animo',
    answer: '¡Mucho ánimo, tú puedes con eso! Respira hondo, confía en todo lo que ya has preparado y ve paso a paso. Si quieres, practicamos juntos las posibles preguntas de tu examen o entrevista.'
  },
  {
    id: 'es_celebrar_logro',
    category: 'conversacion_cotidiana',
    triggers: 'lo logre pase el examen consegui el trabajo buena noticia celebre felicidad',
    answer: '¡Felicidades, qué gran noticia! Me alegra muchísimo escuchar eso; el esfuerzo constante siempre da frutos. ¡Celébralo como se merece!'
  },
  {
    id: 'es_trabajo_oficina',
    category: 'conversacion_cotidiana',
    triggers: 'correo formal enviar informe adjunto archivo quedo atento cordial saludo oficina',
    answer: 'Para un mensaje o correo profesional en español: *"Estimado/a [Nombre], espero que se encuentre muy bien. Adjunto el informe solicitado para su revisión. Quedo atento a sus comentarios. Cordial saludo."*.'
  },
  {
    id: 'es_supermercado',
    category: 'conversacion_cotidiana',
    triggers: 'supermercado donde estan los pasillo frutas verduras pan bolsa pagar caja',
    answer: 'En el supermercado puedes preguntar: *"Disculpe, ¿en qué pasillo encuentro el café (o la leche / las frutas)?"*. En la caja: *"Buenas tardes, ¿necesita bolsa? ¿Paga en efectivo o con tarjeta?"*.'
  },
  {
    id: 'es_modismos_latam_es',
    category: 'conversacion_foros',
    triggers: 'modismos expresiones espanol chevere genial bacano guay padre que significa',
    answer: 'El español es súper rico en expresiones cotidianas: algo muy bueno es *"chévere"* o *"bacano"* (Colombia/Venezuela), *"padre"* (México), *"copado"* (Argentina) o *"guay"* (España). Y *"a la orden"* o *"con gusto"* son formas muy cálidas de responder a un gracias.'
  },
  {
    id: 'es_practicar_rol',
    category: 'conversacion_turismo',
    triggers: 'practiquemos espanol juego de roles roleplay simulemos conversacion turista camarero',
    answer: '¡Me encanta la idea! Podemos hacer un juego de roles ahora mismo: elige el escenario (**restaurante, hotel, aeropuerto, farmacia o tienda**) y dime tu primera frase; yo te respondo como local y te ayudo a pulir el español.'
  },
  {
    id: 'es_despedida_viaje',
    category: 'conversacion_turismo',
    triggers: 'buen viaje que disfrutes tus vacaciones cuidate en el camino feliz regreso',
    answer: '¡Muchísimas gracias! ¡Buen viaje para ti también, disfruta cada lugar, toma muchas fotos y que tengas un regreso seguro!'
  }
];

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { EVERYDAY_SPANISH_META, EVERYDAY_SPANISH_CURRICULUM };
}
