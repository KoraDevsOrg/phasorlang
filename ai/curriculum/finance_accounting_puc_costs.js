'use strict';

// ============================================================================
// CURRÍCULO EXPERTO: FINANZAS, CONTADURÍA PÚBLICA, COSTOS, PUC Y PROCESOS
// Ecuación patrimonial, Partida Doble, PUC (Dec. 2650), NIIF/IFRS, Estados
// Financieros, Indicadores (EBITDA, ROE, ROA, Liquidez), VPN/TIR/WACC,
// Costeo (Órdenes, Procesos, ABC, Punto de Equilibrio, Kardex), IVA/Retefuente,
// Nómina/Prestaciones, Conciliación Bancaria y Cierre Contable. SIN .PHM!
// ============================================================================

const FINANCE_ACCOUNTING_META = {
  id: 'finance_accounting_puc_costs',
  title: 'Experto en Finanzas, Contaduría Pública, Costos, PUC y Procesos',
  count: 34
};

const FINANCE_ACCOUNTING_CURRICULUM = [
  // ---- 1. FUNDAMENTOS CONTABLES, PARTIDA DOBLE Y PUC ----
  {
    id: 'fin_ecuacion_partida_doble',
    category: 'finanzas_contaduria',
    triggers: 'ecuacion contable patrimonial activo pasivo patrimonio partida doble debito credito asiento',
    answer: 'La **Ecuación Patrimonial** fundamental es $\\text{Activo} = \\text{Pasivo} + \\text{Patrimonio}$. Por el principio de **Partida Doble** (Luca Pacioli), todo hecho económico afecta al menos dos cuentas y la suma de **Débitos** siempre iguala la suma de **Créditos** ($\\sum \\text{Débitos} = \\sum \\text{Créditos}$).'
  },
  {
    id: 'fin_puc_estructura',
    category: 'finanzas_contaduria',
    triggers: 'puc plan unico de cuentas estructura clases grupos cuentas subcuentas decreto 2650 colombia',
    answer: 'El **PUC (Plan Único de Cuentas en Colombia)** organiza las cuentas en 4 niveles jerárquicos: **1 dígito = Clase**, **2 dígitos = Grupo**, **4 dígitos = Cuenta**, **6 dígitos = Subcuenta** (y 8+ auxiliar). Las **9 Clases** son: **1** Activo, **2** Pasivo, **3** Patrimonio, **4** Ingresos, **5** Gastos, **6** Costos de Ventas, **7** Costos de Producción, **8** Cuentas de Orden Deudoras y **9** Cuentas de Orden Acreedoras.'
  },
  {
    id: 'fin_puc_naturaleza',
    category: 'finanzas_contaduria',
    triggers: 'naturaleza de las cuentas puc debito credito cuando aumenta disminuye activo pasivo gasto ingreso',
    answer: 'Regla de oro de **naturaleza de las cuentas (PUC)**: las clases **1 (Activo), 5 (Gastos), 6 (Costos de Ventas) y 7 (Costos de Producción)** son de naturaleza **DÉBITO** (aumentan por el Debe, disminuyen por el Haber). Las clases **2 (Pasivo), 3 (Patrimonio) y 4 (Ingresos)** son de naturaleza **CRÉDITO** (aumentan por el Haber, disminuyen por el Debe).'
  },
  {
    id: 'fin_puc_codigos_clave',
    category: 'finanzas_contaduria',
    triggers: 'codigos puc mas usados 1105 caja 1110 bancos 1305 clientes 1435 2205 proveedores 2408 iva 4135 5105',
    answer: 'Códigos **PUC** esenciales en el día a día: `1105` Caja, `1110` Bancos, `1305` Clientes, `1355` Anticipo de impuestos (Retefuente a favor), `1435` Mercancías no fabricadas, `1524` Equipo de oficina, `2205` Proveedores nacionales, `2365` Retención en la fuente por pagar, `2408` IVA por pagar, `3115` Aportes sociales, `4135` Comercio al por mayor/menor, `5105` Gastos de personal y `6135` Costo de ventas.'
  },
  {
    id: 'fin_ciclo_contable',
    category: 'finanzas_contaduria',
    triggers: 'ciclo contable pasos libro diario mayorizacion balance de prueba ajustes cierre contable',
    answer: 'El **Ciclo Contable** sigue 7 pasos ordenados: 1) Recolectar **soportes** (facturas, recibos, comprobantes); 2) Registrar asientos en el **Libro Diario**; 3) **Mayorizar** en cuentas T / Libro Mayor; 4) Elaborar **Balance de Prueba**; 5) Contabilizar **ajustes** (depreciación, provisiones, diferidos, conciliación bancaria); 6) Emitir **Estados Financieros**; 7) **Cierre** de cuentas de resultado (4, 5, 6, 7) trasladando la utilidad/pérdida al Patrimonio (`3605`/`3610`).'
  },
  {
    id: 'fin_niif_ifrs',
    category: 'finanzas_contaduria',
    triggers: 'niif ifrs pymes ley 1314 devengo causacion valor razonable deterioro niif 15 niif 16',
    answer: 'Las **NIIF / IFRS** (adoptadas en Colombia por Ley 1314 de 2009: Grupo 1 Plenas, Grupo 2 PYMES, Grupo 3 Microempresas) exigen el principio de **devengo/causación** (reconocer ingresos y gastos cuando ocurren, no al cobrar/pagar), **esencia sobre forma**, medición a costo o **valor razonable**, reconocimiento de ingresos en 5 pasos (**NIIF 15**) y registro de arrendamientos como activo por derecho de uso y pasivo (**NIIF 16**).'
  },

  // ---- 2. ESTADOS FINANCIEROS Y ANÁLISIS ----
  {
    id: 'fin_estados_financieros',
    category: 'finanzas_contaduria',
    triggers: 'estados financieros balance general situacion financiera estado de resultados pyg flujo de efectivo',
    answer: 'Los **4 Estados Financieros básicos** bajo NIIF son: 1) **Estado de Situación Financiera (Balance General)**: foto de Activos, Pasivos y Patrimonio a una fecha; 2) **Estado de Resultados Integral (P&G)**: ingresos menos costos y gastos de un período; 3) **Estado de Flujos de Efectivo**: entradas y salidas reales en Operación, Inversión y Financiación; 4) **Estado de Cambios en el Patrimonio** (más las **Notas** explicativas).'
  },
  {
    id: 'fin_liquidez_capital_trabajo',
    category: 'finanzas_analisis',
    triggers: 'indicadores de liquidez razon corriente prueba acida capital de trabajo neto solvencia corto plazo',
    answer: 'Indicadores de **Liquidez** (capacidad de pago a corto plazo): **Razón Corriente** $= \\frac{\\text{Activo Corriente}}{\\text{Pasivo Corriente}}$ (saludable suele ser $1.5$ a $2.0$); **Prueba Ácida** $= \\frac{\\text{Activo Corriente} - \\text{Inventarios}}{\\text{Pasivo Corriente}}$ (mide pago inmediato sin depender de vender inventario); **Capital de Trabajo Neto** $= \\text{Activo Corriente} - \\text{Pasivo Corriente}$.'
  },
  {
    id: 'fin_rentabilidad_ebitda',
    category: 'finanzas_analisis',
    triggers: 'rentabilidad roa roe margen bruto operacional neto ebitda utilidad operativa',
    answer: 'Indicadores de **Rentabilidad**: **Margen Bruto** $= \\frac{\\text{Utilidad Bruta}}{\\text{Ventas}}$; **Margen Neto** $= \\frac{\\text{Utilidad Neta}}{\\text{Ventas}}$; **ROA** $= \\frac{\\text{Utilidad Neta}}{\\text{Activos Totales}}$; **ROE** $= \\frac{\\text{Utilidad Neta}}{\\text{Patrimonio}}$ (retorno del accionista); **EBITDA** $= \\text{Utilidad Operativa (EBIT)} + \\text{Depreciaciones} + \\text{Amortizaciones}$ (mide generación bruta de caja operativa).'
  },
  {
    id: 'fin_endeudamiento_apalancamiento',
    category: 'finanzas_analisis',
    triggers: 'indicadores de endeudamiento apalancamiento financiero cobertura intereses pasivo patrimonio',
    answer: 'Indicadores de **Endeudamiento**: **Nivel de Endeudamiento** $= \\frac{\\text{Pasivo Total}}{\\text{Activo Total}}$ (porcentaje financiado por terceros); **Apalancamiento (Leverage)** $= \\frac{\\text{Pasivo Total}}{\\text{Patrimonio}}$; **Cobertura de Intereses** $= \\frac{\\text{EBIT}}{\\text{Gastos Financieros}}$ (cuántas veces la operación cubre los intereses de deuda; ideal $> 3\\times$).'
  },
  {
    id: 'fin_rotacion_cce',
    category: 'finanzas_analisis',
    triggers: 'rotacion cartera inventarios proveedores ciclo de conversion de efectivo cce dias',
    answer: 'El **Ciclo de Conversión de Efectivo (CCE)** mide cuántos días tarda en volver el dinero invertido en operación: $\\text{CCE} = \\text{Días Inventario (DIO)} + \\text{Días Cartera (DSO)} - \\text{Días Proveedores (DPO)}$. Mientras menor (o negativo) sea el CCE, menos capital de trabajo inmovilizado necesita la empresa.'
  },
  {
    id: 'fin_analisis_vertical_horizontal',
    category: 'finanzas_analisis',
    triggers: 'analisis vertical horizontal estados financieros variaciones tendencia participacion porcentual',
    answer: 'El **Análisis Vertical** expresa cada partida como porcentaje de un total base en un mismo período (ej. cada cuenta del P&G sobre Ventas = 100%, o del Balance sobre Activo Total). El **Análisis Horizontal** compara dos o más períodos para medir variaciones absolutas ($\\Delta = t_2 - t_1$) y relativas ($\\frac{t_2 - t_1}{t_1} \\times 100\\%$) detectando tendencias de crecimiento o deterioro.'
  },

  // ---- 3. FINANZAS CORPORATIVAS Y MATEMÁTICA FINANCIERA ----
  {
    id: 'fin_vpn_tir',
    category: 'finanzas_corporativas',
    triggers: 'como se calcula el vpn van tir wacc finanzas corporativas valor presente neto tasa interna de retorno evaluar proyecto inversion tasa descuento',
    answer: 'Para evaluar proyectos de inversión: **VPN / VAN** $= -I_0 + \\sum_{t=1}^{n} \\frac{FC_t}{(1 + k)^t}$ donde $k$ es la tasa de descuento (WACC). Si $\\text{VPN} > 0$, el proyecto crea valor y se acepta. La **TIR** es la tasa que hace $\\text{VPN} = 0$; se acepta si $\\text{TIR} > \\text{WACC}$ (cuando hay conflictos entre proyectos mutuamente excluyentes, siempre manda el **VPN**).'
  },
  {
    id: 'fin_wacc',
    category: 'finanzas_corporativas',
    triggers: 'wacc costo promedio ponderado de capital capm costo deuda patrimonio escudo fiscal',
    answer: 'El **WACC** (Costo Promedio Ponderado de Capital) es la tasa mínima de retorno exigida a un proyecto: $\\text{WACC} = \\frac{E}{V} K_e + \\frac{D}{V} K_d (1 - T)$, donde $K_e$ es el costo del patrimonio (CAPM), $K_d$ el costo de la deuda y $(1 - T)$ refleja el **escudo fiscal** de los intereses deducibles de impuestos.'
  },
  {
    id: 'fin_interes_amortizacion',
    category: 'finanzas_corporativas',
    triggers: 'interes simple compuesto tasa efectiva nominal amortizacion cuota fija metodo frances credito',
    answer: 'En **Interés Compuesto**, los intereses se capitalizan: $VF = VP(1 + i)^n$. En préstamos con **cuota fija (sistema francés)**: $C = P \\cdot \\frac{i(1+i)^n}{(1+i)^n - 1}$, donde al inicio se paga más interés y menos capital, y hacia el final se abona mayor capital. Compara siempre créditos usando la **Tasa Efectiva Anual (EA)**.'
  },
  {
    id: 'fin_presupuesto_flujo_caja',
    category: 'finanzas_corporativas',
    triggers: 'presupuesto maestro flujo de caja proyectado tesoreria liquidez desviaciones control presupuestal',
    answer: 'Una empresa rentable puede quebrar por falta de liquidez. El **Flujo de Caja Proyectado** (Tesorería) planifica semana a semana los cobros reales de clientes, pagos a proveedores, nómina e impuestos para anticipar déficits o excedentes de inversión. El **Presupuesto Maestro** integra presupuesto de ventas, producción, compras, gastos operativos, caja y estados financieros proyectados.'
  },

  // ---- 4. CONTABILIDAD DE COSTOS E INVENTARIOS ----
  {
    id: 'cos_elementos_costo',
    category: 'finanzas_costos',
    triggers: 'elementos del costo materia prima directa mpd mano de obra directa mod cif costo primo conversion',
    answer: 'Los **3 Elementos del Costo de Producción** son: 1) **MPD** (Materia Prima Directa); 2) **MOD** (Mano de Obra Directa); 3) **CIF** (Costos Indirectos de Fabricación: energía de planta, arriendo fábrica, supervisión, depreciación maquinaria). Fórmulas clave: **Costo Primo** $= \\text{MPD} + \\text{MOD}$; **Costo de Conversión** $= \\text{MOD} + \\text{CIF}$; **Costo Total Producción** $= \\text{MPD} + \\text{MOD} + \\text{CIF}$.'
  },
  {
    id: 'cos_fijos_variables_pe',
    category: 'finanzas_costos',
    triggers: 'costos fijos variables punto de equilibrio margen de contribucion break even precio venta',
    answer: 'Los **Costos Fijos (CF)** no cambian con el volumen (arriendo, salarios fijos) y los **Costos Variables ($CV_u$)** escalan con cada unidad producida. El **Margen de Contribución Unitario** es $MC_u = P - CV_u$. El **Punto de Equilibrio** (utilidad = 0) es $Q_{PE} = \\frac{CF}{P - CV_u}$ unidades, y en dinero $\\text{Ventas}_{PE} = \\frac{CF}{1 - CV_u/P}$.'
  },
  {
    id: 'cos_ordenes_procesos',
    category: 'finanzas_costos',
    triggers: 'sistema costeo por ordenes de produccion costeo por procesos lotes manufactura continua',
    answer: '**Costeo por Órdenes de Producción** acumula MPD, MOD y CIF por cada pedido o lote específico (ideal para imprentas, construcción, software a medida, muebles). **Costeo por Procesos** acumula costos por departamento en producción continua y homogénea (alimentos, cemento, químicos) usando **unidades equivalentes** para productos en proceso.'
  },
  {
    id: 'cos_abc_estandar',
    category: 'finanzas_costos',
    triggers: 'costeo abc basado en actividades inductores drivers costeo estandar variaciones eficiencia precio',
    answer: 'El **Costeo ABC (Activity-Based Costing)** asigna los costos indirectos (CIF) primero a **Actividades** y luego a productos según **inductores de costo (*cost drivers*)** reales (ej. horas máquina, número de inspecciones, despachos), evitando subsidios cruzados. El **Costeo Estándar** fija metas ideales y mide **variaciones de precio y de eficiencia** para control gerencial.'
  },
  {
    id: 'cos_inventarios_kardex',
    category: 'finanzas_costos',
    triggers: 'inventarios kardex promedio ponderado peps fifo ueps lifo nic 2 sistema permanente periodico',
    answer: 'Bajo **NIC 2 (NIIF)**, los inventarios se valúan al menor entre costo y valor neto realizable usando **Promedio Ponderado** o **PEPS / FIFO** (Primeras en Entrar, Primeras en Salir); el método **UEPS / LIFO está prohibido por NIIF**. En el **Sistema Permanente** se controla cada entrada y salida en tiempo real mediante **Kardex** (`1435` vs `6135`).'
  },
  {
    id: 'cos_costo_vs_gasto',
    category: 'finanzas_costos',
    triggers: 'diferencia entre costo y gasto contabilidad inventario produccion administracion ventas',
    answer: 'Diferencia esencial: el **Costo** es el sacrificio económico directamente ligado a **producir o adquirir el bien/servicio que se vende** (se capitaliza en inventario clase `14`/`7` y pasa a `6` al venderse). El **Gasto** (clase `5`: administración, ventas, financieros) apoya la operación general y se reconoce directamente en resultados del período.'
  },

  // ---- 5. TRIBUTARIA, NÓMINA Y PROCESOS CONTABLES ----
  {
    id: 'trib_iva_colombia',
    category: 'finanzas_tributaria',
    triggers: 'iva impuesto valor agregado generado descontable tarifa 19 exento excluido declaracion dian',
    answer: 'El **IVA** (tarifa general `19%` en Colombia; reducida `5%`) es un impuesto indirecto al consumo. **IVA Generado** es el que cobras al vender (Crédito `2408`); **IVA Descontable** es el que pagas en compras gravadas (Débito `2408`). Al declarar pagas $\\text{IVA Generado} - \\text{IVA Descontable}$. Los bienes **exentos** tienen tarifa `0%` y dan derecho a devolución de IVA descontable; los **excluidos** no causan IVA ni permiten descontarlo.'
  },
  {
    id: 'trib_retefuente_ica',
    category: 'finanzas_tributaria',
    triggers: 'retencion en la fuente retefuente reteica ica autorretencion impuestos colombia compras servicios',
    answer: 'La **Retención en la Fuente (Retefuente)** NO es un impuesto nuevo, sino un **recaudo anticipado del impuesto de renta**: quien paga (agente retenedor) descuenta un porcentaje según concepto y base en UVT (ej. compras `2.5%`/`3.5%`, servicios `4%`/`6%`, honorarios `10%`/`11%`) y lo consigna a la DIAN (`2365`). **ReteICA** opera igual a nivel municipal para el impuesto de Industria y Comercio.'
  },
  {
    id: 'trib_nomina_prestaciones',
    category: 'finanzas_tributaria',
    triggers: 'nomina colombia prestaciones sociales prima cesantias intereses vacaciones seguridad social salud pension arl',
    answer: 'En la **Nómina en Colombia**: al trabajador se le descuenta **Salud `4%`** y **Pensión `4%`**. El empleador asume **Pensión `12%`**, **ARL** (`0.522%` a `6.96%` según clase de riesgo I–V), **Caja de Compensación `4%`** (y Salud `8.5%` / SENA / ICBF si no aplica exoneración Art. 114-1 ET), más provisiones mensuales de **Prestaciones Sociales**: **Prima `8.33%`**, **Cesantías `8.33%`**, **Intereses sobre cesantías `1%` mensual (`12%` anual)** y **Vacaciones `4.17%`**.'
  },
  {
    id: 'proc_conciliacion_bancaria',
    category: 'finanzas_procesos',
    triggers: 'como funciona la conciliacion bancaria paso a paso extracto banco libros cheques en transito notas debito credito diferencia',
    answer: 'La **Conciliación Bancaria** compara el saldo contable en libros (`1110 Bancos`) contra el **extracto bancario** al cierre de mes, identificando partidas conciliatorias: **cheques girados no cobrados**, **consignaciones en tránsito**, **notas débito** (comisiones, GMF 4×1000) y **notas crédito** (rendimientos, transferencias no registradas), ajustando en contabilidad las partidas bancarias reales.'
  },
  {
    id: 'proc_depreciacion_activos',
    category: 'finanzas_procesos',
    triggers: 'depreciacion linea recta propiedad planta equipo vida util valor residual activo fijo deterioro',
    answer: 'La **Depreciación** distribuye el costo de un activo fijo (Propiedad, Planta y Equipo) durante su vida útil. En **Línea Recta**: $\\text{Depreciación anual} = \\frac{\\text{Costo} - \\text{Valor Residual}}{\\text{Vida Útil}}$. Se contabiliza Débito a Gasto Depreciación (`5160`/`5260` o CIF `73`) y Crédito a Depreciación Acumulada (`1592`, cuenta de naturaleza crédito que resta al activo).'
  },
  {
    id: 'proc_facturacion_electronica',
    category: 'finanzas_procesos',
    triggers: 'facturacion electronica dian cufe nota credito nota debito documento soporte nomina electronica',
    answer: 'El ecosistema electrónico **DIAN (Colombia)** exige: **Factura Electrónica de Venta** con validación previa y código **CUFE**; **Nota Crédito** (anular o hacer descuentos/devoluciones) y **Nota Débito** (aumentar valor); **Documento Soporte** (cuando compras a sujetos no obligados a facturar para poder deducir el costo/gasto); y **Nómina Electrónica** mensual para deducibilidad de salarios.'
  },
  {
    id: 'proc_cartera_provision',
    category: 'finanzas_procesos',
    triggers: 'gestion de cartera cuentas por cobrar deterioro cartera morosa edades cartera recaudo',
    answer: 'El proceso de **Gestión de Cartera** clasifica las cuentas por cobrar (`1305`) por **edades de vencimiento** (`0–30`, `31–60`, `61–90`, `>90 días`), aplica políticas de cupo de crédito y cobro preventivo, y reconoce **deterioro de cartera** (provisión de cuentas incobrables) para reflejar el valor recuperable real de los activos.'
  },
  {
    id: 'proc_cuentas_por_pagar',
    category: 'finanzas_procesos',
    triggers: 'cuentas por pagar proveedores orden de compra recepcion factura tres vias three way match tesoreria',
    answer: 'Mejor práctica en **Cuentas por Pagar (P2P)**: aplica el control **Three-Way Match (Cruce de 3 vías)** verificando que coincidan 1) **Orden de Compra aprobada**, 2) **Remisión / Acta de recibido a satisfacción** y 3) **Factura electrónica**, antes de causar impuestos/retenciones y programar el pago en tesorería.'
  },
  {
    id: 'proc_control_interno_coso',
    category: 'finanzas_procesos',
    triggers: 'control interno coso segregacion de funciones auditoria financiera fraude riesgos contables',
    answer: 'El marco **COSO de Control Interno** protege los activos y la confiabilidad financiera mediante 5 componentes (*Ambiente de control, Evaluación de riesgos, Actividades de control, Información/Comunicación y Monitoreo*). Regla crítica: **Segregación de Funciones** (quien autoriza un pago no debe ser quien lo registra ni quien custodia el dinero o concilia el banco).'
  },
  {
    id: 'proc_asiento_venta_ejemplo',
    category: 'finanzas_contaduria',
    triggers: 'ejemplo asiento contable venta mercancia con iva y retefuente costo de ventas puc',
    answer: 'Ejemplo clásico de **asiento de venta de mercancía a crédito** por `$1,000,000` + IVA `19%` (`$190,000`), Retefuente `2.5%` (`$25,000`), costo `$600,000`: **Débito** `1305 Clientes` `$1,165,000` + `135515 Retefuente a favor` `$25,000`; **Crédito** `4135 Ingresos Comercio` `$1,000,000` + `2408 IVA Generado` `$190,000`. Y por el costo: **Débito** `6135 Costo de Ventas` `$600,000` vs **Crédito** `1435 Inventarios` `$600,000`.'
  },
  {
    id: 'proc_asiento_compra_ejemplo',
    category: 'finanzas_contaduria',
    triggers: 'ejemplo asiento contable compra mercancia proveedores iva descontable retefuente puc',
    answer: 'Ejemplo clásico de **asiento de compra de mercancía a crédito** por `$1,000,000` + IVA `19%` (`$190,000`), Retefuente `2.5%` (`$25,000`): **Débito** `1435 Mercancías` `$1,000,000` + `2408 IVA Descontable` `$190,000`; **Crédito** `236540 Retefuente por pagar` `$25,000` + `2205 Proveedores` `$1,165,000`. Suma igual: `$1,190,000 = $1,190,000`.'
  },
  {
    id: 'fin_etica_contador',
    category: 'finanzas_contaduria',
    triggers: 'fe publica contador publico etica revisor fiscal ley 43 dictamen estados financieros',
    answer: 'El **Contador Público** (Ley 43 de 1990 en Colombia) otorga **Fe Pública** sobre los hechos económicos y debe regirse por integridad, objetividad, independencia, confidencialidad y competencia profesional. El **Revisor Fiscal** ejerce control permanente e independiente dictaminando si los estados financieros reflejan razonablemente la situación financiera y el cumplimiento legal.'
  }
];

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { FINANCE_ACCOUNTING_META, FINANCE_ACCOUNTING_CURRICULUM };
}
