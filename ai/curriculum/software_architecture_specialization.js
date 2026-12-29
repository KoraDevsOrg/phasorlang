'use strict';

// ============================================================================
// ESPECIALIZACIÓN EN ARQUITECTURA DE SOFTWARE (NIVEL STAFF / PRINCIPAL)
// C4, ADRs, Ley de Conway, Monolito Modular vs Microservicios, DDD Estratégico
// y Táctico, EDA/CQRS/Event Sourcing, CAP/PACELC, Saga/Outbox, Resiliencia
// (Circuit Breaker/Bulkhead), Observabilidad, Strangler Fig y Fitness Functions.
// Respuesta experta instantánea (<15 ms) en .PHB Int8 Q8 SIN requerir .PHM.
// ============================================================================

const SOFTWARE_ARCH_SPEC_META = {
  id: 'software_architecture_specialization',
  title: 'Especialización en Arquitectura de Software (Staff / Principal)',
  count: 32
};

const SOFTWARE_ARCH_SPEC_CURRICULUM = [
  // ---- 1. FUNDAMENTOS, DOCUMENTACIÓN Y DECISIONES ----
  {
    id: 'arch_atributos_calidad',
    category: 'arquitectura_software',
    triggers: 'atributos de calidad requisitos no funcionales disponibilidad nueves latencia p99 throughput trade offs',
    answer: 'La arquitectura define las decisiones difíciles de cambiar que garantizan los **Atributos de Calidad (RNF)**: **Disponibilidad** (`99.9%` = 8.7 h caída/año; `99.99%` = 52 min/año), **Latencia** (mide siempre **p95 y p99**, no solo el promedio), **Throughput** (req/s), **Escalabilidad**, **Seguridad** y **Mantenibilidad**. Regla de oro: *no existe arquitectura perfecta, solo **trade-offs** conscientes*.'
  },
  {
    id: 'arch_c4_model',
    category: 'arquitectura_software',
    triggers: 'modelo c4 diagramas arquitectura contexto contenedores componentes codigo simon brown 4+1 arc42',
    answer: 'El **Modelo C4 (Simon Brown)** documenta la arquitectura con 4 niveles de zoom: **1. Context** (el sistema y sus usuarios/sistemas externos), **2. Containers** (apps desplegables: web, API, BD, colas), **3. Components** (módulos internos de cada contenedor) y **4. Code** (clases/UML solo si hace falta). Se complementa con la plantilla **Arc42** y las vistas **4+1 de Kruchten**.'
  },
  {
    id: 'arch_adr',
    category: 'arquitectura_software',
    triggers: 'adr architecture decision record registro decisiones arquitectonicas contexto consecuencias',
    answer: 'Un **ADR (Architecture Decision Record)** es un documento corto versionado en Git (`docs/adr/0001-....md`) que registra **por qué** se tomó una decisión técnica relevante: **Título**, **Estado** (*Propuesto / Aceptado / Obsoleto*), **Contexto**, **Decisión**, **Alternativas descartadas** y **Consecuencias (pros/contras)**. Evita repetir debates y explica el pasado a futuros equipos.'
  },
  {
    id: 'arch_conway_law',
    category: 'arquitectura_software',
    triggers: 'ley de conway maniobra inversa team topologies organizacion equipos comunicacion arquitectura',
    answer: 'La **Ley de Conway** establece que las organizaciones diseñan sistemas que reflejan sus propias estructuras de comunicación. La **Maniobra Inversa de Conway** (*Team Topologies*) diseña primero equipos autónomos multifuncionales (*Stream-aligned*) alineados con los dominios de negocio para que emerja naturalmente una arquitectura desacoplada.'
  },

  // ---- 2. ESTILOS ARQUITECTÓNICOS ----
  {
    id: 'arch_monolito_vs_micro',
    category: 'arquitectura_software',
    triggers: 'monolito modular vs microservicios cuando usar microservicios pros contras acoplamiento distribuido',
    answer: 'Regla experta (*Monolith First*): empieza con un **Monolito Modular** (un solo despliegue pero módulos con fronteras estrictas y sin compartir tablas internas) para velocidad, simplicidad operacional y transacciones ACID. Pasa a **Microservicios** solo cuando necesites **escalado independiente por dominio**, **despliegues autónomos de múltiples equipos grandes** o aislamiento estricto de fallos; de lo contrario crearás un *"monolito distribuido"*.'
  },
  {
    id: 'arch_hexagonal_clean_onion',
    category: 'arquitectura_software',
    triggers: 'arquitectura hexagonal puertos y adaptadores onion cebolla clean architecture inversor dependencias',
    answer: '**Hexagonal (Ports & Adapters)**, **Onion** y **Clean Architecture** comparten el mismo núcleo: el **Dominio** no importa frameworks, ORMs ni HTTP. Define **Puertos Primarios (entrada: casos de uso)** y **Puertos Secundarios (salida: interfaces de repositorios/notificaciones)**, conectados al exterior mediante **Adaptadores** intercambiables (REST, CLI, Postgres, Mock en tests).'
  },
  {
    id: 'arch_eda_pubsub',
    category: 'arquitectura_software',
    triggers: 'arquitectura orientada a eventos eda pub sub kafka rabbitmq desacoplamiento asincrono broker',
    answer: 'En la **Arquitectura Orientada a Eventos (EDA)**, los servicios publican **hechos inmutables ocurridos** (`PedidoCreado`, `PagoAprobado`) en un broker (Kafka/RabbitMQ) sin conocer quién los consume. Desacopla productores y consumidores, absorbe picos de tráfico (*buffering*) y habilita extensibilidad; su trade-off es mayor complejidad en trazabilidad, ordenamiento y consistencia eventual.'
  },
  {
    id: 'arch_cqrs_event_sourcing',
    category: 'arquitectura_software',
    triggers: 'cqrs event sourcing segregacion comandos consultas proyecciones auditoria inmutable',
    answer: '**CQRS** separa el modelo de **Escritura (Commands)** optimizado para reglas de negocio del modelo de **Lectura (Queries)** optimizado para consultas rápidas/desnormalizadas. **Event Sourcing** guarda la secuencia inmutable de eventos en vez de sobrescribir el estado actual, permitiendo **auditoría completa y viajar en el tiempo** (reconstruir cualquier estado pasado).'
  },
  {
    id: 'arch_bff_microfrontends',
    category: 'arquitectura_software',
    triggers: 'bff backend for frontend api gateway micro frontends experiencia movil web',
    answer: 'Un **BFF (Backend for Frontend)** crea una capa intermedia dedicada para cada tipo de cliente (uno para Mobile, otro para Web, otro para IoT) agregando llamadas y adaptando payloads sin sobrecargar a los servicios core. Los **Micro-Frontends** extienden la autonomía de equipos al frontend cuando múltiples escuadras despliegan partes independientes de una misma aplicación.'
  },
  {
    id: 'arch_serverless_pipes',
    category: 'arquitectura_software',
    triggers: 'serverless faas lambda cold start pipes and filters tuberias filtros procesamiento flujos',
    answer: '**Serverless (FaaS)** escala automáticamente de 0 a miles de instancias cobrando solo por ejecución (ideal para cargas esporádicas o dirigidas por eventos; su trade-off es el *cold start* y límites de tiempo). **Pipes & Filters** encadena transformadores independientes y reutilizables (como ETL, compiladores o pipelines de audio/video).'
  },

  // ---- 3. DOMAIN-DRIVEN DESIGN (DDD) ----
  {
    id: 'arch_ddd_estrategico',
    category: 'arquitectura_software',
    triggers: 'ddd estrategico domain driven design bounded context lenguaje ubicuo acl anti corruption layer',
    answer: '**DDD Estratégico** alinea software y negocio mediante: 1) **Lenguaje Ubicuo** compartido entre expertos de dominio y devs; 2) **Bounded Contexts** (límites donde un término como "Cliente" o "Producto" tiene un significado único y coherente); 3) **Anti-Corruption Layer (ACL)**: capa traductora que protege tu dominio limpio al integrarse con sistemas legados o externos.'
  },
  {
    id: 'arch_ddd_tactico',
    category: 'arquitectura_software',
    triggers: 'ddd tactico entidad value object aggregate raiz agregado invariantes dominio repositorio',
    answer: '**DDD Táctico**: una **Entidad** tiene identidad persistente (`id`); un **Value Object** es inmutable y se define solo por sus atributos (ej. `Dinero(monto, moneda)`, `Email`); un **Aggregate** agrupa entidades/VOs con una única **Raíz de Agregado** que protege invariantes de negocio y define la frontera exacta de transacción.'
  },

  // ---- 4. SISTEMAS DISTRIBUIDOS, CONSISTENCIA Y DATOS ----
  {
    id: 'arch_cap_pacelc',
    category: 'arquitectura_software',
    triggers: 'teorema cap pacelc consistencia disponibilidad particion red consistencia eventual sistemas distribuidos',
    answer: 'El **Teorema CAP** demuestra que ante una **Partición de Red (P)** (inevitable en sistemas distribuidos), debes elegir entre **Consistencia fuerte (CP)** (rechazar peticiones antes que servir datos desactualizados, ej. saldos bancarios) o **Disponibilidad (AP)** (responder siempre aceptando **consistencia eventual**). **PACELC** añade que incluso sin particiones (E), hay un trade-off entre **Latencia (L)** y **Consistencia (C)**.'
  },
  {
    id: 'arch_saga_pattern',
    category: 'arquitectura_software',
    triggers: 'saga pattern transacciones distribuidas coreografia orquestacion compensacion microservicios',
    answer: 'En microservicios no uses bloqueos distribuidos 2PC (lentos y frágiles). Usa el **Patrón Saga**: una secuencia de transacciones locales donde cada paso fallido dispara **acciones compensatorias** (ej. `ReservarStock → CobrarPago (falla) → LiberarStock`). Puede ser por **Coreografía** (eventos descentralizados, ideal para 2–3 pasos) u **Orquestación** (un coordinador central explícito, ideal para flujos complejos).'
  },
  {
    id: 'arch_outbox_idempotencia',
    category: 'arquitectura_software',
    triggers: 'transactional outbox cdc debezium idempotencia idempotency key entrega al menos una vez',
    answer: 'Para evitar inconsistencias al guardar en BD y publicar un evento en Kafka (*dual-write problem*), usa **Transactional Outbox**: guarda el estado y el evento en la **misma transacción local** en una tabla `outbox`, y un *relay*/CDC (Debezium) lo publica garantizando *at-least-once delivery*. En el consumidor, garantiza **Idempotencia** (`Idempotency-Key`) para que procesar un mensaje duplicado no cobre dos veces.'
  },
  {
    id: 'arch_caching_strategies',
    category: 'arquitectura_software',
    triggers: 'estrategias de cache redis cache aside write through write behind invalidacion ttl cache stampede',
    answer: 'Patrones de **Caché**: **Cache-Aside (Lazy Loading)** (la app busca en caché; si falla lee BD y guarda con TTL — el más usado), **Write-Through** (escribe caché y BD síncronamente), **Write-Behind** (escribe caché y persiste en BD asíncrono). Protege la BD contra **Cache Stampede** (avalancha al expirar una clave caliente) usando *locks*, jitter en TTL o refresco anticipado.'
  },
  {
    id: 'arch_sharding_replication',
    category: 'arquitectura_software',
    triggers: 'sharding particionamiento base de datos replicacion lider seguidor read replicas consistent hashing',
    answer: 'Para escalar bases de datos: 1) **Replicación Líder-Seguidor** escala lecturas con *Read Replicas* (cuidado con el *replication lag*); 2) **Particionamiento / Sharding Horizontal** divide filas entre múltiples nodos según una *Shard Key* bien elegida (evitando *hotspots*) y **Consistent Hashing** para minimizar re-balanceo al agregar servidores.'
  },
  {
    id: 'arch_polyglot_persistence',
    category: 'arquitectura_software',
    triggers: 'polyglot persistence elegir base de datos sql nosql documental grafos series temporales columnar',
    answer: '**Polyglot Persistence** elige el motor según el patrón de acceso: **Relacional (PostgreSQL)** para integridad ACID y relaciones complejas; **Key-Value (Redis)** para caché/sesiones en `<1 ms`; **Documental (MongoDB)** para esquemas flexibles; **Grafos (Neo4j)** para redes sociales/fraude; **Series Temporales (Timescale/Influx)** para IoT/métricas; **Columnar (BigQuery/ClickHouse)** para analítica OLAP masiva.'
  },

  // ---- 5. RESILIENCIA, COMUNICACIÓN Y OBSERVABILIDAD ----
  {
    id: 'arch_resilience_patterns',
    category: 'arquitectura_software',
    triggers: 'resiliencia circuit breaker bulkhead mamparo retry exponential backoff jitter timeout fallback',
    answer: 'Patrones esenciales de **Resiliencia**: **Timeout** (nunca esperes indefinidamente), **Retry con Exponential Backoff + Jitter** (evita tormentas de reintentos sincronizados), **Circuit Breaker** (abre el circuito tras N fallos para no saturar un servicio caído y falla rápido con *Fallback*), y **Bulkhead (Mamparo)** (aislar pools de hilos/conexiones para que un módulo lento no hunda todo el sistema).'
  },
  {
    id: 'arch_rate_limiting',
    category: 'arquitectura_software',
    triggers: 'rate limiting throttling token bucket leaky bucket sliding window api gateway ddos proteccion',
    answer: '**Rate Limiting** protege tus APIs contra abuso y sobrecarga (devolviendo `429 Too Many Requests` + `Retry-After`). Algoritmos clave: **Token Bucket** (permite ráfagas controladas), **Leaky Bucket** (salida a tasa constante) y **Sliding Window Log/Counter** (preciso sin picos en los bordes de ventana), usualmente implementado en Redis o en el **API Gateway**.'
  },
  {
    id: 'arch_grpc_rest_graphql',
    category: 'arquitectura_software',
    triggers: 'grpc vs rest vs graphql protobuf http2 comunicacion entre microservicios overfetching',
    answer: 'Elección de protocolo de API: **REST/JSON** es universal y cacheable para APIs públicas; **gRPC (HTTP/2 + Protobuf binario)** es 5–10× más rápido y fuertemente tipado, ideal para comunicación interna entre microservicios y streaming; **GraphQL** permite al cliente pedir exactamente los campos que necesita evitando *overfetching* y *underfetching* en frontends complejos.'
  },
  {
    id: 'arch_load_balancing_mesh',
    category: 'arquitectura_software',
    triggers: 'load balancer balanceador de carga l4 l7 round robin service mesh istio envoy sidecar mtls',
    answer: 'Un **Load Balancer L4 (TCP)** enruta paquetes ultra-rápido por IP/puerto; uno **L7 (HTTP/gRPC)** inspecciona rutas, headers y cookies para enrutamiento inteligente. Un **Service Mesh (Istio/Envoy)** inyecta un proxy *sidecar* junto a cada servicio ofreciendo **mTLS automático**, observabilidad, reintentos y *canary routing* sin tocar el código de negocio.'
  },
  {
    id: 'arch_observability',
    category: 'arquitectura_software',
    triggers: 'observabilidad tres pilares logs estructurados metricas red use trazas distribuidas opentelemetry',
    answer: 'Los **3 Pilares de la Observabilidad**: 1) **Logs estructurados (JSON)** con `correlation_id` para diagnosticar eventos; 2) **Métricas** en tiempo real (método **RED**: *Rate, Errors, Duration* para servicios; **USE**: *Utilization, Saturation, Errors* para hardware); 3) **Trazas Distribuidas (OpenTelemetry)** para seguir una petición de extremo a extremo a través de todos los microservicios.'
  },

  // ---- 6. MIGRACIÓN, SEGURIDAD, DESPLIEGUE Y ARQUITECTURA EVOLUTIVA ----
  {
    id: 'arch_strangler_fig',
    category: 'arquitectura_software',
    triggers: 'strangler fig pattern migrar sistema legado legacy modernizacion incremental sin big bang',
    answer: 'El **Patrón Strangler Fig** moderniza sistemas legados sin el alto riesgo de una reescritura *Big Bang*: colocas un proxy/API Gateway al frente y migras **funcionalidad por funcionalidad** hacia nuevos módulos, redirigiendo el tráfico gradualmente hasta que el sistema antiguo queda vacío y se apaga de forma segura.'
  },
  {
    id: 'arch_deploy_strategies',
    category: 'arquitectura_software',
    triggers: 'blue green canary release rolling update feature flags despliegue sin tiempo inactividad zero downtime',
    answer: 'Despliegues **Zero-Downtime**: **Blue-Green** mantiene dos entornos idénticos y conmuta el tráfico al instante con rollback inmediato; **Canary Release** expone la nueva versión primero al `1% → 10% → 50% → 100%` de usuarios monitoreando errores; **Feature Flags** desacoplan el despliegue de código del lanzamiento comercial de una funcionalidad.'
  },
  {
    id: 'arch_zero_trust',
    category: 'arquitectura_software',
    triggers: 'zero trust arquitectura seguridad confianza cero mtls minimo privilegio defensa en profundidad',
    answer: 'La arquitectura **Zero-Trust ("Nunca confíes, verifica siempre")** asume que la red interna también puede estar comprometida: exige autenticación y autorización en **cada petición** (identidad fuerte, **mTLS** entre servicios, **mínimo privilegio** y **Defensa en Profundidad** por capas), exactamente como el modelo *Default-Deny* de Kora-Omnia.'
  },
  {
    id: 'arch_fitness_functions',
    category: 'arquitectura_software',
    triggers: 'fitness functions arquitectura evolutiva pruebas arquitectura acoplamiento dependencias ci cd',
    answer: 'Las **Fitness Functions** (Neal Ford — *Building Evolutionary Architectures*) son **pruebas automatizadas en CI/CD** que verifican objetivamente que la arquitectura no se degrade con el tiempo: ej. verificar latencia `< 50 ms`, `0.0 B` Heap Zero-GC, ausencia de ciclos entre módulos, presupuesto de líneas de shader o cobertura de seguridad.'
  },
  {
    id: 'arch_high_availability_dr',
    category: 'arquitectura_software',
    triggers: 'alta disponibilidad recuperacion desastres rto rpo multi region activo activo backup failover',
    answer: 'En **Continuidad del Negocio y DR**: **RPO (Recovery Point Objective)** es la pérdida máxima aceptable de datos (ej. 5 minutos de transacciones); **RTO (Recovery Time Objective)** es el tiempo máximo aceptable para restaurar el servicio. Se alcanzan con backups automatizados probados, despliegue **Multi-AZ** y arquitecturas **Activo-Pasivo** o **Activo-Activo**.'
  },
  {
    id: 'arch_twelve_factor',
    category: 'arquitectura_software',
    triggers: 'twelve factor app 12 factores cloud native configuracion variables entorno stateless logs',
    answer: 'La metodología **12-Factor App** define mejores prácticas para apps *Cloud-Native*: un solo repositorio por app, dependencias explícitas, **configuración en variables de entorno** (nunca quemada en código), procesos **stateless** (sin estado en memoria local), logs como flujos a `stdout`, paridad dev/prod y apagado elegante (*graceful shutdown*).'
  },
  {
    id: 'arch_anti_patterns',
    category: 'arquitectura_software',
    triggers: 'antipatrones arquitectura bola de lodo big ball of mud monolito distribuido base de datos compartida',
    answer: 'Antipatrones arquitectónicos a evitar siempre: **Big Ball of Mud** (sin estructura ni límites), **Monolito Distribuido** (microservicios acoplados que deben desplegarse juntos), **Base de Datos Compartida** entre microservicios (rompe encapsulamiento), **Golden Hammer** (usar la misma herramienta para todo) y **Sobre-ingeniería prematura**.'
  },
  {
    id: 'arch_coupling_cohesion',
    category: 'arquitectura_software',
    triggers: 'bajo acoplamiento alta cohesion modularidad connascence ley de demeter diseno modular',
    answer: 'Principio supremo de modularidad: **Alta Cohesión** (lo que cambia junto por la misma razón vive junto) y **Bajo Acoplamiento** (cambiar un módulo exige cambios mínimos en los demás). Aplica la **Ley de Demeter** (*habla solo con tus amigos directos*, evita cadenas `a.getB().getC().doX()`).'
  },
  {
    id: 'arch_interview_case',
    category: 'arquitectura_software',
    triggers: 'como disenar una arquitectura desde cero pasos entrevista system design requerimientos estimacion',
    answer: 'Método estructurado para **diseñar cualquier arquitectura desde cero**: 1) Clarifica **requisitos funcionales y RNF** (usuarios, QPS, latencia, disponibilidad); 2) Haz **estimaciones rápidas** (*back-of-the-envelope*: tráfico, almacenamiento, ancho de banda); 3) Traza el **diseño de alto nivel** (C4: Clientes → LB/Gateway → Servicios → Caché/BD/Colas); 4) Profundiza en **cuellos de botella, datos y resiliencia**; 5) Documenta los **trade-offs (ADRs)**.'
  }
];

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { SOFTWARE_ARCH_SPEC_META, SOFTWARE_ARCH_SPEC_CURRICULUM };
}
