'use strict';

// ============================================================================
// ESPECIALIZACIÓN: DECORACIÓN DE TORTAS, GELATINAS ARTÍSTICAS Y COCTELERÍA
// Tortas de pisos, bordes afilados, boquillas, fondant, drip cake, mirror glaze,
// colorimetría, gelatina Bloom/enzimas, gelatina 3D inyectada, mosaico,
// encapsulada, agar-agar, mixología clásica, técnicas, hielo y mocktails.
// Respuesta experta instantánea (<15 ms) en .PHB Int8 Q8 SIN requerir .PHM.
// ============================================================================

const DECOR_GELATIN_COCKTAILS_META = {
  id: 'cake_decor_gelatin_cocktails',
  title: 'Especialización en Decoración de Tortas, Gelatinas Artísticas y Coctelería',
  count: 30
};

const DECOR_GELATIN_COCKTAILS_CURRICULUM = [
  // ---- 1. DECORACIÓN PROFESIONAL DE TORTAS ----
  {
    id: 'dec_tortas_pisos',
    category: 'decoracion_tortas',
    triggers: 'tortas de pisos estructura dowels popotes soporte montar pastel varios niveles transporte',
    answer: 'Para montar **Tortas de Pisos (Tiered Cakes)** sin que se hundan ni inclinen: 1) Cada piso va sobre su propia base rígida del mismo diámetro; 2) Inserta **4 a 6 soportes internos (*dowels* o popotes gruesos)** cortados exactamente al ras de la altura del piso inferior; 3) Atraviesa un **eje central afilado** desde arriba hasta la base principal; 4) **Refrigera 4+ horas** y transporta siempre fría sobre superficie plana antideslizante.'
  },
  {
    id: 'dec_bordes_afilados',
    category: 'decoracion_tortas',
    triggers: 'bordes afilados sharp edges alisar torta ganache buttercream espatula rasqueta profesional',
    answer: 'Cómo lograr **Bordes Afilados (*Sharp Edges*)**: 1) Aplica capa recogemigas (*crumb coat*) y refrigera 20 min; 2) Cubre con ganache (`2:1` oscuro / `3:1` blanco) o buttercream firme sobre **base giratoria**; 3) Alisa paredes con **rasqueta metálica tibia** a 90°; 4) Refrigera 15 min y retira la corona superior pasando espátula limpia desde el borde hacia el centro.'
  },
  {
    id: 'dec_boquillas_manga',
    category: 'decoracion_tortas',
    triggers: 'boquillas manga pastelera 1m 2d 104 352 rosetones flores volantes hojas tecnicas duya',
    answer: 'Guía de **Boquillas esenciales** en decoración: **`1M` (estrella abierta)** para rosetones clásicos y cupcakes; **`2D` (estrella cerrada)** para flores tipo rosa/clavel; **`104` (pétalo)** para rosas, volantes y cenefas; **`352`** para hojas en punta; **`4B`** para bordes franceses; **`233`** para efecto césped o pelaje. Secreto: mantén presión constante y **deja de presionar antes de levantar la manga**.'
  },
  {
    id: 'dec_fondant_pasta_goma',
    category: 'decoracion_tortas',
    triggers: 'fondant forrar torta sin grietas pasta de goma flores cmc pegamento comestible humedad',
    answer: 'Para **forrar con Fondant sin grietas ni "piel de elefante"**: amasa hasta dar elasticidad, estira a `3–4 mm` sobre tapete con mínima fécula/manteca vegetal, cubre siempre sobre **torta sellada en ganache firme** (nunca directo sobre chantilly o humedad que derrite el azúcar) y alisa con doble alisador (*smoothers*). Para figuras y flores finas usa **Pasta de Goma** (o fondant + `1 cdta` CMC por `250 g`).'
  },
  {
    id: 'dec_drip_cake',
    category: 'decoracion_tortas',
    triggers: 'drip cake efecto goteo chocolate temperatura gotas perfectas decoracion torta',
    answer: 'El secreto del **Drip Cake perfecto**: la **torta debe estar muy fría (`4 °C`)** y el **drip de ganache** (chocolate blanco/oscuro + crema de leche + colorante liposoluble) debe estar tibio a **`31–34 °C`**. Haz siempre una **gota de prueba** en el borde trasero: si cae hasta la base está muy caliente (espera 2 min); si no baja está muy frío (calienta 5 s).'
  },
  {
    id: 'dec_colorimetria_negro_rojo',
    category: 'decoracion_tortas',
    triggers: 'colorantes en gel liposolubles lograr negro rojo intenso sin amargar pintar oro nacarado',
    answer: 'Colorimetría experta en repostería: usa **colorantes en gel** para fondant/merengue y **liposolubles** para chocolate/manteca de cacao. Para lograr **rojo o negro intensos sin amargar**: parte de una base oscura (cacao negro para negro, rosa/naranja para rojo), usa la técnica de **emulsión** (calienta una pequeña porción coloreada y mézclala al resto) y **deja reposar toda la noche** para que el color suba 2 tonos. Para detalles dorados, diluye polvo nacarado en alcohol de grano (vodka/ron blanco) que se evapora al instante.'
  },
  {
    id: 'dec_mirror_glaze',
    category: 'decoracion_tortas',
    triggers: 'glaseado espejo mirror glaze torta congelada temperatura 30 grados brillo perfecto',
    answer: 'El **Glaseado Espejo (*Mirror Glaze*)** combina agua, azúcar, glucosa, leche condensada, chocolate blanco y gelatina neutra, emulsionado con batidora de inmersión **sin incorporar burbujas** (colado 2 veces). Regla de oro: vierte el glaseado a **`30–32 °C`** sobre un entremet o torta **completamente congelada (`-18 °C`)** para que cuaje al instante con brillo de espejo.'
  },
  {
    id: 'dec_estilos_modernos',
    category: 'decoracion_tortas',
    triggers: 'naked cake vintage lambeth fault line acuarela velvet terciopelo estilos decoracion tortas',
    answer: 'Estilos de decoración en tendencia: **Semi-Naked Cake** (capa finísima que deja entrever el bizcocho, decorada con flores naturales seguras y frutos rojos); **Vintage Lambeth** (guirnaldas, conchas y volantes superpuestos con boquillas de estrella); **Fault Line** (franja central texturizada con sprinkles/oro); **Acuarela** (manchas suaves de buttercream alisadas) y **Efecto Terciopelo (*Velvet*)** (spray de manteca de cacao + chocolate sobre postre congelado).'
  },
  {
    id: 'dec_flores_papel_arroz',
    category: 'decoracion_tortas',
    triggers: 'papel de arroz oblea wafer paper velas flores comestibles seguras decorar torta',
    answer: 'El **Papel de Arroz (*Wafer Paper*)** permite crear velas esculpidas, pétalos translúcidos y aletas 3D humedeciéndolo apenas con agua/glicerina y moldeándolo hasta secar. Si decoras con **flores naturales**, usa solo especies no tóxicas (rosas orgánicas, lavanda, pensamientos), lava/desinfecta y **envuelve cada tallo en cinta floral o cápsula** antes de insertarlo en la torta.'
  },
  {
    id: 'dec_isomalt_cristal',
    category: 'decoracion_tortas',
    triggers: 'isomalt caramelos cristal geoda paletas figuras vidrio comestible decoracion',
    answer: 'El **Isomalt** es un sustituto de azúcar ideal para **cristales, geodas, velas de caramelo y vidrio comestible** porque no amarillea ni absorbe tanta humedad como el azúcar común: fúndelo a `165–170 °C`, deja bajar burbujas a `135–140 °C`, tiñe con gel y vierte sobre tapete de silicona (usa siempre guantes resistentes al calor).'
  },

  // ---- 2. POSTRES ARTÍSTICOS DE GELATINA ----
  {
    id: 'gel_bloom_ciencia',
    category: 'gelatinas_artisticas',
    triggers: 'gelatina sin sabor grenetina bloom hidratar proporcion 1 a 5 no hervir enzimas pina kiwi',
    answer: 'Ciencia esencial de la **Gelatina (Grenetina)**: 1) **Grados Bloom** miden firmeza (`180–220` estándar, `280–300` para gelatina artística 3D); 2) Hidrata en **agua fría proporción `1:5`** (ej. `10 g` grenetina en `50 ml` agua) por `5–10 min`; 3) Funde suave a `50–60 °C` (**NUNCA la hiervas** o pierde su poder gelificante); 4) Frutas con enzimas proteolíticas (**piña, kiwi, papaya, maracuyá, higo**) impiden cuajar en crudo: **hiérvelas 3–5 min antes** para desactivar las enzimas.'
  },
  {
    id: 'gel_3d_inyectada',
    category: 'gelatinas_artisticas',
    triggers: 'gelatina 3d inyectada flores rosas gubias jeringa base cristalina transparente artistica',
    answer: 'Técnica de **Gelatina 3D Inyectada**: 1) Prepara una **base cristalina firme** (`35–40 g` grenetina `290–300 Bloom` por litro + azúcar refinada + `2 g` ácido cítrico + esencia incolora, sin burbujas) y cuaja `6+ horas`; 2) Prepara gelatina de leche tibia (`35–38 °C`) dividida en colores; 3) Trabajando boca abajo, crea el pistilo central con jeringa y luego inyecta pétalos alrededor usando **gubias metálicas** de menor a mayor, limpiando el exceso con agua tibia; 4) Sella el fondo con capa de leche y desmolda para revelar la flor 3D.'
  },
  {
    id: 'gel_mosaico',
    category: 'gelatinas_artisticas',
    triggers: 'gelatina mosaico vitral cubos colores tres leches temperatura no derretir receta',
    answer: 'Para una **Gelatina Mosaico** de cubos nítidos sin que se tiña la leche: 1) Prepara 4–5 sabores de gelatina de agua con **`25%` menos agua** (o `+7 g` de grenetina extra por paquete) para que los cubos queden firmes; 2) Corta en cubos fríos y acomoda en molde ligeramente engrasado; 3) Vierte la mezcla de **tres leches con grenetina fría/tibia (`≤ 30 °C`)** lentamente para no derretir ni manchar los colores, y refrigera mínimo `4 horas`.'
  },
  {
    id: 'gel_encapsulada',
    category: 'gelatinas_artisticas',
    triggers: 'gelatina encapsulada frutas flotando flores comestibles transfer papel arroz capas semicuajadas',
    answer: 'Secreto de la **Gelatina Encapsulada** (frutas o flores suspendidas en 3D sin flotar arriba): vierte una primera capa cristalina fina (`1 cm`), deja **semicuajar** (firme al tacto pero aún pegajosa, ~15 min en nevera), acomoda frutas secas/escurridas y fija con `2 cdas` de gelatina fría; luego añade el resto en capas delgadas frías. Si usas **transfer de papel arroz**, apóyalo sobre la gelatina firme `15–20 min` y retira el papel suavemente.'
  },
  {
    id: 'gel_desmolde_leche',
    category: 'gelatinas_artisticas',
    triggers: 'desmoldar gelatina sin romper molde engrasar gelatina de leche cortada fruta acida panna cotta',
    answer: 'Trucos profesionales de **desmolde y gelatina láctea**: engrasa el molde muy finamente con aceite neutro usando servilleta y congélalo 5 min antes de llenar; para desmoldar, separa suavemente los bordes con dedos húmedos o sumerge la base `3 segundos` en agua tibia. Para evitar que la **gelatina de leche se corte** con limón/maracuyá/fresa, enfría ambas mezclas antes de unirlas o usa leche condensada/yogur en frío. En **Panna Cotta**, usa menos grenetina (`7–9 g/litro`) para textura temblorosa y sedosa.'
  },
  {
    id: 'gel_agar_agar',
    category: 'gelatinas_artisticas',
    triggers: 'agar agar pectina gelatina vegana vegetal diferencia grenetina temperatura ambiente clima calido',
    answer: 'El **Agar-Agar** (alga marina 100% vegetal) es ideal para **postres veganos y climas cálidos** porque gelifica a `38 °C` y **no se derrite a temperatura ambiente** (soporta hasta `80 °C`). A diferencia de la grenetina, el agar **SÍ debe hervir `2 minutos`** para activarse y rinde mucho más (`2–4 g` por `500 ml` para textura firme, textura más crujiente/quebradiza que la elástica de la grenetina).'
  },
  {
    id: 'gel_bavarois_carlota',
    category: 'gelatinas_artisticas',
    triggers: 'bavarois charlotte carlota gelatina flotante espuma postre frio capas',
    answer: 'Postres fríos de alta pastelería con gelatina: **Bavarois** une crema inglesa caliente + grenetina hidratada + crema semi-montada (textura aterciopelada para moldes); **Gelatina Flotante (Flotatina)** lleva un flan o gelatina de queso crema al centro que se despega y se rodea de gelatina cristalina de fruta creando efecto flotante al cortar.'
  },

  // ---- 3. COCTELERÍA Y MIXOLOGÍA PROFESIONAL ----
  {
    id: 'coc_equilibrio_regla',
    category: 'cocteleria_mixologia',
    triggers: 'equilibrio cocteleria mixologia proporcion sour 2 0.75 0.75 jarabe simple acido dulce espiritu',
    answer: 'La **Regla de Oro de la Mixología** equilibra 3 pilares: **Espíritu base (fuerza) + Ácido (frescura) + Dulce (cuerpo)**. La proporción maestra **Sour** es **`2 : 0.75 : 0.75`** (`60 ml` destilado : `22.5 ml` jugo cítrico recién exprimido : `22.5 ml` jarabe simple `1:1`). Cambiando el destilado nacen clásicos enteros: Ron → **Daiquiri**, Tequila → **Margarita**, Whiskey → **Whiskey Sour**, Gin → **Gimlet**.'
  },
  {
    id: 'coc_cuatro_tecnicas',
    category: 'cocteleria_mixologia',
    triggers: 'tecnicas cocteleria shaking agitado stirring refrescado muddling macerado building coctelera',
    answer: 'Las **4 Técnicas de Coctelería**: 1) **Shaking (Agitado vigoroso 10–12 s)** siempre que haya cítricos, jugos, lácteos o clara de huevo (airea y enfría); 2) **Stirring (Refrescado con cuchara de bar 20–30 s)** cuando todos los ingredientes son licores/vinos transparentes (Negroni, Manhattan, Martini) para textura sedosa sin burbujas; 3) **Muddling (Macerado suave)** para liberar aceites de hierbabuena o frutas sin destrozar hojas amargas; 4) **Building** directo en vaso con hielo (Gin Tonic, Cuba Libre).'
  },
  {
    id: 'coc_hielo_cristaleria',
    category: 'cocteleria_mixologia',
    triggers: 'hielo dilucion cocteles cristaleria copa coupe highball rocks old fashioned enfriar copa',
    answer: 'El **Hielo es un ingrediente, no solo frío**: aporta la **dilución exacta (`20–25%`)** que abre los aromas del destilado. Usa **cubos grandes y densos** (hielo cristalino) para *Old Fashioned* y *Negroni* (derriten lento), cubos medios para *Highball/Gin Tonic* y **hielo picado** para *Mojito* y coctelería *Tiki*. Enfría siempre la copa antes de servir y haz **doble colado (*fine strain*)** tras agitar.'
  },
  {
    id: 'coc_mojito_margarita',
    category: 'cocteleria_mixologia',
    triggers: 'receta mojito cubano margarita tequila ron blanco hierbabuena escarchado sal coctel clasico',
    answer: 'Dos clásicos infalibles: **Mojito**: `60 ml` ron blanco, `25 ml` lima fresca, `20 ml` jarabe simple, `8–10` hojas de hierbabuena (presionadas suavemente con palma o mortero sin triturar), hielo y top de soda. **Margarita Clásica**: `50 ml` tequila 100% agave, `25 ml` triple sec/Cointreau, `25 ml` jugo de lima fresca; agita con hielo y sirve en copa con **borde escarchado en sal**.'
  },
  {
    id: 'coc_negroni_oldfashioned',
    category: 'cocteleria_mixologia',
    triggers: 'receta negroni old fashioned manhattan martini cocteles refrescados amargos gin campari bourbon',
    answer: 'Clásicos **refrescados (*stirred*)**: **Negroni** (partes iguales `1:1:1`: `30 ml` gin, `30 ml` Campari, `30 ml` vermut rojo dulce, refrescado sobre cubo grande + *twist* de naranja). **Old Fashioned**: `60 ml` bourbon/rye, `7–10 ml` jarabe rico (`2:1`), `2–3` dashes de Angostura bitters, refrescado sobre cubo grande y perfumado con piel de naranja.'
  },
  {
    id: 'coc_sour_dryshake',
    category: 'cocteleria_mixologia',
    triggers: 'whiskey sour pisco sour dry shake espuma clara de huevo aquafaba angostura coctel',
    answer: 'Para un **Whiskey Sour o Pisco Sour** con espuma densa y sedosa usa **Dry Shake**: 1) Mezcla `60 ml` bourbon o pisco, `25 ml` limón, `20 ml` jarabe simple y `20 ml` clara de huevo pasteurizada (o **aquafaba** vegana); 2) **Agita 10 s SIN hielo** para emulsionar la espuma; 3) Añade hielo y agita 12 s más; 4) Haz doble colado y decora con 3 gotas de **Angostura** en la espuma.'
  },
  {
    id: 'coc_spritz_gintonic_espresso',
    category: 'cocteleria_mixologia',
    triggers: 'aperol spritz gin tonic perfecto espresso martini piña colada daiquiri recetas cocteles',
    answer: 'Clásicos modernos de barra: **Aperol Spritz (`3:2:1`)**: `90 ml` prosecco, `60 ml` Aperol, `30 ml` soda en copa de vino con mucho hielo y media luna de naranja. **Gin Tonic perfecto**: copa balón fría llena de hielo grande, `50 ml` gin, `150–200 ml` tónica fría vertida suave por el borde + botánico o *twist* cítrico. **Espresso Martini**: `45 ml` vodka, `25 ml` licor de café, `30 ml` espresso recién hecho, `10 ml` jarabe, agitado fuerte para crema espesa y 3 granos de café.'
  },
  {
    id: 'coc_jarabes_infusiones',
    category: 'cocteleria_mixologia',
    triggers: 'jarabe simple almibar cocteleria 1 a 1 2 a 1 shrubs infusiones siropes caseros especias',
    answer: 'Bases caseras de mixólogo: **Jarabe Simple (`1:1`)** = partes iguales de azúcar y agua disueltas en tibio (dura 2 semanas refrigerado); **Jarabe Rico (`2:1`)** = doble de azúcar, más sedoso y dura 2+ meses; **Infusiones** (albahaca, romero, jengibre, canela, maracuyá) se infusionan en el jarabe tibio 20 min y se cuelan; **Shrubs** combinan fruta + azúcar + vinagre de manzana para acidez compleja.'
  },
  {
    id: 'coc_mocktails_sin_alcohol',
    category: 'cocteleria_mixologia',
    triggers: 'mocktails cocteles sin alcohol virgen bebidas refrescantes eventos familia ninos',
    answer: 'La **Coctelería Sin Alcohol (*Mocktails*)** aplica las mismas reglas de equilibrio y presentación: usa **tés fríos infusionados** (hibisco/jamaica, té verde), **jugos cítricos frescos**, **jarabes herbales** (romero, hierbabuena, pepino, maracuyá), **ginger beer** o **agua tónica**, hielo abundante y *garnish* elegante (ej. *Virgin Mojito de Maracuyá* o *Spritz de Jamaica y Romero*).'
  },
  {
    id: 'coc_garnish_presentacion',
    category: 'cocteleria_mixologia',
    triggers: 'garnish decoracion cocteles citricos deshidratados twist aceites esenciales ahumado escarchado',
    answer: 'El **Garnish (decoración)** aporta aroma y estética (el 70% del sabor entra por el olfato): **Twist cítrico** expresado sobre la copa para rociar aceites esenciales; **rodajas de naranja/limón deshidratadas** (horno a `70–80 °C` por `3–4 h`); **ramita de romero o hierbabuena** golpeada suavemente (*slap*) o flameada; **escarchados** de sal, tajín, azúcar con canela o coco rallado.'
  },
  {
    id: 'coc_maridaje_postres',
    category: 'cocteleria_mixologia',
    triggers: 'maridaje postres y cocteles tortas chocolate frutas vinos espumosos eventos catering',
    answer: 'Regla de **Maridaje Postres + Cocteles**: el coctel debe equilibrar (o complementar) el dulzor del postre sin opacarlo. **Chocolate oscuro / Brownie** → *Espresso Martini*, *Old Fashioned* o vino tinto dulce; **Cheesecake / Frutos rojos / Gelatinas cítricas** → *Aperol Spritz*, *Prosecco* o *French 75*; **Postres tropicales (maracuyá, mango, tres leches)** → *Mojito*, *Daiquiri* o *Piña Colada*.'
  },
  {
    id: 'dec_paleta_tendencias',
    category: 'decoracion_tortas',
    triggers: 'combinar colores tortas paleta cromatica eventos bodas infantiles mesa de postres',
    answer: 'Para diseñar una **mesa de postres y tortas armónica**: aplica la regla **60-30-10** (60% color base neutro como blanco/marfil/pastel, 30% color secundario temático y 10% acento metálico oro/plata o tono vibrante), varía alturas con bases (*cake stands*) y combina texturas (torta central + gelatinas cristalinas en vasitos + shots de mousse/macarons).'
  },
  {
    id: 'coc_barra_eventos_calculo',
    category: 'cocteleria_mixologia',
    triggers: 'calcular cocteles por persona eventos fiesta barra movil cantidades botellas hielo catering',
    answer: 'Cálculo rápido para **barra de cocteles en eventos**: estima **`2` cocteles en la primera hora + `1` por cada hora adicional** por adulto (promedio `3–4` cocteles/persona en un evento de 3 h). De `1 botella de 750 ml` salen **`12 a 15` cocteles** (`50–60 ml` c/u). Calcula **`500 g` a `1 kg` de hielo por invitado** y ofrece siempre al menos 2 opciones de *mocktails* sin alcohol.'
  }
];

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { DECOR_GELATIN_COCKTAILS_META, DECOR_GELATIN_COCKTAILS_CURRICULUM };
}
