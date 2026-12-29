'use strict';

// ============================================================================
// CURRÍCULO PROFESIONAL: NORMAS ISO, CALIDAD, SST (COLOMBIA) E ICONTEC (NTC/GTC)
// ISO 9001, 14001, 45001, 27001, 25010, 31000, 19011, 42001, SG-SST (Dec. 1072,
// Res. 0312, GTC 45, COPASST, Alturas), ICONTEC (NTC 1486, 5613, 2050/RETIE),
// PHVA, Ishikawa, Pareto, 5S, Lean Six Sigma y Auditorías. SIN .PHM!
// ============================================================================

const ISO_QUALITY_SST_META = {
  id: 'iso_quality_sst_icontec_standards',
  title: 'Normas ISO, Gestión de Calidad, SST e ICONTEC',
  count: 34
};

const ISO_QUALITY_SST_CURRICULUM = [
  // ---- 1. NORMAS ISO FUNDAMENTALES ----
  {
    id: 'iso_9001',
    category: 'normas_iso_calidad',
    triggers: 'iso 9001 sistema de gestion de calidad sgc 7 principios enfoque procesos clientes riesgos',
    answer: '**ISO 9001:2015** es el estándar internacional para **Sistemas de Gestión de la Calidad (SGC)**. Se basa en el ciclo **PHVA**, el pensamiento basado en riesgos y **7 principios**: 1) Enfoque al cliente; 2) Liderazgo; 3) Compromiso de las personas; 4) Enfoque a procesos; 5) Mejora continua; 6) Toma de decisiones basada en evidencia; 7) Gestión de las relaciones. Sigue la Estructura de Alto Nivel (capítulos 4 al 10).'
  },
  {
    id: 'iso_14001',
    category: 'normas_iso_calidad',
    triggers: 'iso 14001 gestion ambiental sga aspectos impactos ambientales ciclo de vida contaminacion',
    answer: '**ISO 14001:2015** establece requisitos para un **Sistema de Gestión Ambiental (SGA)**. Exige identificar **aspectos ambientales** (elementos de una actividad que interactúan con el ambiente, ej. emisión de CO₂ o vertimiento) y evaluar sus **impactos ambientales**, adoptar perspectiva de **ciclo de vida**, cumplir requisitos legales ambientales y prevenir la contaminación.'
  },
  {
    id: 'iso_45001',
    category: 'normas_iso_calidad',
    triggers: 'iso 45001 seguridad y salud en el trabajo sst peligros riesgos laborales participacion trabajadores',
    answer: '**ISO 45001:2018** es la norma internacional de **Seguridad y Salud en el Trabajo (SST)** (reemplazó a OHSAS 18001). Su objetivo es prevenir lesiones y deterioro de la salud proporcionando lugares de trabajo seguros y saludables, destacando la **consulta y participación obligatoria de los trabajadores**, la identificación proactiva de peligros y la **jerarquía de controles**.'
  },
  {
    id: 'iso_27001',
    category: 'normas_iso_calidad',
    triggers: 'iso 27001 seguridad de la informacion sgsi confidencialidad integridad disponibilidad anexo a cia',
    answer: '**ISO/IEC 27001:2022** define cómo implantar un **Sistema de Gestión de Seguridad de la Información (SGSI)** para proteger la tríada **CIA**: **Confidencialidad** (solo autorizados acceden), **Integridad** (datos exactos sin alteración indebida) y **Disponibilidad** (acceso cuando se requiere). Incluye 93 controles en el **Anexo A** agrupados en 4 temas: organizacionales, personas, físicos y tecnológicos.'
  },
  {
    id: 'iso_25010',
    category: 'normas_iso_calidad',
    triggers: 'iso 25010 calidad de software producto atributos mantenibilidad usabilidad fiabilidad eficiencia',
    answer: '**ISO/IEC 25010** define el modelo de **calidad de producto de software** en 8 características clave: **Adecuación funcional**, **Eficiencia de desempeño** (tiempo/recursos), **Compatibilidad**, **Usabilidad**, **Fiabilidad** (tolerancia a fallos), **Seguridad**, **Mantenibilidad** (modularidad/testeabilidad) y **Portabilidad**.'
  },
  {
    id: 'iso_31000',
    category: 'normas_iso_calidad',
    triggers: 'iso 31000 gestion del riesgo matriz riesgos probabilidad impacto tratamiento mitigar transferir',
    answer: '**ISO 31000:2018** brinda directrices universales para la **Gestión del Riesgo** (no es certificable). Proceso: establecer contexto → **identificar** → **analizar** (probabilidad × impacto) → **evaluar** → **tratar** el riesgo (evitar, reducir/mitigar, compartir/transferir mediante seguro o aceptar conscientemente) con monitoreo continuo.'
  },
  {
    id: 'iso_19011',
    category: 'normas_iso_calidad',
    triggers: 'iso 19011 auditoria interna externa hallazgos no conformidad mayor menor observacion auditor',
    answer: '**ISO 19011:2018** establece directrices para **auditar sistemas de gestión** (primera parte = interna, segunda = a proveedores, tercera = certificación). Los hallazgos se clasifican en: **Conformidad**, **No Conformidad Mayor** (fallo sistémico o incumplimiento legal/crítico), **No Conformidad Menor** (incumplimiento puntual), **Observación** y **Oportunidad de Mejora**.'
  },
  {
    id: 'iso_42001',
    category: 'normas_iso_calidad',
    triggers: 'iso 42001 gestion inteligencia artificial ia etica sesgos gobernanza riesgos ia',
    answer: '**ISO/IEC 42001:2023** es el primer estándar internacional certificable para un **Sistema de Gestión de Inteligencia Artificial (AIMS)**. Exige gobernanza responsable, evaluación de impacto de IA, mitigación de sesgos, trazabilidad de datos/modelos, supervisión humana y transparencia en todo el ciclo de vida de los sistemas de IA.'
  },
  {
    id: 'iso_22000_haccp',
    category: 'normas_iso_calidad',
    triggers: 'iso 22000 haccp inocuidad alimentaria puntos criticos de control pcc bpm alimentos',
    answer: '**ISO 22000** integra la gestión de **inocuidad alimentaria** con los 7 principios **HACCP (APPCC)** y las **BPM (Buenas Prácticas de Manufactura)**: analizar peligros biológicos/químicos/físicos, definir **Puntos Críticos de Control (PCC)**, límites críticos (ej. temperatura de cocción/refrigeración), monitoreo, acciones correctivas y verificación.'
  },
  {
    id: 'iso_50001_17025',
    category: 'normas_iso_calidad',
    triggers: 'iso 50001 energia eficiencia energetica iso 17025 laboratorios calibracion ensayo acreditacion',
    answer: '**ISO 50001** gestiona el **desempeño energético** mediante línea base energética e indicadores (IDE) para reducir consumo y emisiones. **ISO/IEC 17025** certifica la **competencia técnica de laboratorios de ensayo y calibración**, garantizando trazabilidad metrológica, estimación de incertidumbre e imparcialidad.'
  },
  {
    id: 'iso_hls_estructura',
    category: 'normas_iso_calidad',
    triggers: 'estructura de alto nivel hls anexo sl capitulos normas iso sistema integrado gestion sig hseq',
    answer: 'La **Estructura de Alto Nivel (HLS / Anexo SL)** unifica los capítulos de ISO 9001, 14001, 45001 y 27001 para facilitar un **Sistema Integrado de Gestión (SIG / HSEQ)**: **Cap. 4** Contexto, **Cap. 5** Liderazgo, **Cap. 6** Planificación, **Cap. 7** Apoyo, **Cap. 8** Operación, **Cap. 9** Evaluación del desempeño y **Cap. 10** Mejora.'
  },

  // ---- 2. SST (SEGURIDAD Y SALUD EN EL TRABAJO — COLOMBIA E INTERNACIONAL) ----
  {
    id: 'sst_sgsst_colombia',
    category: 'normas_sst',
    triggers: 'sg-sst decreto 1072 2015 resolucion 0312 2019 estandares minimos sst colombia arl',
    answer: 'En **Colombia**, el **SG-SST** es obligatorio para todo empleador según el **Decreto 1072 de 2015** (Libro 2, Parte 2, Título 4, Cap. 6) y la **Resolución 0312 de 2019**, que fija los **Estándares Mínimos** según número de trabajadores y clase de riesgo (I a V): 7 estándares (<10 empleados riesgo I–III), 21 estándares (11–50 empleados riesgo I–III) y 60 estándares (>50 empleados o riesgo IV–V).'
  },
  {
    id: 'sst_gtc45',
    category: 'normas_sst',
    triggers: 'gtc 45 icontec matriz de peligros valoracion riesgos biomecanico psicosocial fisico quimico nd ne np nc nr',
    answer: 'La **GTC 45 (ICONTEC)** es la guía más usada en Colombia para elaborar la **Matriz de Identificación de Peligros, Evaluación y Valoración de Riesgos (IPEVR)**. Clasifica peligros en 7 grupos (*biológico, físico, químico, psicosocial, biomecánico, condiciones de seguridad y fenómenos naturales*) y calcula **Nivel de Probabilidad** $NP = ND \\times NE$ y **Nivel de Riesgo** $NR = NP \\times NC$ para priorizar intervención (I = Crítico no aceptable hasta IV = Aceptable).'
  },
  {
    id: 'sst_jerarquia_controles',
    category: 'normas_sst',
    triggers: 'jerarquia de controles sst eliminacion sustitucion controles ingenieria administrativos epp',
    answer: 'La **Jerarquía de Controles en SST** (ISO 45001 / GTC 45) ordena las medidas de **mayor a menor eficacia**: 1) **Eliminación** (suprimir el peligro); 2) **Sustitución** (reemplazar por algo menos peligroso); 3) **Controles de Ingeniería** (guardas, ventilación, aislamiento); 4) **Controles Administrativos** (señalización, procedimientos, rotación, capacitación); 5) **EPP** (última barrera: casco, guantes, gafas, arnés).'
  },
  {
    id: 'sst_copasst_convivencia',
    category: 'normas_sst',
    triggers: 'copasst vigia sst comite de convivencia laboral acoso laboral ley 1010 resolucion 652',
    answer: 'El **COPASST** (Comité Paritario de Seguridad y Salud en el Trabajo, obligatorio desde 10 trabajadores; <10 usa **Vigía SST**) promueve, inspecciona y vigila las normas de SST con igual representación de empleador y trabajadores (período de 2 años). El **Comité de Convivencia Laboral** previene y gestiona confidencialmente casos de acoso laboral y riesgo psicosocial.'
  },
  {
    id: 'sst_accidentes_investigacion',
    category: 'normas_sst',
    triggers: 'investigacion accidente de trabajo incidente resolucion 1401 furat arl arbol de causas acto inseguro',
    answer: 'Un **Incidente** es un casi-accidente sin lesión; un **Accidente de Trabajo (AT)** produce lesión, perturbación o muerte por causa u ocasión del trabajo y debe reportarse a la ARL en **2 días hábiles (FURAT)**. Según la **Resolución 1401 de 2007**, todo AT e incidente se investiga en máximo **15 días** buscando **causas inmediatas** (actos/condiciones subestándar) y **causas básicas** (factores personales/del trabajo) sin buscar culpables sino soluciones.'
  },
  {
    id: 'sst_alturas_emergencias',
    category: 'normas_sst',
    triggers: 'trabajo en alturas resolucion 4272 arnes linea de vida plan de emergencias brigada simulacro',
    answer: 'En Colombia, la **Resolución 4272 de 2021** regula el **Trabajo en Alturas** a partir de **2.0 metros** sobre un nivel inferior (exige permiso de trabajo, curso certificado, arnés certificado, línea de vida, inspección previa y plan de rescate). Todo centro de trabajo debe tener además **Plan de Prevención, Preparación y Respuesta ante Emergencias**, brigada entrenada y al menos 1 simulacro anual.'
  },
  {
    id: 'sst_epp_ergonomia',
    category: 'normas_sst',
    triggers: 'epp elementos proteccion personal ergonomia pausas activas postura oficina riesgo biomecanico',
    answer: 'Los **EPP** deben entregarse sin costo al trabajador, con matriz de EPP por cargo, registro de entrega y capacitación de uso/mantenimiento. Para **riesgo biomecánico en oficina**, ajusta la silla con espalda recta y pies apoyados, borde superior del monitor a la altura de los ojos, muñecas neutras y realiza **pausas activas** cada 2 horas.'
  },
  {
    id: 'sst_psicosocial',
    category: 'normas_sst',
    triggers: 'riesgo psicosocial bateria mintrabajo estres laboral burnout resolucion 2764',
    answer: 'El **Riesgo Psicosocial** (Resolución 2764 de 2022 en Colombia) se evalúa mediante la **Batería de Instrumentos del Ministerio del Trabajo** aplicada por psicólogo especialista en SST, analizando factores intralaborales (carga, liderazgo, control), extralaborales e individuales para prevenir estrés crónico y *burnout*.'
  },

  // ---- 3. ICONTEC Y NORMAS TÉCNICAS COLOMBIANAS (NTC) ----
  {
    id: 'icontec_que_es',
    category: 'normas_icontec',
    triggers: 'que es icontec diferencia ntc gtc norma tecnica colombiana guia tecnica certificacion',
    answer: '**ICONTEC** (Instituto Colombiano de Normas Técnicas y Certificación) es el organismo nacional de normalización en Colombia y representante ante ISO/IEC. Emite **NTC (Normas Técnicas Colombianas)** con requisitos técnicos consensuados (voluntarias salvo cuando una ley las vuelve obligatorias) y **GTC (Guías Técnicas Colombianas)** con recomendaciones metodológicas como la GTC 45.'
  },
  {
    id: 'icontec_ntc1486',
    category: 'normas_icontec',
    triggers: 'ntc 1486 normas icontec trabajo escrito tesis margenes portada tabla contenido apa vs icontec',
    answer: 'La **NTC 1486 (ICONTEC)** regula la presentación de **trabajos escritos y tesis** en Colombia: **Márgenes** estándar: Superior `3 cm` (`4 cm` en hojas con título de capítulo), Izquierdo `4 cm` (para encuadernación), Derecho `2 cm`, Inferior `3 cm`; fuente legible (ej. Arial 12); estructura en **Preliminares** (cubierta, portada, tabla de contenido), **Cuerpo** (introducción, capítulos, conclusiones) y **Complementarios** (bibliografía, anexos). A diferencia de **APA 7**, ICONTEC usa numeración decimal (`1.`, `1.1`) y márgenes asimétricos.'
  },
  {
    id: 'icontec_ntc5613',
    category: 'normas_icontec',
    triggers: 'ntc 5613 ntc 4490 referencias bibliograficas citas pie de pagina icontec bibliografia',
    answer: 'Las normas **NTC 5613** y **NTC 4490 (ICONTEC)** definen cómo redactar **referencias bibliográficas y fuentes electrónicas**: `APELLIDO, Nombre. Título del libro. Edición. Ciudad: Editorial, Año. Páginas.` Las citas en ICONTEC suelen ir con **llamada superíndice y nota al pie de página** (con *Ibíd.* y *Op. cit.*), a diferencia del formato autor-fecha `(Apellido, Año)` de APA.'
  },
  {
    id: 'icontec_ntc2050_retie',
    category: 'normas_icontec',
    triggers: 'ntc 2050 codigo electrico colombiano retie instalaciones electricas puesta a tierra seguridad electrica',
    answer: 'La **NTC 2050** es el **Código Eléctrico Colombiano** (basado en NEC) que fija especificaciones técnicas para diseño e instalación eléctrica segura (calibres, protecciones, puesta a tierra, códigos de color). El **RETIE** (Reglamento Técnico de Instalaciones Eléctricas, MinMinas) es de **cumplimiento obligatorio** en Colombia para proteger la vida humana contra riesgos eléctricos.'
  },

  // ---- 4. HERRAMIENTAS DE CALIDAD Y MEJORA CONTINUA ----
  {
    id: 'cal_phva_deming',
    category: 'normas_iso_calidad',
    triggers: 'ciclo phva pdca deming planear hacer verificar actuar mejora continua calidad',
    answer: 'El **Ciclo PHVA / PDCA (Deming)** es el motor de todas las normas ISO: **P (Planear)** definir objetivos, procesos y riesgos; **H (Hacer)** ejecutar lo planificado; **V (Verificar)** medir indicadores, auditar y comparar contra metas; **A (Actuar)** tomar acciones correctivas y estandarizar mejoras para reiniciar el ciclo a un nivel superior.'
  },
  {
    id: 'cal_ishikawa_6m',
    category: 'normas_iso_calidad',
    triggers: 'diagrama de ishikawa espina de pescado 6m causa raiz 5 porques analisis fallas calidad',
    answer: 'Para hallar la **causa raíz** de una no conformidad combina el **Diagrama de Ishikawa (Espina de Pescado)** agrupando causas en las **6M** (*Mano de obra, Maquinaria, Materiales, Métodos, Medición y Medio ambiente*) con los **5 Porqués** (preguntar "¿por qué ocurrió?" sucesivamente hasta llegar a la falla de proceso/sistema, no al síntoma superficial).'
  },
  {
    id: 'cal_pareto_spc',
    category: 'normas_iso_calidad',
    triggers: 'diagrama de pareto 80 20 7 herramientas de la calidad cartas de control spc histograma',
    answer: 'Las **7 Herramientas Básicas de la Calidad**: 1) Hoja de verificación; 2) Histograma; 3) **Diagrama de Pareto** (principio 80/20: el 20% de las causas genera el 80% de los defectos, ideal para priorizar); 4) Ishikawa; 5) Estratificación; 6) Diagrama de dispersión; 7) **Cartas de Control (SPC)** con límites `UCL/LCL` para distinguir variación común de causas especiales.'
  },
  {
    id: 'cal_nc_correccion_ac',
    category: 'normas_iso_calidad',
    triggers: 'no conformidad correccion accion correctiva diferencia tratamiento hallazgo auditoria',
    answer: 'Diferencia clave en auditorías ISO: **No Conformidad (NC)** es el incumplimiento de un requisito. **Corrección** es la solución inmediata al síntoma (ej. reemplazar un lote defectuoso o corregir un registro). **Acción Correctiva (AC)** elimina la **causa raíz** para que la no conformidad **no vuelva a ocurrir**, y siempre requiere verificar su eficacia.'
  },
  {
    id: 'cal_lean_5s_kaizen',
    category: 'normas_iso_calidad',
    triggers: 'lean manufacturing 5s seiri seiton seiso seiketsu shitsuke kaizen desperdicios muda',
    answer: 'La metodología **5S** crea espacios de trabajo seguros y eficientes: 1) **Seiri** (Clasificar: separar lo necesario de lo inútil); 2) **Seiton** (Ordenar: un lugar para cada cosa); 3) **Seiso** (Limpiar e inspeccionar); 4) **Seiketsu** (Estandarizar); 5) **Shitsuke** (Disciplina). **Lean + Kaizen** eliminan los 8 desperdicios (*Muda*: sobreproducción, esperas, transporte, sobreproceso, inventario, movimiento, defectos y talento desaprovechado).'
  },
  {
    id: 'cal_six_sigma_dmaic',
    category: 'normas_iso_calidad',
    triggers: 'six sigma dmaic definir medir analizar mejorar controlar defectos dpmo variabilidad',
    answer: '**Six Sigma** reduce la variabilidad de los procesos hasta un máximo de **3.4 defectos por millón de oportunidades (DPMO)**. Su metodología estructurada es **DMAIC**: **D**efinir (alcance y voz del cliente), **M**edir (línea base estadística), **A**nalizar (causas raíz con datos), **I**mprove/Mejorar (pilotos y optimización) y **C**ontrolar (cartas SPC para sostener el logro).'
  },
  {
    id: 'cal_kpis_indicadores',
    category: 'normas_iso_calidad',
    triggers: 'indicadores de gestion kpi eficacia eficiencia efectividad ficha tecnica indicador metas',
    answer: 'En sistemas de gestión distingue bien los 3 tipos de **KPIs**: **Eficacia** (¿cumplimos la meta/resultado esperado?), **Eficiencia** (¿qué tan bien usamos tiempo, dinero y recursos?) y **Efectividad** (impacto real sostenido combinando eficacia + eficiencia). Todo KPI debe tener fórmula exacta, fuente de datos, frecuencia, responsable y meta.'
  },
  {
    id: 'cal_mapa_procesos_sipoc',
    category: 'normas_iso_calidad',
    triggers: 'mapa de procesos caracterizacion sipoc estrategicos misionales apoyo entradas salidas',
    answer: 'Un **Mapa de Procesos** ISO 9001 organiza la empresa en 3 niveles: **Estratégicos** (dirección, calidad), **Misionales / Clave** (creación de valor al cliente) y **De Apoyo** (talento humano, TI, compras, SST). Cada proceso se documenta con su caracterización **SIPOC**: *Suppliers (Proveedores) → Inputs (Entradas) → Process (Actividades PHVA) → Outputs (Salidas) → Customers (Clientes)*.'
  },
  {
    id: 'cal_informacion_documentada',
    category: 'normas_iso_calidad',
    triggers: 'informacion documentada control de documentos registros versionamiento obsoletos iso 9001',
    answer: 'ISO 9001:2015 llama **Información Documentada** tanto a documentos (procedimientos, políticas — que se actualizan y controlan por versión/código/aprobación) como a **registros** (evidencias de resultados alcanzados — que se protegen contra alteración y tienen tiempo de retención y disposición final).'
  },
  {
    id: 'cal_contexto_dofa',
    category: 'normas_iso_calidad',
    triggers: 'contexto organizacion matriz dofa foda pestel partes interesadas capitulo 4 iso',
    answer: 'El **Capítulo 4 (Contexto de la Organización)** en normas ISO se documenta analizando cuestiones internas y externas mediante **DOFA (FODA)** y **PESTEL** (Político, Económico, Social, Tecnológico, Ecológico, Legal), más una **Matriz de Partes Interesadas** (clientes, empleados, entes reguladores, proveedores, comunidad) con sus requisitos y seguimiento.'
  },
  {
    id: 'cal_auditoria_preparar',
    category: 'normas_iso_calidad',
    triggers: 'como preparar auditoria iso lista de chequeo evidencias plan auditoria certificacion',
    answer: 'Cómo preparar con éxito una **auditoría ISO / SG-SST**: 1) Revisa el **Plan de Auditoría** y el alcance; 2) Verifica que las **evidencias y registros** estén completos, firmados y vigentes; 3) Comprueba el cierre eficaz de **no conformidades previas**; 4) Socializa política, objetivos e indicadores con el equipo (no memorizar, sino entender cómo impactan su cargo); 5) Responde al auditor solo lo que pregunta y con evidencia objetiva.'
  }
];

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { ISO_QUALITY_SST_META, ISO_QUALITY_SST_CURRICULUM };
}
