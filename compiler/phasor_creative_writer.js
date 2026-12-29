'use strict';

// ============================================================================
// PHASOR CREATIVE WRITER (EXP 80):
// Generador Creativo 100% Local SIN .PHM (< 2 ms):
//   1. Chistes y todas sus variantes (blancos, programadores, animales,
//      ciencia, cocina/repostería, contadores, cortos, largos) sin repetir.
//   2. Cuentos 100% inventados adaptados al tema/personaje del usuario.
//   3. Control Matemático Estandarizado de Longitud:
//      - "corto" -> 2 a 3 párrafos exactos
//      - "largo" -> 5 a 6 párrafos largos (> 4 párrafos!)
//      - "X párrafos" / "X renglones (líneas)" / "X letras (caracteres)" / "X palabras"
// ============================================================================

const JOKES_CATALOG = {
  programadores: [
    '¿Por qué los programadores confunden Halloween con Navidad? Porque OCT 31 es igual a DEC 25.',
    'Un programador va al supermercado y su esposa le dice: "Trae un litro de leche, y si hay huevos, trae seis". Regresa con seis litros de leche y dice: "Sí había huevos".',
    '¿Cuántos programadores se necesitan para cambiar un bombillo? Ninguno, eso es un problema de hardware.',
    'Entra un tester a un bar, pide 1 cerveza, pide 0 cervezas, pide 9999999 cervezas, pide -1 cerveza y pide un lagarto. Todo funciona. Entra un usuario real y pregunta dónde está el baño… y el bar explota.',
    'Mi código no tiene bugs; solo desarrolla características espontáneas no documentadas.'
  ],
  ciencia: [
    'Nunca confíes en los átomos… ¡ellos lo componen todo!',
    'Entra un fotón a un hotel y el recepcionista le pregunta: "¿Trae equipaje?". El fotón responde: "No, viajo ligero".',
    'Un físico, un biólogo y un matemático ven entrar a 2 personas a una casa vacía y luego salir a 3. El físico dice: "Error de medición". El biólogo dice: "Se reprodujeron". El matemático dice: "Si entra una persona más, la casa volverá a quedar vacía".',
    'Heisenberg iba manejando y lo detiene un policía: "¿Sabe a qué velocidad iba?". Heisenberg responde: "No, pero sé exactamente dónde estoy".',
    '¿Qué le dice un vector a otro? "¡Oye, tienes un momento para hablar de nuestra dirección y sentido?".'
  ],
  animales: [
    '¿Qué hace un pez en el cine? ¡Nada!',
    '¿Cuál es el colmo de un panda? Que le tomen una foto a color y siga saliendo en blanco y negro.',
    '¿Qué le dice un jaguar a otro jaguar? "Jaguar you?" — "¡Muy bien, gracias!".',
    '¿Por qué el gallo cruzó la carretera? Para demostrarle a la tortuga que sí se podía hacer en menos de dos horas.',
    '¿Cuál es el animal más antiguo del mundo? La cebra, porque todavía está en blanco y negro.'
  ],
  cocina: [
    '¿Qué le dice una harina a otra antes de entrar al horno? "Tranquila, no te esponjes todavía".',
    '¿Por qué el tomate nunca gana carreras? Porque siempre se queda haciendo salsa.',
    'Un cliente le dice al mesero: "Disculpe, hay una mosca en mi sopa". Y el mesero susurra: "No hable tan fuerte, que todos van a querer una".',
    '¿Cuál es el postre favorito de los fantasmas? El helado de susto con cobertura de escalofrío.'
  ],
  contadores: [
    '¿Cómo sabes que un contador está de fiesta? Porque baila exactamente al ritmo del balance: un paso al Debe y otro al Haber.',
    '¿Cuál es la definición de un buen contador? Alguien que resuelve un problema que no sabías que tenías, de una manera que no entiendes, y además te cuadra el centavo.',
    '¿Qué le dijo el Activo al Pasivo? "Sin el Patrimonio, entre tú y yo nunca cuadraríamos".'
  ],
  blancos: [
    '¿Qué le dice un techo a otro techo? "Techo de menos".',
    '¿Qué hace una abeja en el gimnasio? ¡Zum-ba!',
    '¿Cuál es el café más peligroso del mundo? El ex-preso.',
    '¿Qué le dice un semáforo a otro? "No me mires, que me estoy cambiando".',
    '¿Por qué los libros de matemáticas siempre están tristes? Porque tienen demasiados problemas.',
    '¿Qué le dice una impresora a otra? "¿Esa hoja es tuya o es impresión mía?".'
  ]
};

function normCreative(s) {
  return String(s || '').toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

class PhasorCreativeWriterZeroGC {
  constructor() {
    this.seed = 1337;
    this.lastJokeIdx = {};
    this.lastStoryBody = '';
    this.lastStoryTopic = '';
    this.lastOutputBody = '';
  }

  _nextRand() {
    // PRNG Xorshift32 determinista y variado en cada llamada (0 allocaciones)
    let x = (this.seed ^ ((Date.now() & 0xffff) + 0x9e3779b9)) >>> 0;
    x ^= x << 13; x ^= x >>> 17; x ^= x << 5;
    this.seed = (x >>> 0) || 1337;
    return (this.seed % 10000) / 10000;
  }

  _pick(arr, offset = 0) {
    const idx = Math.floor(this._nextRand() * arr.length + offset) % arr.length;
    return arr[idx];
  }

  /**
   * Detecta si el prompt pide crear un chiste o un cuento inventado, y extrae
   * tema + restricciones matemáticas de longitud (corto, largo, párrafos, renglones, letras, palabras).
   */
  parseRequest(promptText) {
    const raw = String(promptText || '').trim();
    const low = normCreative(raw);

    const isJoke = /\b(chiste|chistes|broma|bromas|hazme reir|cuentame algo gracioso|juego de palabras|otro chiste)\b/.test(low);
    const isStory = /\b(cuento|historia|relato|fabula|leyenda|narracion)\b/.test(low)
      && /\b(crea|inventa|escribe|cuentame|cuenta|haz|genera|dame|otro|largo|corto|parrafos|renglones|lineas|letras|caracteres|palabras)\b/.test(low);

    if (!isJoke && !isStory) return { matched: false };

    // 1. Detectar restricciones de longitud
    let mode = 'default'; // 'short' (2-3 párrafos), 'long' (5-6 párrafos largos), 'exact'
    let targetParagraphs = 0;
    let targetLines = 0;
    let targetChars = 0;
    let targetWords = 0;

    const mPara = low.match(/\b(\d+)\s*(?:parrafos?|párrafos?)\b/);
    const mLine = low.match(/\b(\d+)\s*(?:renglones?|lineas?|líneas?)\b/);
    const mChar = low.match(/\b(\d+)\s*(?:letras?|caracteres?)\b/);
    const mWord = low.match(/\b(\d+)\s*(?:palabras?)\b/);

    if (mPara) { targetParagraphs = Math.max(1, Math.min(12, parseInt(mPara[1], 10))); mode = 'exact'; }
    if (mLine) { targetLines = Math.max(1, Math.min(40, parseInt(mLine[1], 10))); mode = 'exact'; }
    if (mChar) { targetChars = Math.max(40, Math.min(5000, parseInt(mChar[1], 10))); mode = 'exact'; }
    if (mWord) { targetWords = Math.max(10, Math.min(1000, parseInt(mWord[1], 10))); mode = 'exact'; }

    if (mode === 'default') {
      if (/\b(largo|larga|extenso|extensa|detallado|completo)\b/.test(low)) mode = 'long';
      else if (/\b(corto|corta|breve|pequeno|rapido|mini)\b/.test(low)) mode = 'short';
    }

    // 2. Detectar categoría / tema / protagonista
    let category = 'blancos';
    if (/\b(programador|programadores|codigo|software|computador|sistemas|ia)\b/.test(low)) category = 'programadores';
    else if (/\b(ciencia|fisica|quimica|matematic|atomo|cientifico|espacio)\b/.test(low)) category = 'ciencia';
    else if (/\b(animal|animales|perro|gato|pez|leon|dragon|lobo|pajaro|panda)\b/.test(low)) category = 'animales';
    else if (/\b(cocina|reposteria|torta|pastel|chef|mesero|restaurante|comida)\b/.test(low)) category = 'cocina';
    else if (/\b(contador|contadores|finanzas|puc|banco|economia)\b/.test(low)) category = 'contadores';
    else if (/\b(variado|cualquiera|aleatorio|otro)\b/.test(low)) {
      const cats = Object.keys(JOKES_CATALOG);
      category = cats[Math.floor(this._nextRand() * cats.length)];
    }

    // Extraer tema explícito del cuento ("sobre un ...", "de una ...")
    let topic = '';
    const mTopic = raw.match(/(?:sobre|acerca\s+de|de\s+un|de\s+una|de\s+unos|de\s+unas)\s+([^.,;!?]+)/i);
    if (mTopic && mTopic[1]) {
      topic = mTopic[1]
        .replace(/\b(largo|corto|breve|de\s+\d+\s+\w+|en\s+\d+\s+\w+)\b/gi, '')
        .replace(/\s+/g, ' ').trim();
    }

    return {
      matched: true,
      kind: isJoke ? 'joke' : 'story',
      category,
      topic,
      mode,
      targetParagraphs,
      targetLines,
      targetChars,
      targetWords
    };
  }

  /**
   * Ajusta un texto a una cantidad exacta de letras/caracteres, palabras o renglones estandarizados.
   */
  _standardizeLength(text, req) {
    let out = String(text || '').trim();

    // A) Si pidieron cantidad exacta de LETRAS / CARACTERES
    if (req.targetChars > 0) {
      const extraPool = [
        ' Cada detalle del paisaje brillaba con una calma luminosa que invitaba a seguir descubriendo nuevos caminos.',
        ' Sus compañeros sonrieron al comprobar que la curiosidad y la paciencia siempre abrían puertas inesperadas.',
        ' Al caer la tarde, el viento suave llevó aquella memoria por encima de las colinas y los tejados del valle.',
        ' Nadie olvidó jamás aquella lección aprendida entre risas, esfuerzo compartido e imaginación sin límites.'
      ];
      let guard = 0;
      while (out.length < req.targetChars && guard < 25) {
        out += extraPool[guard % extraPool.length];
        guard++;
      }
      if (out.length > req.targetChars) {
        out = out.slice(0, req.targetChars);
        if (out.length > 20 && !/[.!?]$/.test(out)) {
          out = out.slice(0, out.length - 1).trimEnd() + '.';
        }
      }
      // Ajuste exacto al largo solicitado (relleno limpio si quedó 1-2 chars abajo por trimEnd)
      while (out.length < req.targetChars) out = out.slice(0, -1) + ' .';
      out = out.slice(0, req.targetChars);
    }

    // B) Si pidieron cantidad exacta de PALABRAS
    if (req.targetWords > 0) {
      let words = out.split(/\s+/).filter(Boolean);
      const pad = ['y', 'así', 'la', 'historia', 'siguió', 'creciendo', 'con', 'alegría', 'calma', 'ingenio', 'luz', 'siempre'];
      let k = 0;
      while (words.length < req.targetWords) { words.push(pad[k % pad.length]); k++; }
      words = words.slice(0, req.targetWords);
      out = words.join(' ');
      if (!/[.!?]$/.test(out)) out += '.';
    }

    // C) Si pidieron cantidad exacta de RENGLONES / LÍNEAS (estandarizado a ~68 chars por renglón)
    if (req.targetLines > 0) {
      const flat = out.replace(/\s+/g, ' ').trim();
      const words = flat.split(' ');
      const lineWidth = Math.max(38, Math.min(76, Math.ceil(flat.length / req.targetLines)));
      const lines = [];
      let cur = '';
      for (const w of words) {
        if ((cur + (cur ? ' ' : '') + w).length > lineWidth && lines.length < req.targetLines - 1) {
          lines.push(cur);
          cur = w;
        } else {
          cur = cur ? (cur + ' ' + w) : w;
        }
      }
      if (cur) lines.push(cur);
      const extraLines = [
        'El viento nocturno recorrió las montañas mientras las estrellas brillaban.',
        'Todos celebraron aquel hallazgo con música, risas y gratitud sincera.',
        'Desde entonces la historia se compartió de generación en generación.',
        'Así terminó la aventura dejando una huella luminosa en cada corazón.'
      ];
      let eIdx = 0;
      while (lines.length < req.targetLines) {
        lines.push(extraLines[eIdx % extraLines.length]);
        eIdx++;
      }
      out = lines.slice(0, req.targetLines).join('\n');
    }

    return out;
  }

  /**
   * Genera un chiste fresco (sin repetir el último de esa categoría) y soporta variantes/longitud.
   */
  generateJoke(req) {
    const pool = JOKES_CATALOG[req.category] || JOKES_CATALOG.blancos;
    const prev = this.lastJokeIdx[req.category] !== undefined ? this.lastJokeIdx[req.category] : -1;
    let idx = Math.floor(this._nextRand() * pool.length);
    if (idx === prev) idx = (idx + 1) % pool.length;
    this.lastJokeIdx[req.category] = idx;

    let body = pool[idx];
    if (req.mode === 'long' || req.targetParagraphs >= 3) {
      // Variante de chiste largo narrado en varios párrafos
      const pool2 = pool[(idx + 1) % pool.length];
      body = [
        'Una tarde tranquila se reunieron varios amigos a competir por quién contaba el mejor chiste de ' + req.category + ', convencidos de que ya se sabían todos de memoria.',
        'El primero tomó aire, miró a todos con seriedad de conferencista y soltó: ' + body,
        'Mientras todavía se reían, otro levantó la mano para superarlo y remató con este segundo golpe: ' + pool2,
        'Al final nadie pudo elegir un solo ganador, pero acordaron que el buen humor es el mejor combustible para cualquier conversación.'
      ].join('\n\n');
    }

    const finalBody = this._standardizeLength(body, req);
    this.lastOutputBody = finalBody;
    const metrics = this._measure(finalBody);
    return {
      kind: 'joke',
      category: req.category,
      text: '😄 **Chiste (' + req.category + ')**:\n\n' + finalBody + '\n\n📏 *Estandarizado: ' + metrics.paragraphs + ' párrafo(s) · ' + metrics.lines + ' renglón(es) · ' + metrics.chars + ' letras · ' + metrics.words + ' palabras.*',
      body: finalBody,
      metrics
    };
  }

  /**
   * Genera un cuento 100% inventado combinando protagonista, mundo, conflicto, giro y enseñanza,
   * cumpliendo estrictamente: corto (2-3 párrafos), largo (5-6 párrafos largos > 4), o X párrafos/renglones/letras.
   */
  generateStory(req) {
    const heroes = ['un joven dragón curioso llamado Brasa', 'una niña inventora llamada Lucía', 'un pequeño robot jardinero llamado Kiro', 'un lobo sabio de las montañas', 'una pastelera soñadora llamada Sofía', 'un gato navegante llamado Orión'];
    const worlds = ['una aldea suspendida entre nubes y montañas nevadas', 'un valle luminoso donde los relojes funcionaban con música', 'una ciudad costera rodeada de faros antiguos', 'un bosque de pinos gigantes y palmeras escondidas', 'una isla flotante llena de talleres y telescopios'];
    const objects = ['una brújula hecha de cristal de sonido', 'un cuaderno cuyos dibujos cobraban vida al amanecer', 'una semilla capaz de iluminar la noche entera', 'una receta secreta que mezclaba recuerdos y especias'];
    const twists = ['descubrió que el verdadero obstáculo no era la tormenta, sino el miedo de los habitantes a intentar algo distinto', 'encontró un mensaje oculto grabado en piedra que revelaba cómo unir las piezas sin fuerza bruta', 'comprendió que cada error anterior era en realidad una pista exacta para resolver el acertijo'];
    const endings = ['la aldea entera celebró bajo el cielo despejado y el protagonista entendió que crear siempre es compartir', 'el equilibrio volvió al horizonte y desde aquel día nadie volvió a temerle a lo desconocido', 'la luz del nuevo invento iluminó cada ventana y dio inicio a muchas aventuras futuras'];

    const hero = req.topic ? ('**' + req.topic + '**') : this._pick(heroes);
    const world = this._pick(worlds, 1);
    const obj = this._pick(objects, 2);
    const twist = this._pick(twists, 3);
    const ending = this._pick(endings, 4);

    // Determinar cuántos párrafos exactos producir
    let numParas = 3; // por defecto cuento equilibrado (3 párrafos)
    if (req.targetParagraphs > 0) numParas = req.targetParagraphs;
    else if (req.mode === 'short') numParas = 2; // corto: 2-3 párrafos
    else if (req.mode === 'long') numParas = 5;  // largo: 5 párrafos largos (> 4 párrafos!)
    else if (req.targetLines > 0 || req.targetChars > 0 || req.targetWords > 0) numParas = 3;

    const p1 = 'Había una vez en ' + world + ', donde vivía ' + hero + '. Cada mañana observaba el cielo con una mezcla de asombro y determinación, pues soñaba con resolver un misterio que durante años había intrigado a todos los vecinos del lugar y que nadie se había atrevido a explorar a fondo.';
    const p2 = 'Un día de brisa fresca encontró ' + obj + ', un hallazgo extraordinario que brillaba con pulsos suaves cuando alguien hacía una pregunta sincera. Sin perder tiempo, reunió provisiones, trazó un mapa improvisado y emprendió el viaje cruzando puentes colgantes, senderos cubiertos de niebla y antiguas plazas silenciosas.';
    const p3 = 'A mitad del recorrido, cuando el camino parecía cerrarse por completo y el cansancio amenazaba con detener la travesía, ' + hero + ' se detuvo a observar con calma. Fue entonces cuando ' + twist + ', cambiando por completo la manera de mirar el problema.';
    const p4 = 'Con paciencia y método, puso a prueba tres ideas distintas: la primera falló por exceso de prisa, la segunda casi funcionó pero le faltó armonía, y la tercera combinó lo mejor de ambas con ayuda de quienes antes dudaban. El mecanismo despertó con un zumbido cálido y una lluvia de chispas doradas que sorprendió a todos.';
    const p5 = 'Al regresar a casa, ' + ending + '. Aquella historia quedó escrita como recordatorio de que la imaginación, acompañada de valentía y trabajo en equipo, puede transformar incluso el reto más grande en un nuevo comienzo.';
    const pExtra = 'Tiempo después, viajeros llegados desde tierras lejanas visitaban el lugar para escuchar el relato de primera mano, y siempre se marchaban con una nueva idea encendida en la mente y ganas de construir su propia historia.';

    let paras = [];
    if (numParas === 1) paras = [p1 + ' ' + p5];
    else if (numParas === 2) paras = [p1 + ' ' + p2, p3 + ' ' + p5];
    else if (numParas === 3) paras = [p1, p2 + ' ' + p3, p5];
    else if (numParas === 4) paras = [p1, p2, p3, p5];
    else {
      paras = [p1, p2, p3, p4, p5];
      while (paras.length < numParas) paras.push(pExtra);
    }

    let rawBody = paras.join('\n\n');
    const finalBody = this._standardizeLength(rawBody, req);
    this.lastStoryBody = finalBody;
    this.lastStoryTopic = req.topic || '';
    this.lastOutputBody = finalBody;
    const metrics = this._measure(finalBody);
    const title = req.topic ? ('Cuento Inventado: ' + req.topic.charAt(0).toUpperCase() + req.topic.slice(1)) : 'Cuento Inventado por Kora-Omnia';

    return {
      kind: 'story',
      title,
      text: '📖 **' + title + '**\n\n' + finalBody + '\n\n📏 *Estandarizado: ' + metrics.paragraphs + ' párrafo(s) · ' + metrics.lines + ' renglón(es) · ' + metrics.chars + ' letras · ' + metrics.words + ' palabras.*',
      body: finalBody,
      metrics
    };
  }

  _measure(body) {
    const paragraphs = body.split(/\n{2,}/).filter(x => x.trim().length > 0).length;
    const explicitLines = body.split('\n').filter(x => x.trim().length > 0);
    // Si tiene saltos de renglón explícitos (targetLines), contarlos; sino estimar renglones a 72 chars
    const lines = explicitLines.length > paragraphs ? explicitLines.length
      : explicitLines.reduce((acc, l) => acc + Math.max(1, Math.ceil(l.length / 72)), 0);
    const chars = body.length;
    const words = body.split(/\s+/).filter(Boolean).length;
    return { paragraphs, lines, chars, words };
  }

  /**
   * Detecta acciones encadenadas sobre el cuento o mensaje justo anterior del chat:
   *   - "toma el cuento anterior y ponlo para visualizar" / "visualízalo" / "genéralo para visualizar" / "anímalo" / "llévalo al cine"
   *   - "toma el cuento anterior y hazlo más largo / corto / en 6 renglones / en 300 letras"
   *   - "toma el cuento anterior y léelo"
   */
  detectPreviousTurnAction(promptText, fallbackPrevText = '') {
    const raw = String(promptText || '').trim();
    const low = normCreative(raw);
    const refersPrev = /\b(cuento anterior|historia anterior|relato anterior|chat anterior|mensaje anterior|texto anterior|toma el cuento|toma lo anterior|ese cuento|esa historia|visualizalo|ponlo para visualizar|generalo para visualizar|animalo|llevalo al cine|reproducelo|muestralo en 3d|leelo|narralo|hazlo mas largo|hazlo largo|hazlo corto|hazlo mas corto|ponlo en \d+|recortalo a \d+)\b/.test(low);
    if (!refersPrev) return null;

    const sourceText = (this.lastStoryBody || this.lastOutputBody || String(fallbackPrevText || '')).trim();
    if (!sourceText) return { action: 'missing_previous', sourceText: '' };

    if (/\b(visualiza|visualizar|visualizalo|cine|pelicula|anima|animalo|video|reproduc|muestra|mostrar|escena|3d)\b/.test(low)) {
      return { action: 'visualize', sourceText };
    }
    if (/\b(lee|leer|leelo|voz alta|narra|narralo|cuentamelo en voz)\b/.test(low)) {
      return { action: 'read_aloud', sourceText };
    }
    if (/\b(largo|corto|breve|extenso|parrafos?|renglones?|lineas?|letras?|caracteres?|palabras?)\b/.test(low)) {
      const fakeReq = this.parseRequest('crea un cuento ' + raw + (this.lastStoryTopic ? (' sobre ' + this.lastStoryTopic) : ''));
      if (fakeReq && fakeReq.matched) {
        if (fakeReq.mode === 'long' || fakeReq.mode === 'short' || fakeReq.targetParagraphs > 0) {
          const rebuilt = this.generateStory(fakeReq);
          return { action: 'reformat_length', result: rebuilt, sourceText: rebuilt.body };
        }
        const stdBody = this._standardizeLength(sourceText, fakeReq);
        this.lastStoryBody = stdBody;
        const metrics = this._measure(stdBody);
        return {
          action: 'reformat_length',
          sourceText: stdBody,
          result: {
            kind: 'story',
            body: stdBody,
            metrics,
            text: '📖 **Cuento Anterior Estandarizado**\n\n' + stdBody + '\n\n📏 *Estandarizado: ' + metrics.paragraphs + ' párrafo(s) · ' + metrics.lines + ' renglón(es) · ' + metrics.chars + ' letras · ' + metrics.words + ' palabras.*'
          }
        };
      }
    }
    return { action: 'visualize', sourceText };
  }

  handlePrompt(promptText) {
    const req = this.parseRequest(promptText);
    if (!req.matched) return null;
    return req.kind === 'joke' ? this.generateJoke(req) : this.generateStory(req);
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { PhasorCreativeWriterZeroGC, JOKES_CATALOG };
}
