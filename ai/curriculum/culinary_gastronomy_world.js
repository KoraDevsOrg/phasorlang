'use strict';

// ============================================================================
// AI/CURRICULUM/CULINARY_GASTRONOMY_WORLD.JS
// Facultad de Gastronomía Mundial, Ciencia de la Cocina, Combinaciones de
// Sabores y Recetas Tradicionales por Culturas (20 Lecciones verificadas)
// ============================================================================

const CULINARY_GASTRONOMY_LESSONS = [
  // ---- CIENCIA DE LA COCINA Y COMBINACIONES DE SABORES ----
  {
    id: 'cook_01_cinco_sabores_equilibrio',
    category: 'gastronomia_ciencia',
    title: 'Los 5 Sabores Básicos y la Regla de Equilibrio en Cocina',
    keywords: ['cinco sabores', 'dulce', 'salado', 'acido', 'amargo', 'umami', 'equilibrio de sabores', 'combinaciones de sabores'],
    answer: 'La lengua percibe cinco sabores básicos: dulce, salado, ácido, amargo y umami (sabor sabroso del glutamato presente en tomate maduro, queso curado, champiñones y salsa de soja). Un plato memorable equilibra grasa, sal, acidez (limón o vinagre para "despertar" el plato) y un contraste de textura crujiente y suave.'
  },
  {
    id: 'cook_02_maillard_caramelizacion',
    category: 'gastronomia_ciencia',
    title: 'Reacción de Maillard y Caramelización (Por qué lo Dorado Sabe Mejor)',
    keywords: ['reaccion de maillard', 'caramelizacion', 'dorar carne', 'corteza pan', 'sellar', 'ciencia cocina'],
    answer: 'La reacción de Maillard ocurre entre aminoácidos y azúcares reductores a partir de ~140 °C, creando cientos de compuestos aromáticos dorados en carnes selladas, pan horneado y café tostado (requiere superficie seca, no exceso de agua). La caramelización es la oxidación térmica exclusiva de azúcares desde ~160 °C.'
  },
  {
    id: 'cook_03_maridaje_especias_hierbas',
    category: 'gastronomia_ciencia',
    title: 'Combinaciones de Sabores, Especias y Hierbas Aromáticas',
    keywords: ['especias', 'hierbas aromaticas', 'combinar sabores', 'maridaje', 'comino', 'curcuma', 'albahaca', 'cilantro', 'romero', 'canela'],
    answer: 'Reglas clásicas de combinación aromática: tomate + albahaca + ajo + aceite de oliva (Mediterráneo); limón + cilantro + comino + ají (Latinoamérica); jengibre + ajo + cebollín + soja (Asia); canela + cardamomo + clavo + comino (India/Medio Oriente); manzana + canela o chocolate + naranja + pizca de sal marina en repostería.'
  },
  {
    id: 'cook_04_tecnicas_coccion_calor',
    category: 'gastronomia_ciencia',
    title: 'Técnicas Fundamentales de Cocción (Salteado, Braseado, Vapor, Horno)',
    keywords: ['tecnicas de coccion', 'saltear', 'brasear', 'estofar', 'hornear', 'coccion al vapor', 'escalfar', 'sofreir'],
    answer: 'Las cocciones secas a alta temperatura (saltear, asar, hornear) potencian el dorado Maillard en cortes tiernos; las cocciones húmedas y lentas (estofar, brasear a fuego bajo) transforman el colágeno de cortes duros en gelatina jugosa; la cocción al vapor preserva vitaminas, color y textura crujiente en vegetales.'
  },
  {
    id: 'cook_05_emulsiones_salsas_fondos',
    category: 'gastronomia_ciencia',
    title: 'Emulsiones (Vinagreta, Mayonesa) y Fondos Aromáticos',
    keywords: ['emulsion', 'mayonesa', 'vinagreta', 'caldo', 'fondo de cocina', 'sofrito', 'mirepoix', 'hogao'],
    answer: 'Una emulsión une agua y grasa con ayuda de un agente emulsionante (como la lecitina de la yema en la mayonesa o la mostaza en una vinagreta 3:1 de aceite y ácido). Los fondos aromáticos definen cada cultura: mirepoix francés (cebolla, zanahoria, apio), sofrito español/caribeño (cebolla, ajo, pimiento, tomate) y hogao colombiano (cebolla larga y tomate).'
  },

  // ---- GASTRONOMÍA Y RECETAS POR CULTURAS DEL MUNDO ----
  {
    id: 'cook_06_cocina_colombiana_andina',
    category: 'gastronomia_culturas',
    title: 'Cocina Colombiana y Andina: Ajiaco, Bandeja Paisa, Sancocho y Arepas',
    keywords: ['cocina colombiana', 'ajiaco', 'bandeja paisa', 'sancocho', 'arepa', 'empanada', 'guascas', 'receta colombiana'],
    answer: 'La cocina colombiana refleja sus regiones: el ajiaco santafereño combina tres tipos de papa (criolla, sabanera y pastusa), pollo, mazorca y guascas (servido con alcaparras, crema y aguacate); la bandeja paisa reúne frijoles con hogao, arroz, carne molida, chicharrón, huevo, plátano maduro, aguacate y arepa; el sancocho y el ceviche costeño destacan por sus caldos y frescura.'
  },
  {
    id: 'cook_07_cocina_mexicana_maiz',
    category: 'gastronomia_culturas',
    title: 'Cocina Mexicana (Patrimonio UNESCO): Nixtamalización, Tacos, Mole y Guacamole',
    keywords: ['cocina mexicana', 'tacos', 'mole poblano', 'guacamole', 'nixtamalizacion', 'tortilla maiz', 'chiles', 'receta mexicana'],
    answer: 'La cocina mexicana (Patrimonio Inmaterial de la UNESCO) gira en torno al maíz nixtamalizado (cocido con cal para liberar niacina y lograr masa elástica), el frijol y el chile. Receta clásica de guacamole: aguacate maduro machacado con cebolla fina, cilantro, tomate, chile serrano, jugo de limón fresco y sal; el mole poblano fusiona chiles secos, especias, semillas y cacao.'
  },
  {
    id: 'cook_08_cocina_peruana_ceviche',
    category: 'gastronomia_culturas',
    title: 'Cocina Peruana: Ceviche, Leche de Tigre y Fusión Chifa/Nikkei',
    keywords: ['cocina peruana', 'ceviche peruano', 'pescado', 'limon', 'leche de tigre', 'lomo saltado', 'causa limena', 'aji amarillo', 'receta ceviche'],
    answer: 'El ceviche peruano usa pescado blanco fresquísimo cortado en cubos, sal, ají limo, cebolla morada en pluma, cilantro y jugo de limón recién exprimido: el ácido cítrico desnaturaliza las proteínas en minutos sin calor, acompañado de camote dulce y choclo. El lomo saltado fusiona técnica china al wok con papas fritas, tomate, cebolla y salsa de soja.'
  },
  {
    id: 'cook_09_cocina_italiana_pasta_pizza',
    category: 'gastronomia_culturas',
    title: 'Cocina Italiana: Pasta al Dente, Pesto, Risotto y Pizza Napolitana',
    keywords: ['cocina italiana', 'pasta al dente', 'pesto', 'risotto', 'pizza napolitana', 'carbonara', 'receta pasta', 'salsa pomodoro'],
    answer: 'La cocina italiana brilla por pocos ingredientes de máxima calidad: pasta cocida en agua abundante con sal (al dente) emulsionada con un poco del agua de cocción rica en almidón; auténtica carbonara (yema, queso pecorino, guanciale y pimienta negra, sin crema); risotto removiendo arroz arborio con caldo caliente; y pizza napolitana de fermentación lenta, tomate San Marzano, mozzarella y albahaca.'
  },
  {
    id: 'cook_10_cocina_espanola_mediterranea',
    category: 'gastronomia_culturas',
    title: 'Cocina Española y Mediterránea: Paella, Tortilla Española y Gazpacho',
    keywords: ['cocina espanola', 'paella', 'tortilla espanola', 'gazpacho', 'dieta mediterranea', 'aceite de oliva', 'socarrat', 'azafran'],
    answer: 'La cocina española se apoya en el aceite de oliva virgen extra, el ajo, el pimentón y el azafrán. La paella valenciana cocina arroz bomba en recipiente ancho sin remover para lograr el socarrat (base ligeramente tostada); la tortilla española confita papa y cebolla en aceite de oliva antes de cuajarla jugosa con huevo; el gazpacho andaluz emulsiona tomate maduro, pepino, pimiento, ajo, aceite y vinagre.'
  },
  {
    id: 'cook_11_cocina_francesa_salsas',
    category: 'gastronomia_culturas',
    title: 'Cocina Francesa: Las 5 Salsas Madre y Alta Técnica',
    keywords: ['cocina francesa', 'salsas madre', 'bechamel', 'holandesa', 'veloute', 'roux', 'ratatouille', 'boeuf bourguignon'],
    answer: 'Auguste Escoffier codificó las 5 salsas madre francesas: Béchamel (roux de mantequilla/harina + leche), Velouté (roux + caldo claro), Espagnole (roux oscuro + caldo de res), Holandesa (emulsión de yema, mantequilla clarificada y limón) y Tomate. De ellas derivan decenas de salsas y guisos clásicos como el boeuf bourguignon y el ratatouille.'
  },
  {
    id: 'cook_12_cocina_japonesa_umami',
    category: 'gastronomia_culturas',
    title: 'Cocina Japonesa: Caldo Dashi, Umami, Sushi, Ramen y Miso',
    keywords: ['cocina japonesa', 'sushi', 'ramen', 'dashi', 'kombu', 'miso', 'tempura', 'umami japones', 'receta sushi'],
    answer: 'La gastronomía japonesa (Washoku, patrimonio UNESCO) prioriza la estacionalidad y el umami puro: el caldo dashi se infunde con alga kombu y bonito seco (katsuobushi); el sushi sazona arroz de grano corto con vinagre de arroz, azúcar y sal; el ramen combina caldo largo (tonkotsu, shoyu o miso), tare salado, fideos alcalinos y aceite aromático.'
  },
  {
    id: 'cook_13_cocina_china_sudeste_asiatico',
    category: 'gastronomia_culturas',
    title: 'Cocina China y del Sudeste Asiático: Wok Hei, Pad Thai y Pho',
    keywords: ['cocina china', 'wok', 'arroz frito', 'pad thai', 'pho', 'tailandesa', 'vietnamita', 'salsa de soja', 'jengibre'],
    answer: 'La cocina china busca equilibrio de color, aroma y sabor con técnicas rápidas al wok (wok hei, aroma ligeramente ahumado a fuego vivo) usando ajo, jengibre, cebollín y salsa de soja. El sudeste asiático (Tailandia y Vietnam) destaca por el contraste explosivo de dulce (azúcar de palma), salado (salsa de pescado), ácido (tamarindo/lima) y picante, como en el Pad Thai y el caldo Pho.'
  },
  {
    id: 'cook_14_cocina_india_especias',
    category: 'gastronomia_culturas',
    title: 'Cocina India: Tueste de Especias (Tadka), Curry, Dal y Garam Masala',
    keywords: ['cocina india', 'curry', 'garam masala', 'tadka', 'dal', 'naan', 'basmati', 'curcuma', 'cardamomo'],
    answer: 'En la cocina india el "curry" no es un solo polvo, sino una mezcla fresca de especias enteras tostadas en aceite o ghee (técnica tadka) para liberar aceites esenciales solubles en grasa: comino, cilantro en grano, cúrcuma, cardamomo, clavo, jengibre y garam masala. Platos icónicos: dal de lentejas, pollo tikka masala, biryani de arroz basmati y pan naan.'
  },
  {
    id: 'cook_15_cocina_medio_oriente_africa',
    category: 'gastronomia_culturas',
    title: 'Cocina de Medio Oriente y África: Hummus, Falafel, Tagine y Especias',
    keywords: ['cocina arabe', 'medio oriente', 'hummus', 'falafel', 'tahini', 'tagine', 'cuscus', 'zaatar', 'cocina africana'],
    answer: 'La cocina de Medio Oriente combina legumbres, yogur, granada y pasta de sésamo (tahini): el hummus emulsiona garbanzos cocidos, tahini, limón, ajo y aceite de oliva; el falafel fríe croquetas especiadas de garbanzo crudo remojado y hierbas. En el norte de África destacan el cuscús y el tagine marroquí (cocción lenta dulce-salada con ciruelas, almendras y ras el hanout).'
  },

  // ---- PANADERÍA, REPOSTERÍA, BEBIDAS Y SEGURIDAD ALIMENTARIA ----
  {
    id: 'cook_16_panaderia_fermentacion_masamadre',
    category: 'gastronomia_panaderia',
    title: 'Panadería Artesanal: Gluten, Hidratación, Levadura y Masa Madre',
    keywords: ['panaderia', 'masa madre', 'levadura', 'gluten', 'fermentacion pan', 'receta pan', 'amasado'],
    answer: 'El pan básico solo requiere harina, agua, sal y fermento. Al hidratar y amasar la harina de trigo se forma la red de gluten que atrapa el CO₂ producido por las levaduras. La masa madre (cultivo natural de levaduras silvestres y bacterias lácticas) aporta acidez compleja, mejor digestibilidad y corteza crujiente tras fermentación lenta en frío.'
  },
  {
    id: 'cook_17_reposteria_chocolate_ciencias',
    category: 'gastronomia_panaderia',
    title: 'Repostería y Chocolatería: Proporciones, Merengue y Temperado',
    keywords: ['reposteria', 'pasteleria', 'bizcocho', 'merengue', 'chocolate', 'temperado cacao', 'postres', 'receta torta'],
    answer: 'La repostería es química exacta: la harina da estructura, el azúcar aporta dulzor y humedad, la grasa suaviza la miga y el huevo emulsiona y airea. El merengue atrapa aire en proteínas de clara batida con azúcar; el temperado del chocolate alinea los cristales Beta de la manteca de cacao para lograr brillo espejo y crujido limpio.'
  },
  {
    id: 'cook_18_cafe_te_infusiones',
    category: 'gastronomia_bebidas',
    title: 'Cultura del Café, Té e Infusiones (Métodos de Extracción)',
    keywords: ['cafe', 'espresso', 'prensa francesa', 'v60', 'te verde', 'matcha', 'mate', 'extraccion cafe', 'barismo'],
    answer: 'El sabor del café depende del origen (Arábica más aromático y ácido; Robusta más cuerpo y cafeína), el tueste, la molienda y la extracción: molienda fina y presión para espresso; media para filtro V60/Chemex (taza limpia); gruesa para prensa francesa (más cuerpo). El té verde se infunde a ~75–80 °C para evitar amargor, mientras el té negro usa ~95 °C.'
  },
  {
    id: 'cook_19_recetas_rapidas_diarias',
    category: 'gastronomia_recetas',
    title: 'Recetas Prácticas Base: Arroz Perfecto, Pollo Jugoso y Ensalada Equilibrada',
    keywords: ['receta arroz', 'como hacer arroz', 'pollo jugoso', 'ensalada', 'vinagreta casera', 'cocina diaria', 'receta facil'],
    answer: 'Bases infalibles de cocina diaria: 1) Arroz blanco suelto: lavar el arroz, sofreír 1 min con aceite y ajo, añadir 1.5–2 partes de agua caliente y sal, tapar a fuego mínimo 15 min y reposar 5 min sin destapar. 2) Pechuga jugosa: salar antes, sellar en sartén bien caliente 3–4 min por lado y reposar 5 min para redistribuir jugos. 3) Vinagreta base: 3 partes aceite de oliva + 1 de limón/vinagre + 1 cdta de mostaza + sal y pimienta.'
  },
  {
    id: 'cook_20_seguridad_alimentaria_nutricion',
    category: 'gastronomia_ciencia',
    title: 'Seguridad Alimentaria, Higiene en Cocina y Nutrición Equilibrada',
    keywords: ['seguridad alimentaria', 'contaminacion cruzada', 'zona de peligro', 'higiene cocina', 'temperatura interna', 'nutricion equilibrada'],
    answer: 'Reglas de oro de seguridad alimentaria: evitar la contaminación cruzada usando tablas distintas para carnes crudas y vegetales; no dejar alimentos cocidos más de 2 horas en la zona de peligro bacteriano (4 °C a 60 °C); cocinar el pollo hasta ≥ 74 °C internos. Un plato equilibrado combina mitad vegetales/frutas, un cuarto proteína de calidad y un cuarto carbohidratos complejos.'
  }
];

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { CULINARY_GASTRONOMY_LESSONS };
}
