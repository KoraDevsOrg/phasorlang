'use strict';

// ============================================================================
// AI/CURRICULUM/TERMINAL_GIT_OPS_UNIV.JS — Academia Kora-Ingeniería
// Mini-Curso 5: Consola, Terminal, Git/GitHub y Auto-Edición Segura (6 U., 12 L.)
//   U1: Fundamentos de Terminal (PowerShell 5.1 y Bash)
//   U2: Comandos Clave de Kora-Omnia y PhasorLang v2
//   U3: Flujo Git Local Seguro (status, diff, branch, commit, restore)
//   U4: GitHub Remoto con Permiso (clone, fork, pull, push)
//   U5: Seguridad en Terminal y Bloqueo de Comandos Destructivos
//   U6: Protocolo Default-Deny, Token de Un Solo Uso y Auto-Relock
// ============================================================================

const TERMINAL_GIT_META = {
  courseId: 'terminal_git_ops_univ',
  title: 'Consola, Terminal y Git/GitHub — Curso Práctico',
  units: [
    'CLI-U1: Fundamentos de Terminal (PowerShell y Bash)',
    'CLI-U2: Comandos Clave de PhasorLang y Kora-Omnia',
    'CLI-U3: Flujo Git Local (status, diff, branch, commit)',
    'CLI-U4: GitHub Remoto (clone, fork, pull, push)',
    'CLI-U5: Seguridad en Consola y Prevención de Daños',
    'CLI-U6: Permisos Default-Deny, Token Único y Rollback'
  ]
};

const TERMINAL_GIT_LESSONS = [
  // ---- UNIDAD 1: FUNDAMENTOS DE TERMINAL ----
  {
    id: 'cli_u1_powershell_bash',
    category: 'cli_u1',
    triggers: 'comandos de consola terminal powershell 5.1 bash listar archivos buscar texto rutas relativas lastexitcode',
    answer: 'La terminal permite automatizar tareas con precisión. En Windows PowerShell 5.1 se usan cmdlets como `Get-ChildItem` (listar), `Get-Content` (leer), `Select-String` (buscar texto) y `;` comprobando `$LASTEXITCODE` (en lugar de `&&` de Bash/Linux, donde se usan `ls`, `cat`, `grep`). Siempre verifica el directorio de trabajo actual antes de ejecutar comandos.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'cli_u1_salida_exitcode',
    category: 'cli_u1',
    triggers: 'stdout stderr exit code codigo de salida 0 error redireccion diagnostico terminal logs',
    answer: 'Todo comando de consola devuelve un código de salida (`exit code`): `0` indica éxito y cualquier valor distinto de `0` indica error. `stdout` lleva la salida normal y `stderr` los diagnósticos de error. Nunca ignores un código de salida distinto de cero en scripts de compilación o pruebas.',
    confidenceTag: 'VERIFICADO'
  },

  // ---- UNIDAD 2: COMANDOS CLAVE DE PHASORLANG Y KORA ----
  {
    id: 'cli_u2_comandos_phasor',
    category: 'cli_u2',
    triggers: 'comandos phasorlab lab runner expose gc build_kora_omnia_app distill_phasor_lora unify_sovereign_model',
    answer: 'Los comandos principales del ecosistema PhasorLang son: `node --expose-gc lab/runner.js` (certifica todos los experimentos y Zero-GC), `node tools/build_kora_omnia_app.js` (compila `dist/kora_omnia_agent.html`), `node tools/distill_phasor_lora.js` (destila `.PHL`), `node tools/unify_sovereign_model.js` (empaqueta el `.PHM` único) e `INICIAR_KORA_OMNIA.bat` (abre el servidor local COOP/COEP en `localhost:8768`).',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'cli_u2_pruebas_aisladas',
    category: 'cli_u2',
    triggers: 'ejecutar prueba aislada experimento individual depurar consola rapido iteracion cientifica',
    answer: 'Al desarrollar una mejora, ejecuta primero el experimento individual (ej. `node --expose-gc lab/experiments/exp31_self_dev_terminal_git_bridge.js`) para recibir retroalimentación en segundos; una vez que pase, corre la batería completa `node --expose-gc lab/runner.js` para certificar cero regresiones.',
    confidenceTag: 'VERIFICADO'
  },

  // ---- UNIDAD 3: FLUJO GIT LOCAL SEGURO ----
  {
    id: 'cli_u3_git_local_basico',
    category: 'cli_u3',
    triggers: 'git status git diff git add git commit git log historial cambios repositorio local control de versiones',
    answer: 'El flujo seguro diario en Git local es: 1) `git status` para ver qué archivos cambiaron; 2) `git diff` para revisar línea por línea antes de guardar; 3) `git add <archivo>` para preparar solo los cambios intencionados; 4) `git commit -m "mensaje claro"` para crear un punto de control reversible; y `git log --oneline` para auditar el historial.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'cli_u3_git_ramas_rollback',
    category: 'cli_u3',
    triggers: 'git branch git checkout git switch crear rama experimentar git restore deshacer rollback seguro',
    answer: 'Antes de probar cambios grandes o auto-ediciones experimentales, crea una rama nueva (`git checkout -b mejora-x`) para mantener intacta la rama principal (`main`). Si un experimento falla, `git restore <archivo>` o el rollback automático del puente devuelven el archivo a su estado exacto anterior sin perder trabajo.',
    confidenceTag: 'VERIFICADO'
  },

  // ---- UNIDAD 4: GITHUB REMOTO CON PERMISO ----
  {
    id: 'cli_u4_github_clone_pull',
    category: 'cli_u4',
    triggers: 'git clone clonar repositorio github git pull actualizar copia remota fetch sincronizar',
    answer: '`git clone <url>` descarga una copia completa de un repositorio GitHub a una carpeta local segura. Para actualizar tu copia existente con mejoras nuevas usa `git fetch` (descarga sin modificar tus archivos) o `git pull` (descarga e integra). Como accede a la red externa, Kora siempre solicita tu permiso explícito antes de clonar o sincronizar.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'cli_u4_github_fork_push',
    category: 'cli_u4',
    triggers: 'github fork gh repo fork git push subir cambios pull request rama remota nunca force push main',
    answer: 'Un `fork` (`gh repo fork <repo> --clone`) crea tu propia copia independiente en GitHub para evolucionar el proyecto libremente. `git push -u origin <rama>` sube tus commits verificados a tu repositorio remoto. Nunca se debe ejecutar `git push --force` sobre `main` porque reescribe historia compartida y puede destruir trabajo.',
    confidenceTag: 'VERIFICADO'
  },

  // ---- UNIDAD 5: SEGURIDAD EN CONSOLA ----
  {
    id: 'cli_u5_comandos_destructivos_bloqueados',
    category: 'cli_u5',
    triggers: 'seguridad consola comandos destructivos bloqueados rm rf del format reset hard prevencion perdida de datos',
    answer: 'El puente de terminal de Kora mantiene una lista negra infranqueable contra comandos destructivos o irreversibles (`rm -rf`, `del /s /q`, `format`, `shutdown`, `reg delete`, `git push --force`, `git reset --hard`, `DROP TABLE`). Incluso si se solicita ejecución, el motor rechaza patrones peligrosos y restringe la ejecución al directorio del proyecto.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'cli_u5_sandbox_rutas',
    category: 'cli_u5',
    triggers: 'sandbox rutas path traversal bloquear directorios externos archivos secretos env llaves privadas',
    answer: 'Toda lectura o edición de archivos propios pasa por `resolveSafeWorkspacePath()`, que normaliza la ruta y verifica que permanezca estrictamente dentro del repositorio del proyecto, bloqueando ataques de path traversal (`../../`) y protegiendo archivos sensibles (`.env`, `.pem`, `.key`, credenciales).',
    confidenceTag: 'VERIFICADO'
  },

  // ---- UNIDAD 6: PERMISOS DEFAULT-DENY Y AUTO-RELOCK ----
  {
    id: 'cli_u6_token_permiso_auto_relock',
    category: 'cli_u6',
    triggers: 'permiso explicito default deny token de un solo uso auto relock autorizar consola git edicion archivos',
    answer: 'Por principio de seguridad Default-Deny, Kora no puede editar archivos, ejecutar comandos de consola ni conectarse a GitHub sin tu autorización explícita. Cada acción sensible muestra primero el comando exacto o el diff, genera un token criptográfico de un solo uso ligado a esa acción específica y vuelve a bloquearse automáticamente (Auto-Relock) al terminar.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'cli_u6_ciclo_auto_evolucion',
    category: 'cli_u6',
    triggers: 'ciclo auto evolucion leer editar probar diff rollback git commit kora mejora su propio codigo',
    answer: 'El ciclo responsable de auto-evolución de Kora-Omnia sigue 5 pasos: 1) Leer y analizar los archivos objetivo dentro del sandbox; 2) Proponer un cambio mínimo mostrando el diff completo; 3) Solicitar tu aprobación explícita (token único); 4) Aplicar con respaldo automático y ejecutar `lab/runner.js` para verificar 0 regresiones y 0.0 B Heap; 5) Si apruebas, hacer `git commit` / `push` a tu copia.',
    confidenceTag: 'VERIFICADO'
  }
];

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    TERMINAL_GIT_META,
    TERMINAL_GIT_LESSONS
  };
}
