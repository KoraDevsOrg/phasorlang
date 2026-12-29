'use strict';

// ============================================================================
// ESPECIALIZACIÓN EN REPOSTERÍA, PASTELERÍA Y PANADERÍA DULCE (PROFESIONAL)
// Ciencia de ingredientes, harinas, leudantes, horneado en altitud, 3 merengues,
// templado de chocolate, cremas (pastelera, ganache, buttercream, chantilly),
// masas (sablée, choux, hojaldre, genovés), postres clásicos y diagnóstico de fallos.
// Respuesta experta instantánea (<15 ms) en .PHB Int8 Q8 SIN requerir .PHM.
// ============================================================================

const PASTRY_BAKING_META = {
  id: 'pastry_baking_specialization',
  title: 'Especialización Profesional en Repostería y Pastelería',
  count: 30
};

const PASTRY_BAKING_CURRICULUM = [
  // ---- 1. CIENCIA DE LA REPOSTERÍA Y HORNEADO ----
  {
    id: 'rep_harinas_proteina',
    category: 'reposteria_especializacion',
    triggers: 'tipos de harina reposteria proteina gluten harina floja pastelera fuerza todo uso',
    answer: 'En repostería la clave es el porcentaje de **proteína (gluten)** de la harina: **Harina floja / pastelera (`7–9%`)** da bizcochos y galletas ultra tiernos; **Harina todo uso (`10–11%`)** sirve para tortas, brownies y masa quebrada; **Harina de fuerza (`12–14%`)** es para panes enriquecidos como brioche, panettone y croissants. Regla de oro: **pesa siempre en gramos** con gramera, nunca solo en tazas.'
  },
  {
    id: 'rep_leudantes',
    category: 'reposteria_especializacion',
    triggers: 'polvo de hornear bicarbonato de sodio levadura diferencia agentes leudantes reposteria',
    answer: 'Diferencia entre **leudantes**: el **Bicarbonato de sodio** necesita un ingrediente ácido (yogur, limón, cacao natural, panela) para reaccionar de inmediato (es 3–4× más potente que el polvo de hornear). El **Polvo de hornear** ya trae ácido incorporado (doble acción: al humedecerse y con el calor del horno). La **Levadura biológica** fermenta azúcares produciendo CO₂ y aroma complejo (brioche, donas, rollos de canela).'
  },
  {
    id: 'rep_altitud_bogota',
    category: 'reposteria_especializacion',
    triggers: 'hornear en altura altitud bogota torta se hunde ajustar receta presion atmosferica',
    answer: 'Al **hornear en altura** (ej. Bogotá a 2,600 m, donde la presión atmosférica es menor y las burbujas se expanden demasiado rápido antes de cuajar la miga): 1) **Reduce el polvo de hornear** en `20–25%`; 2) **Sube la temperatura del horno** `+10 °C` (ej. de 175 °C a 185 °C) para fijar la estructura antes; 3) **Reduce ligeramente el azúcar** (`-5%`) y añade `+1 a 2 cdas` de líquido o harina si la masa es muy delicada.'
  },
  {
    id: 'rep_horno_temperaturas',
    category: 'reposteria_especializacion',
    triggers: 'temperatura horno precalentar conveccion calor arriba abajo cuanto tiempo hornear torta',
    answer: 'Reglas de **horneado profesional**: precalienta siempre `15–20 min` antes y usa un termómetro de horno interno (muchos hornos desvían ±20 °C). Si usas **convección (ventilador)**, baja la temperatura `-15 a -20 °C` frente al calor estático. **No abras la puerta** durante los primeros `2/3` del horneado o el cambio térmico hundirá el bizcocho.'
  },
  {
    id: 'rep_funcion_ingredientes',
    category: 'reposteria_especializacion',
    triggers: 'funcion mantequilla azucar huevos sal ingredientes temperatura ambiente cremado reposteria',
    answer: 'Química básica en pastelería: **Mantequilla** aporta sabor y ternura (debe estar en pomada ~18–20 °C para cremar bien con azúcar); **Azúcar** da dulzor, retiene humedad y dora (Maillard/caramelización); **Huevos** a temperatura ambiente emulsionan mejor, aportan estructura (clara) y cremosidad (yema); una pizca de **Sal** potencia el dulzor y el chocolate.'
  },

  // ---- 2. TÉCNICAS MAESTRAS (MERENGUES, CHOCOLATE, CARAMELO, CREMAS) ----
  {
    id: 'rep_tres_merengues',
    category: 'reposteria_especializacion',
    triggers: 'merengue frances suizo italiano diferencia temperaturas almibar 118 grados estabilidad',
    answer: 'Los **3 Merengues Clásicos** (proporción estándar `1 parte claras : 2 partes azúcar`): 1) **Francés**: claras batidas en frío añadiendo azúcar poco a poco (ideal para hornear suspiros/pavlova, no apto crudo); 2) **Suizo**: calentar claras + azúcar al baño María a `60–65 °C` hasta disolver y batir hasta enfriar (brillante y pasteurizado); 3) **Italiano**: verter almíbar a `118 °C` en hilo sobre claras montadas (el más estable y sedoso para tartas y buttercream).'
  },
  {
    id: 'rep_templado_chocolate',
    category: 'reposteria_especializacion',
    triggers: 'templar chocolate atemperado cobertura brillo snap curva temperatura oscuro leche blanco',
    answer: 'El **Templado del Chocolate** alinea los cristales Beta-V de la manteca de cacao para lograr brillo espejo y quiebre seco (*snap*): **Chocolate Oscuro**: fundir `45–50 °C` → enfriar `27–28 °C` → subir trabajo `31–32 °C`; **Con Leche**: `45 °C → 26–27 °C → 29–30 °C`; **Blanco**: `40–45 °C → 25–26 °C → 27–28 °C`. Método más fácil en casa: **por siembra** (agregar 25–30% de chocolate picado al fundido).'
  },
  {
    id: 'rep_caramelo_azucar',
    category: 'reposteria_especializacion',
    triggers: 'caramelo seco humedo cristalizar azucar salsa caramelo salado punto bola blanda',
    answer: 'Para un **Caramelo perfecto sin que se cristalice**: en **caramelo húmedo** (azúcar + agua), **no revuelvas** con cuchara una vez hierve (solo gira la olla suavemente) y añade unas gotas de limón o glucosa; en **caramelo seco**, agrega el azúcar en capas finas a fuego medio. Para **caramelo salado**, retira del fuego al color ámbar (`170 °C`), añade crema de leche **caliente** poco a poco (cuidado con el vapor), mantequilla y sal en escamas.'
  },
  {
    id: 'rep_crema_pastelera',
    category: 'reposteria_especializacion',
    triggers: 'crema pastelera receta tecnica yemas maicena vainilla leche grumos diplomat',
    answer: '**Crema Pastelera clásica** (para rellenos, tartaletas y milhojas): calienta `500 ml` de leche con vainilla; aparte mezcla `4 yemas + 100 g azúcar + 40 g maicena`; **atempera** vertiendo un poco de leche caliente sobre las yemas sin dejar de batir, regresa todo a la olla a fuego medio batiendo hasta hervir `1 min` para cocinar el almidón; retira, agrega `30 g` mantequilla y cubre con film **a piel** para evitar nata. Mezclada con crema batida se vuelve **Crema Diplomática**.'
  },
  {
    id: 'rep_ganache',
    category: 'reposteria_especializacion',
    triggers: 'ganache de chocolate proporciones crema de leche cobertura relleno trufas bordes perfectos',
    answer: 'Proporciones universales de **Ganache** (Chocolate : Crema de leche 35% grasa): **1:1** (glaseado fluido o relleno suave de chocolate oscuro); **2:1** (trufas y cobertura firme de bordes afilados con chocolate oscuro); **3:1** (cobertura firme con chocolate con leche o blanco); **1:2** (ganache montada ligera). Vierte la crema caliente sobre el chocolate picado, espera 2 min y emulsiona desde el centro.'
  },
  {
    id: 'rep_buttercream_chantilly',
    category: 'reposteria_especializacion',
    triggers: 'buttercream merengue suizo americano crema chantilly estable queso crema frosting cobertura',
    answer: 'Coberturas clave: **Chantilly estable** (crema fría `35%` grasa a `4 °C` + `10%` azúcar pulverizada + estabilizante opcional como leche en polvo o queso mascarpone); **Buttercream Americano** (mantequilla + azúcar glass, muy dulce y rápido); **Buttercream de Merengue Suizo (SMBC)** (merengue suizo enfriado + mantequilla en cubos: sedoso, menos dulce y perfecto para alisar tortas elegantes).'
  },
  {
    id: 'rep_mousse_curd',
    category: 'reposteria_especializacion',
    triggers: 'mousse chocolate frutas gelatina hidratar lemon curd crema de limon maracuya',
    answer: 'Una **Mousse** combina una base saborizada (ganache, puré de fruta o crema inglesa + gelatina hidratada en `5×` su peso en agua fría) con un agente aireador (crema semi-montada y/o merengue) integrados con **movimientos envolventes** para no perder aire. El **Lemon/Maracuyá Curd** se cocina a fuego suave con jugo cítrico, azúcar, yemas/huevos y mantequilla hasta espesar (`82 °C`).'
  },

  // ---- 3. MASAS FUNDAMENTALES ----
  {
    id: 'rep_bizcocho_genoves',
    category: 'reposteria_especializacion',
    triggers: 'bizcocho genoves esponja torta esponjosa metodo espumoso punto de letra tres leches',
    answer: 'El **Bizcocho Genovés** (sin polvo de hornear ni mantequilla, ideal para Tres Leches y brazos de reina) usa la regla `1 huevo : 30 g azúcar : 30 g harina`. Bate huevos + azúcar hasta **punto de letra / cinta** (blanquecino y espeso, 8–10 min), incorpora la harina tamizada en 3 tandas con **espátula en movimientos envolventes** y hornea a `175 °C` (`25–30 min`).'
  },
  {
    id: 'rep_masa_quebrada_sablee',
    category: 'reposteria_especializacion',
    triggers: 'masa quebrada sablee sucree brisee tarta pie hornear en blanco blind baking encoge',
    answer: 'Para una **Masa Sablée / Quebrada** crujiente que **no se encoja**: usa mantequilla **muy fría** en cubos, trabaja lo mínimo posible (*arenado* o *fraisage*) para no desarrollar gluten, **refrigera 1 hora** antes y después de forrar el molde, pincha la base y haz **horneado en blanco (*blind baking*)** con papel horno y peso (garbanzos/frijoles) a `180 °C` por `15 min`.'
  },
  {
    id: 'rep_masa_choux',
    category: 'reposteria_especializacion',
    triggers: 'masa choux profiteroles eclairs bombas choux craquelin huevos punto de pico',
    answer: 'La **Masa Choux** (profiteroles, éclairs, Paris-Brest) tiene doble cocción: 1) Hierve agua/leche + mantequilla + sal, añade harina de golpe y seca la masa en la olla (`panade`) hasta que se despegue; 2) Retira, entibia y agrega **huevos uno a uno** hasta lograr consistencia de **"V" o pico de pato** al levantar la espátula; 3) Hornea a `200 °C` sin abrir el horno para que inflen huecos por el vapor.'
  },
  {
    id: 'rep_hojaldre_croissant',
    category: 'reposteria_especializacion',
    triggers: 'hojaldre masa laminada croissants milhojas empaste dobleces vueltas mantequilla fria',
    answer: 'El **Hojaldre** y la masa de **Croissant** (hojaldre levado) se basan en **laminar** mantequilla fría dentro de un amasijo mediante vueltas simples (en 3) o dobles (en 4), generando cientos de capas (`27` a `729` capas). Secreto absoluto: **mantener la mantequilla fría y plástica** refrigerando 30 min entre cada par de dobleces para que no se funda con la masa y al hornear el vapor separe capas crocantes.'
  },

  // ---- 4. POSTRES CLÁSICOS Y TÉCNICAS AVANZADAS ----
  {
    id: 'rep_cheesecake',
    category: 'reposteria_especializacion',
    triggers: 'cheesecake horneado sin grietas bano maria queso crema temperatura tarta de queso vasca',
    answer: 'Para un **Cheesecake horneado cremoso y sin grietas**: 1) Todos los ingredientes a temperatura ambiente; 2) Bate a **velocidad baja** (el exceso de aire lo infla y luego lo agrieta); 3) Hornea al **baño María** a `155–160 °C` hasta que los bordes cuajen y el centro tiemble suave como gelatina; 4) Apaga el horno, deja la puerta entreabierta `1 hora` y refrigera toda la noche. *(En la Tarta de Queso Vasca, en cambio, se hornea a `210–220 °C` sin baño María para dorar la superficie.)*'
  },
  {
    id: 'rep_brownie_fudgy',
    category: 'reposteria_especializacion',
    triggers: 'brownie perfecto costra brillante crinkly top fudgy chocolate melcochudo receta',
    answer: 'El secreto del **Brownie *fudgy* con costra brillante (*crinkly top*)**: bate bien los **huevos con el azúcar** (`3–5 min`) hasta disolver el azúcar en la superficie, mezcla chocolate real fundido con mantequilla, usa **poca harina** y nada de polvo de hornear, y **retíralo del horno cuando el palillo salga con migas húmedas** (si sale seco, se sobrecoció). Enfría antes de cortar.'
  },
  {
    id: 'rep_macarons',
    category: 'reposteria_especializacion',
    triggers: 'macarons franceses harina de almendra macaronage piel pie horneado merengue',
    answer: 'Claves de los **Macarons** (almendra + azúcar glass tamizados 2× + merengue firme): el **macaronage** (integrar con espátula aplastando suavemente contra el bol) se detiene exactamente cuando la masa cae en cinta continua formando un "8" que se integra en 15–20 s; deja **secar la costra** hasta que no se pegue al dedo (`30–45 min`) para que al hornear a `145–150 °C` salga el clásico **"pie"**.'
  },
  {
    id: 'rep_tiramisu',
    category: 'reposteria_especializacion',
    triggers: 'tiramisu italiano receta autentica mascarpone cafe bizcochuelo sabayon cacao',
    answer: 'El **Tiramisú auténtico** lleva **queso Mascarpone**, crema de yemas pasteurizadas (*pâte à bombe* o sabayón con azúcar), claras montadas o crema batida suave, **bizcochuelos savoiardi** mojados **solo 1 segundo** en espresso frío (con toque opcional de Marsala o amaretto), reposo mínimo de `6–12 horas` en nevera y cacao amargo espolvoreado justo antes de servir.'
  },
  {
    id: 'rep_tres_leches',
    category: 'reposteria_especializacion',
    triggers: 'torta tres leches bizcocho leche condensada evaporada crema de leche empapar merengue',
    answer: 'Para un **Tres Leches** jugoso que no se deshaga: hornea un **bizcocho genovés** firme y deja enfriar; mezcla partes iguales de **leche condensada + leche evaporada + crema de leche** (o leche entera) con vainilla/canela; pincha el bizcocho, báñalo en frío y refrigera mínimo `8 horas` antes de cubrir con chantilly o merengue italiano.'
  },
  {
    id: 'rep_galletas_ny',
    category: 'reposteria_especializacion',
    triggers: 'galletas cookies chips chocolate estilo nueva york crujientes suaves frio reposo',
    answer: 'Secretos de las **Galletas con Chips de Chocolate** perfectas: combina **azúcar morena** (humedad y toque caramelo) + **azúcar blanca** (bordes crujientes), **refrigera la masa mínimo 2 horas** (evita que se desparramen y concentra el sabor), hornea a `185 °C` (`10–12 min`) y sácalas cuando el centro aún parezca tierno (terminan de cuajar en la bandeja).'
  },
  {
    id: 'rep_flan_creme_brulee',
    category: 'reposteria_especializacion',
    triggers: 'flan casero creme brulee bano maria burbujas soplete caramelo natilla',
    answer: 'Para un **Flan** o **Crème Brûlée** sedoso **sin burbujas/agujeros**: mezcla huevos + leche/crema + azúcar suavemente **sin batir aire**, cuela la mezcla, hornea al **baño María** a baja temperatura (`150 °C`) para que las proteínas del huevo coagulen lento sin hervir (`< 85 °C`). En la Crème Brûlée, carameliza azúcar fino con soplete justo al servir.'
  },
  {
    id: 'rep_rollos_canela',
    category: 'reposteria_especializacion',
    triggers: 'rollos de canela cinnamon rolls masa brioche levado glaseado queso crema esponjosos',
    answer: 'Para **Rollos de Canela** ultra esponjosos: usa masa enriquecida tipo **brioche** (leche tibia, mantequilla, huevo, levadura), amasa hasta prueba de ventana, haz **dos levados** (1 h en bloque + 40 min ya formados), vierte un chorrito de crema de leche tibia sobre los rollos antes de hornear a `175 °C` y cubre tibios con glaseado de queso crema.'
  },

  // ---- 5. DIAGNÓSTICO DE ERRORES, SIN GLUTEN, DECORACIÓN Y COSTEO ----
  {
    id: 'rep_error_torta_hundida',
    category: 'reposteria_diagnostico',
    triggers: 'por que se hundio mi torta en el centro bizcocho crudo apelmazado errores horneado',
    answer: 'Las 5 causas reales de una **torta hundida en el centro**: 1) **Exceso de polvo de hornear** (infla rápido y colapsa, muy común en altura); 2) **Abrir el horno antes de tiempo**; 3) **Horno demasiado caliente** (dora fuera y queda cruda dentro) o demasiado frío; 4) **Exceso de batido** tras añadir la harina (desarrolla gluten); 5) **Sacarla antes de tiempo** (comprueba con palillo en el centro).'
  },
  {
    id: 'rep_error_crema_cortada',
    category: 'reposteria_diagnostico',
    triggers: 'se corto el buttercream se corto la ganache se separo la crema como arreglar salvar',
    answer: 'Cómo **rescatar cremas cortadas**: 1) **Buttercream cortado por frío**: entibia el bol 5 segundos con secador o baño María y sigue batiendo hasta emulsionar (si está muy líquido por calor, refrigera 15 min y bate); 2) **Ganache cortada (grasosa)**: agrega `1–2 cdas` de leche o crema caliente y emulsiona con batidora de inmersión o espátula en el centro.'
  },
  {
    id: 'rep_sin_gluten_vegano',
    category: 'reposteria_especializacion',
    triggers: 'reposteria sin gluten celiacos harina almendra arroz goma xantana vegano aquafaba sustituto huevo',
    answer: 'En **Repostería Sin Gluten**, mezcla harinas (ej. `60%` arroz + `25%` fécula de maíz/yuca + `15%` almendra) y añade **goma xantana** (`1/4` a `1/2 cdta` por taza) para imitar la elasticidad del gluten. En **Repostería Vegana**, sustituye 1 huevo por `1 cda` de linaza/chía molida + `3 cdas` de agua (tortas) o usa **aquafaba** (líquido de garbanzo montado) para merengues y mousses.'
  },
  {
    id: 'rep_decoracion_crumb_coat',
    category: 'reposteria_especializacion',
    triggers: 'decorar tortas capa recogemigas crumb coat alisar buttercream manga pastelera boquillas',
    answer: 'Técnica profesional de **decoración de tortas**: 1) Nivela los bizcochos fríos y rellena con un **aro de contención** de crema firme alrededor del borde; 2) Aplica la **capa recogemigas (*crumb coat*)** finita y refrigera `20–30 min`; 3) Aplica la capa final sobre base giratoria con rasqueta/espátula metálica a 45° para bordes lisos y afilados.'
  },
  {
    id: 'rep_conservacion_inocuidad',
    category: 'reposteria_especializacion',
    triggers: 'conservar tortas postres nevera congelar bizcochos cadena de frio vida util reposteria',
    answer: 'Conservación segura en pastelería: los **bizcochos sin rellenar** se pueden envolver en doble film y **congelar hasta 2 meses** sin perder humedad; postres con **crema pastelera, chantilly, mascarpone o fruta fresca** requieren refrigeración obligatoria a `≤ 4 °C` (vida útil `3–4 días`); tortas cubiertas en ganache o fondant se conservan frescas en caja hermética sin humedad excesiva.'
  },
  {
    id: 'rep_costeo_emprendimiento',
    category: 'reposteria_especializacion',
    triggers: 'como cobrar tortas costeo reposteria precio de venta receta estandar margen emprendimiento pasteleria',
    answer: 'Para **costear y poner precio a tus postres** profesionalmente: 1) Crea una **Receta Estándar en gramos** calculando costo exacto de cada ingrediente + empaque (caja, base, cinta); 2) Suma **Costos Indirectos** (`15–20%`: gas/horno, luz, agua, desgaste); 3) Suma **Mano de Obra** (tu tarifa por hora × horas reales de horneado y decoración); 4) Aplica tu **margen de utilidad** (`30–50%` mínimo) para que el negocio sea rentable.'
  }
];

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { PASTRY_BAKING_META, PASTRY_BAKING_CURRICULUM };
}
