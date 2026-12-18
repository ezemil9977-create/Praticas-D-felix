/**
 * Inventario desde cero de los audios de Descargas para Atlas de Luz.
 * Lee la carpeta real, mide cada archivo con ffprobe/ffmpeg, calcula SHA-256,
 * cruza la ficha de Freesound (autor, título, licencia) o la licencia Mixkit,
 * y escribe:
 *   ../datos/inventario-audio.json
 *   ../datos/matriz-correspondencia.md
 * Uso: node generar-inventario.mjs
 * No modifica ni mueve los originales.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC =
  process.env.AUDIO_SRC ||
  'C:/Users/Magnaurys J/Downloads/todos los audios ordenados/todos los audios ordenados';

// Metadatos verificados de las fichas de Freesound (17 dic. 2026).
// El texto de licencia se toma del enlace oficial de cada ficha.
const FREESOUND = {
  146993: { author: 'felix.blume', url: 'https://freesound.org/people/felix.blume/sounds/146993/', title: 'Wind blowing in an iron wire on the ground, in the desert of Chile', license: 'CC0 1.0 Universal', licenseUrl: 'http://creativecommons.org/publicdomain/zero/1.0/' },
  260634: { author: 'lwdickens', url: 'https://freesound.org/people/lwdickens/sounds/260634/', title: 'outdoor winter ambience birds light wind trees.wav', license: 'CC0 1.0 Universal', licenseUrl: 'http://creativecommons.org/publicdomain/zero/1.0/' },
  193785: { author: 'jhumbucker', url: 'https://freesound.org/people/jhumbucker/sounds/193785/', title: 'Ocean waves from the sand', license: 'CC0 1.0 Universal', licenseUrl: 'http://creativecommons.org/publicdomain/zero/1.0/' },
  563152: { author: 'chris_dagorne', url: 'https://freesound.org/people/chris_dagorne/sounds/563152/', title: 'UK Deciduous Woodland in late Winter with wind through trees', license: 'CC0 1.0 Universal', licenseUrl: 'http://creativecommons.org/publicdomain/zero/1.0/' },
  636556: { author: 'L.Finck', url: 'https://freesound.org/people/L.Finck/sounds/636556/', title: 'harbor-ambiance.WAV', license: 'CC0 1.0 Universal', licenseUrl: 'http://creativecommons.org/publicdomain/zero/1.0/' },
  189164: { author: 'Aiwha', url: 'https://freesound.org/people/aiwha/sounds/189164/', title: 'Departure of a "RER" train', license: 'Attribution 4.0', licenseUrl: 'https://creativecommons.org/licenses/by/4.0/' },
  464316: { author: 'kevp888', url: 'https://freesound.org/people/kevp888/sounds/464316/', title: 'LS_34205_PH_ManilaWalk.mp3', license: 'Attribution 4.0', licenseUrl: 'https://creativecommons.org/licenses/by/4.0/' },
  819223: { author: 'sounds_from_palestine', url: 'https://freesound.org/people/sounds_from_palestine/sounds/819223/', title: 'Evening Bazaar Ambience at Souq Al Bashorah, Ramallah – Palestine', license: 'CC0 1.0 Universal', licenseUrl: 'http://creativecommons.org/publicdomain/zero/1.0/' },
  869857: { author: 'MainQND', url: 'https://freesound.org/people/mainqnd/sounds/869857/', title: 'City midnight ambiance', license: 'CC0 1.0 Universal', licenseUrl: 'http://creativecommons.org/publicdomain/zero/1.0/' },
  871591: { author: 'brunoboselli', url: 'https://freesound.org/people/brunoboselli/sounds/871591/', title: 'Medium Night City Traffic 1', license: 'CC0 1.0 Universal', licenseUrl: 'http://creativecommons.org/publicdomain/zero/1.0/' },
  874806: { author: 'KVV_Audio', url: 'https://freesound.org/people/kvv_audio/sounds/874806/', title: 'AMBCele_Public Square Crowded Dialogue Chatter 01_KVV AUDIO_FREE', license: 'Attribution 4.0', licenseUrl: 'https://creativecommons.org/licenses/by/4.0/' },
  626193: { author: 'klankbeeld', url: 'https://freesound.org/people/klankbeeld/sounds/626193/', title: 'backbird morning city 0654PM 210418_0279.wav', license: 'Attribution 4.0', licenseUrl: 'https://creativecommons.org/licenses/by/4.0/' },
  624369: { author: 'klankbeeld', url: 'https://freesound.org/people/klankbeeld/sounds/624369/', title: 'City pasture NL May 943PM 210519_0282.wav', license: 'Attribution 4.0', licenseUrl: 'https://creativecommons.org/licenses/by/4.0/' },
  352867: { author: 'PotatokingXII', url: 'https://freesound.org/people/potatokingxii/sounds/352867/', title: 'Twilight Ambience', license: 'CC0 1.0 Universal', licenseUrl: 'http://creativecommons.org/publicdomain/zero/1.0/' },
  520816: { author: 'JonasTisell', url: 'https://freesound.org/people/jonastisell/sounds/520816/', title: 'Wilderness ambience', license: 'CC0 1.0 Universal', licenseUrl: 'http://creativecommons.org/publicdomain/zero/1.0/' },
  758868: { author: 'Alex_hears_things', url: 'https://freesound.org/people/alex_hears_things/sounds/758868/', title: 'Suburban morning with dog bark and birdsong, Brisbane Australia', license: 'CC0 1.0 Universal', licenseUrl: 'http://creativecommons.org/publicdomain/zero/1.0/' },
  403489: { author: 'LamaMakesMusic', url: 'https://freesound.org/people/lamamakesmusic/sounds/403489/', title: 'Atmo_Quiet_Street_Night.wav', license: 'CC0 1.0 Universal', licenseUrl: 'http://creativecommons.org/publicdomain/zero/1.0/' },
  360628: { author: 'pfannkuchn', url: 'https://freesound.org/people/pfannkuchn/sounds/360628/', title: 'Single cricket chirping during a summer evening in the city (with traffic noise)', license: 'CC0 1.0 Universal', licenseUrl: 'http://creativecommons.org/publicdomain/zero/1.0/' },
  697496: { author: 'Geoff-Bremner-Audio', url: 'https://freesound.org/people/geoff-bremner-audio/sounds/697496/', title: 'Gentle Relaxing Stream 2', license: 'Attribution NonCommercial 4.0', licenseUrl: 'https://creativecommons.org/licenses/by-nc/4.0/', restriction: 'Uso no comercial únicamente; requiere atribución.' },
  494966: { author: 'mrsorbias', url: 'https://freesound.org/people/mrsorbias/sounds/494966/', title: 'Near city', license: 'Attribution 4.0', licenseUrl: 'https://creativecommons.org/licenses/by/4.0/' },
  853112: { author: 'hoshisato', url: 'https://freesound.org/people/hoshisato/sounds/853112/', title: 'Birdsong with Blackcap, Nightingale, Robin, Chaffinch and Woodland Birds Ambience', license: 'CC0 1.0 Universal', licenseUrl: 'http://creativecommons.org/publicdomain/zero/1.0/' },
  181255: { author: 'mario1298', url: 'https://freesound.org/people/mario1298/sounds/181255/', title: 'a gentle breeze, wind 6', license: 'CC0 1.0 Universal', licenseUrl: 'http://creativecommons.org/publicdomain/zero/1.0/' },
  195174: { author: 'javetakami', url: 'https://freesound.org/people/javetakami/sounds/195174/', title: 'Wind Rustling 01.wav', license: 'Attribution 4.0', licenseUrl: 'https://creativecommons.org/licenses/by/4.0/' },
  570759: { author: 'ericnorcross81', url: 'https://freesound.org/people/ericnorcross81/sounds/570759/', title: 'Leaves Rustling', license: 'CC0 1.0 Universal', licenseUrl: 'http://creativecommons.org/publicdomain/zero/1.0/' },
  536930: { author: 'Moulaythami', url: 'https://freesound.org/people/moulaythami/sounds/536930/', title: 'Cricket Ambience, Remix, A', license: 'Attribution 4.0', licenseUrl: 'https://creativecommons.org/licenses/by/4.0/', restriction: 'La ficha enlaza un remix de origen CC BY-SA 4.0; aclarar cadena de licencias antes de publicar.' },
  835313: { author: 'George_Papargyris', url: 'https://freesound.org/people/george_papargyris/sounds/835313/', title: 'Gentle waves with pebbles moving', license: 'Attribution 4.0', licenseUrl: 'https://creativecommons.org/licenses/by/4.0/' },
  454374: { author: 'kyles', url: 'https://freesound.org/people/kyles/sounds/454374/', title: 'wind synthetic good distant variable gusty.flac', license: 'CC0 1.0 Universal', licenseUrl: 'http://creativecommons.org/publicdomain/zero/1.0/' },
};

const MIXKIT_LICENSE = {
  license: 'Mixkit Sound Effects Free License',
  licenseUrl: 'https://mixkit.co/license/',
  restriction:
    'Uso comercial y personal permitido sin atribución; prohibido redistribuir el archivo por separado como stock, plantilla o archivo fuente; no reclamar autoría.',
};

// Clasificación y correspondencia (una fila por archivo; sin asociar por intuición).
const CLASIFICACION = {
  'mixkit-birds-chirping-near-the-river-2473.wav': ['A', 'Naturaleza · aves y río', '', 'Contenido genérico de biblioteca; sin lugar declarado.', 'SIN CORRESPONDENCIA', 'NO INTEGRADO: sin correspondencia demostrable con destino o país.'],
  'mixkit-morning-birds-singing-2467.wav': ['A', 'Naturaleza · aves por la mañana', '', 'Contenido genérico de biblioteca; sin lugar declarado.', 'SIN CORRESPONDENCIA', 'NO INTEGRADO: sin correspondencia demostrable.'],
  'mixkit-owl-in-a-forest-2466.wav': ['A', 'Naturaleza · búho y bosque', '', 'Contenido genérico; sin lugar declarado.', 'SIN CORRESPONDENCIA', 'NO INTEGRADO: sin correspondencia demostrable.'],
  'mixkit-birds-in-the-jungle-2434.wav': ['A', 'Naturaleza · selva y aves', '', 'Contenido genérico; sin lugar declarado.', 'SIN CORRESPONDENCIA', 'NO INTEGRADO: sin correspondencia demostrable.'],
  'mixkit-birds-in-the-spring-forest-1234.wav': ['A', 'Naturaleza · bosque de primavera', '', 'Contenido genérico; sin lugar declarado.', 'SIN CORRESPONDENCIA', 'NO INTEGRADO: sin correspondencia demostrable.'],
  'mixkit-european-spring-forest-ambience-1219.wav': ['A', 'Naturaleza · bosque europeo genérico', '', '«European» es una etiqueta de biblioteca, no un lugar concreto ni un país del catálogo.', 'SIN CORRESPONDENCIA', 'NO INTEGRADO: sin país demostrable.'],
  'mixkit-forest-with-birds-singing-1235.wav': ['A', 'Naturaleza · bosque con aves', '', 'Contenido genérico; sin lugar declarado.', 'SIN CORRESPONDENCIA', 'NO INTEGRADO: sin correspondencia demostrable.'],
  'mixkit-river-in-the-forest-with-birds-1216.wav': ['A', 'Naturaleza · río en bosque con aves', '', 'Contenido genérico; sin lugar declarado.', 'SIN CORRESPONDENCIA', 'NO INTEGRADO: sin correspondencia demostrable.'],
  'mixkit-sounds-of-the-river-and-birds-2453.wav': ['A', 'Naturaleza · río y aves', '', 'Contenido genérico; sin lugar declarado.', 'SIN CORRESPONDENCIA', 'NO INTEGRADO: sin correspondencia demostrable.'],
  '146993__felixblume__wind-blowing-in-an-iron-wire-on-the-ground-in-the-desert-of-chile.wav': ['B', 'Geográfico · viento en el desierto de Chile', 'País Chile (nivel país); Desierto de Atacama solo como PROBABLE REQUIERE VALIDACIÓN', 'Título y ficha de Freesound: «Wind blowing in an iron wire on the ground, in the desert of Chile». País explícito. No nombra Atacama ni un destino concreto.', 'CONFIRMADO', 'INTEGRADO como ambiente geográfico del nivel País Chile. No asignado a destino específico.'],
  '260634__lwdickens__outdoor-winter-ambience-birds-light-wind-trees.wav': ['A', 'Naturaleza · invierno, aves, viento suave', '', 'Contenido genérico de invierno; sin lugar declarado.', 'SIN CORRESPONDENCIA', 'NO INTEGRADO: sin correspondencia demostrable.'],
  'mixkit-light-rain-atmosphere-2474.wav': ['A', 'Naturaleza · lluvia suave', '', 'Contenido genérico; sin lugar declarado.', 'SIN CORRESPONDENCIA', 'NO INTEGRADO: sin correspondencia demostrable.'],
  'mixkit-light-rain-looping-1249.wav': ['A', 'Naturaleza · lluvia en bucle', '', 'Contenido genérico; sin lugar declarado.', 'SIN CORRESPONDENCIA', 'NO INTEGRADO: sin correspondencia demostrable.'],
  'mixkit-rain-ambien-and-thunder-1256.wav': ['A', 'Naturaleza · lluvia y truenos', '', 'Contenido genérico; sin lugar declarado.', 'SIN CORRESPONDENCIA', 'NO INTEGRADO: sin correspondencia demostrable. Pico muy alto (−0,7 dB).'],
  'mixkit-forest-ambience-with-croaking-frogs-1241.wav': ['A', 'Naturaleza · noche, ranas', '', 'Contenido genérico; sin lugar declarado.', 'SIN CORRESPONDENCIA', 'NO INTEGRADO: sin correspondencia demostrable.'],
  'mixkit-night-forest-with-insects-2414.wav': ['A', 'Naturaleza · noche, insectos', '', 'Contenido genérico; sin lugar declarado.', 'SIN CORRESPONDENCIA', 'NO INTEGRADO: sin correspondencia demostrable.'],
  'mixkit-rough-sea-waves-loop-1194.wav': ['A', 'Naturaleza · mar agitado', '', 'Contenido genérico; sin lugar declarado.', 'SIN CORRESPONDENCIA', 'NO INTEGRADO: sin correspondencia demostrable. Pico a −0,1 dB.'],
  'mixkit-sea-coast-breaking-waves-1206.wav': ['A', 'Naturaleza · olas rompiendo en costa', '', 'Contenido genérico; sin lugar declarado.', 'SIN CORRESPONDENCIA', 'NO INTEGRADO: sin correspondencia demostrable.'],
  'mixkit-small-waves-harbor-rocks-1208.wav': ['A', 'Naturaleza · olas suaves en rocas', '', 'Contenido genérico; sin lugar declarado.', 'SIN CORRESPONDENCIA', 'NO INTEGRADO: sin correspondencia demostrable.'],
  '193785__jhumbucker__ocean-waves-from-the-sand.wav': ['A', 'Naturaleza · olas vistas desde la arena', '', 'Contenido genérico de playa; sin lugar declarado.', 'SIN CORRESPONDENCIA', 'NO INTEGRADO: sin correspondencia demostrable.'],
  'mixkit-wind-blowing-ambience-2658.wav': ['A', 'Naturaleza · viento', '', 'Contenido genérico; sin lugar declarado.', 'SIN CORRESPONDENCIA', 'NO INTEGRADO: sin correspondencia demostrable.'],
  '563152__chris_dagorne__uk-deciduous-woodland-in-late-winter-with-wind-through-trees.wav': ['B', 'Geográfico · bosque caducifolio del Reino Unido', '', 'Título y ficha: «UK Deciduous Woodland…». Reino Unido no está entre los países del catálogo de 50 destinos.', 'SIN CORRESPONDENCIA', 'NO INTEGRADO: país fuera del catálogo.'],
  'mixkit-city-traffic-background-ambience-2930.wav': ['A', 'Urbano · tráfico de fondo', '', 'Contenido genérico; sin lugar declarado.', 'SIN CORRESPONDENCIA', 'NO INTEGRADO: sin correspondencia demostrable.'],
  'mixkit-road-traffic-sound-2463.wav': ['A', 'Urbano · tráfico vial', '', 'Contenido genérico; sin lugar declarado.', 'SIN CORRESPONDENCIA', 'NO INTEGRADO: sin correspondencia demostrable.'],
  '636556__lfinck__harbor-ambiance.wav': ['A', 'Urbano · ambiente de puerto', '', 'Ficha verificada: «harbor-ambiance.WAV»; sin lugar concreto declarado.', 'SIN CORRESPONDENCIA', 'NO INTEGRADO: sin lugar específico.'],
  '189164__aiwha__departure-of-a-rer-train.wav': ['A', 'Urbano · salida de tren RER', '', 'Ficha: «Departure of a "RER" train». RER sugiere París, pero la ficha no declara lugar de grabación; no se asocia por nombre.', 'SIN CORRESPONDENCIA', 'NO INTEGRADO: sin lugar demostrado; licencia CC BY exige atribución.'],
  '464316__kevp888__ls_34205_ph_manilawalk.mp3': ['B', 'Geográfico · paseo urbano en Manila', '', 'Ficha: «ManilaWalk». Manila (Filipinas) no está en el catálogo de 50 destinos.', 'SIN CORRESPONDENCIA', 'NO INTEGRADO: país fuera del catálogo.'],
  '819223__sounds_from_palestine__evening-bazaar-ambience-at-souq-al-bashorah-ramallah-palestine.wav': ['B', 'Geográfico · mercado nocturno en Ramallah, Palestina', '', 'Ficha: «Souq Al Bashorah, Ramallah – Palestine». Palestina no está en el catálogo.', 'SIN CORRESPONDENCIA', 'NO INTEGRADO: país fuera del catálogo.'],
  '869857__mainqnd__city-midnight-ambiance.m4a': ['A', 'Urbano · ciudad a medianoche', '', 'Contenido genérico; sin lugar declarado.', 'SIN CORRESPONDENCIA', 'NO INTEGRADO: sin correspondencia demostrable.'],
  '871591__brunoboselli__medium-night-city-traffic-1.wav': ['A', 'Urbano · tráfico nocturno', '', 'Contenido genérico; sin lugar declarado.', 'SIN CORRESPONDENCIA', 'NO INTEGRADO: sin correspondencia demostrable.'],
  '874806__kvv_audio__ambcele_public-square-crowded-dialogue-chatter-01_kvv-audio_free.wav': ['A', 'Urbano · plaza pública con conversaciones', '', 'Contenido genérico; sin lugar declarado.', 'SIN CORRESPONDENCIA', 'NO INTEGRADO: sin correspondencia demostrable; licencia CC BY exige atribución.'],
  'distant-city-traffic-ambience-loop-352498e1.mp3': ['A', 'Urbano · tráfico lejano', '', 'Sin autor, fuente ni licencia en el nombre ni en los metadatos.', 'SIN CORRESPONDENCIA', 'NO INTEGRADO: sin correspondencia y licencia pendiente.'],
  '626193__klankbeeld__backbird-morning-city-0654pm-210418_0279.wav': ['A', 'Especial · amanecer urbano con aves', '', 'Contenido genérico de ciudad al amanecer; sin país del catálogo declarado.', 'SIN CORRESPONDENCIA', 'NO INTEGRADO: sin correspondencia demostrable; licencia CC BY exige atribución.'],
  '624369__klankbeeld__city-pasture-nl-may-943pm-210519_0282.wav': ['B', 'Geográfico · ciudad y pasto en Países Bajos', '', 'Ficha: «City pasture NL». Países Bajos no está en el catálogo.', 'SIN CORRESPONDENCIA', 'NO INTEGRADO: país fuera del catálogo.'],
  '352867__potatokingxii__twilight-ambience.wav': ['A', 'Especial · hora azul / crepúsculo', '', 'Contenido genérico; sin lugar declarado.', 'SIN CORRESPONDENCIA', 'NO INTEGRADO: sin correspondencia demostrable.'],
  '520816__jonastisell__wilderness-ambience.m4a': ['A', 'Especial · entorno natural remoto', '', 'Contenido genérico; sin lugar declarado.', 'SIN CORRESPONDENCIA', 'NO INTEGRADO: sin correspondencia demostrable; archivo mono de 62 kbps.'],
  '758868__alex_hears_things__suburban-morning-with-dog-bark-and-birdsong-brisbane-australia.wav': ['B', 'Geográfico · mañana suburbana en Brisbane, Australia', 'País Australia (grabación en Australia); no corresponde a Sídney, Uluru ni Gran Barrera de Coral', 'Ficha: «Suburban morning with dog bark and birdsong, Brisbane Australia». Australia sí está en el catálogo, pero el contenido es un suburbio con ladrido de perro, no representativo de los tres destinos.', 'NO APTO', 'NO INTEGRADO: país demostrado pero contenido poco adecuado (ladrido de perro, suburbio).'],
  '403489__lamamakesmusic__atmo_quiet_street_night.wav': ['A', 'Especial · calle tranquila de noche', '', 'Contenido genérico; sin lugar declarado.', 'SIN CORRESPONDENCIA', 'NO INTEGRADO: sin correspondencia demostrable.'],
  '360628__pfannkuchn__single-cricket-chirping-during-a-summer-evening-in-the-city-with-traffic-noise.wav': ['A', 'Especial · grillo y tráfico al anochecer', '', 'Contenido genérico; sin lugar declarado.', 'SIN CORRESPONDENCIA', 'NO INTEGRADO: sin correspondencia demostrable.'],
  '697496__geoff-bremner-audio__gentle-relaxing-stream-2.wav': ['A', 'Capa · arroyo suave', '', 'Contenido genérico; sin lugar declarado.', 'SIN CORRESPONDENCIA', 'NO INTEGRADO: sin correspondencia y licencia CC BY-NC (no comercial).'],
  '494966__mrsorbias__near-city.mp3': ['A', 'Capa · ciudad lejana', '', 'Contenido genérico; sin lugar declarado.', 'SIN CORRESPONDENCIA', 'NO INTEGRADO: sin correspondencia demostrable; pico a 0,0 dB y licencia CC BY.'],
  '853112__hoshisato__birdsong-with-blackcap-nightingale-robin-chaffinch-and-woodland-birds-ambience.flac': ['A', 'Capa · cantos de aves de bosque', '', 'Contenido genérico; sin lugar declarado.', 'SIN CORRESPONDENCIA', 'NO INTEGRADO: sin correspondencia demostrable.'],
  '181255__mario1298__a-gentle-breeze-wind-6.wav': ['A', 'Capa · brisa suave (uso genérico)', '', 'Contenido genérico de viento suave; sin lugar declarado. No corresponde a ningún destino ni país.', 'SIN CORRESPONDENCIA', 'INTEGRADO como ambiente genérico del nivel Mundo (no es ambiente geográfico).'],
  '195174__javetakami__wind-rustling-01.wav': ['A', 'Capa · viento entre hojas', '', 'Contenido genérico; sin lugar declarado.', 'SIN CORRESPONDENCIA', 'NO INTEGRADO: sin correspondencia demostrable; licencia CC BY exige atribución.'],
  '570759__ericnorcross81__leaves-rustling (1).aiff': ['A', 'Capa · hojas secas moviéndose', '', 'Contenido genérico; sin lugar declarado.', 'SIN CORRESPONDENCIA', 'NO INTEGRADO: sin correspondencia demostrable.'],
  '536930__moulaythami__cricket-ambience-remix-a.wav': ['A', 'Capa · grillos nocturnos', '', 'Contenido genérico; sin lugar declarado.', 'SIN CORRESPONDENCIA', 'NO INTEGRADO: sin correspondencia; cadena de licencia a aclarar.'],
  '835313__george_papargyris__gentle-waves-with-pebbles-moving.wav': ['A', 'Capa · olas suaves con guijarros', '', 'Contenido genérico; sin lugar declarado.', 'SIN CORRESPONDENCIA', 'NO INTEGRADO: sin correspondencia demostrable; licencia CC BY exige atribución.'],
  '454374__kyles__wind-synthetic-good-distant-variable-gusty.flac': ['D', 'Otros · viento sintético distante', '', 'Viento sintético (título: «wind synthetic»); sin lugar declarado.', 'SIN CORRESPONDENCIA', 'NO INTEGRADO: contenido sintético; no se usa como ambiente natural.'],
};

const INTEGRATED = {
  '181255__mario1298__a-gentle-breeze-wind-6.wav': { id: 'mundo-brisa', finalName: 'mundo-brisa.mp3', path: 'media/atlas/audio/mundo-brisa.mp3', type: 'ambiente-mundo', context: 'Mundo (fondo genérico discreto)', recommendedVolume: 0.45 },
  '146993__felixblume__wind-blowing-in-an-iron-wire-on-the-ground-in-the-desert-of-chile.wav': { id: 'chile-desierto-viento', finalName: 'chile-desierto-viento.mp3', path: 'media/atlas/audio/chile-desierto-viento.mp3', type: 'ambiente-geografico', context: 'País Chile', recommendedVolume: 0.5 },
};

function walk(dir, acc = []) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) walk(full, acc);
    else if (name !== '.gitkeep') acc.push(full);
  }
  return acc;
}

function ffprobe(file) {
  try {
    const out = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'a:0', '-show_entries', 'stream=codec_name,sample_rate,channels,bit_rate:format=duration,bit_rate,size:format_tags', '-of', 'json', file], { encoding: 'utf8' });
    const j = JSON.parse(out);
    const s = j.streams?.[0] ?? {};
    return {
      codec: s.codec_name ?? null,
      sampleRateHz: s.sample_rate ? Number(s.sample_rate) : null,
      channels: s.channels ? Number(s.channels) : null,
      streamBitrate: s.bit_rate ? Number(s.bit_rate) : null,
      durationS: j.format?.duration ? Number(Number(j.format.duration).toFixed(3)) : null,
      formatBitrate: j.format?.bit_rate ? Number(j.format.bit_rate) : null,
      tags: j.format?.tags ?? {},
    };
  } catch {
    return { error: 'ffprobe falló' };
  }
}

function levels(file) {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', file, '-af', 'volumedetect', '-f', 'null', '-'], { encoding: 'utf8' });
  return parseLevels(`${r.stdout || ''}\n${r.stderr || ''}`);
}

function parseLevels(text) {
  const mean = /mean_volume:\s*([-\d.]+)\s*dB/.exec(text);
  const max = /max_volume:\s*([-\d.]+)\s*dB/.exec(text);
  const errors = (text.match(/Invalid|Error|Decoding error/gi) || []).length;
  return { meanDb: mean ? Number(mean[1]) : null, maxDb: max ? Number(max[1]) : null, decodeWarnings: errors };
}

function audioSourceInfo(base) {
  const fsMatch = /^(\d+)__/.exec(base);
  if (fsMatch) {
    const id = fsMatch[1];
    const meta = FREESOUND[id];
    if (meta) {
      return {
        source: 'Freesound',
        sourceUrl: meta.url,
        author: meta.author,
        title: meta.title,
        license: meta.license,
        licenseUrl: meta.licenseUrl,
        licenseStatus: 'VERIFICADA',
        licenseNotes: meta.restriction ?? 'Verificada en la ficha de Freesound (17 dic. 2026).',
        attributionRequired: meta.license.startsWith('Attribution'),
      };
    }
  }
  if (base.startsWith('mixkit-')) {
    return {
      source: 'Mixkit',
      sourceUrl: 'https://mixkit.co/free-sound-effects/',
      author: 'Mixkit (Envato)',
      title: base.replace(/^mixkit-/, '').replace(/-\d+\.wav$/, '').replace(/-/g, ' '),
      ...MIXKIT_LICENSE,
      licenseStatus: 'VERIFICADA',
      licenseNotes:
        'Licencia general Mixkit Sound Effects Free License verificada en mixkit.co/license y mixkit.co/free-sound-effects; la página individual del archivo no se verificó.',
      attributionRequired: false,
    };
  }
  return {
    source: 'Desconocida',
    sourceUrl: '',
    author: 'Desconocido',
    title: base.replace(/\.[a-z0-9]+$/i, ''),
    license: 'PENDIENTE DE VERIFICACIÓN',
    licenseUrl: '',
    licenseStatus: 'PENDIENTE DE VERIFICACIÓN',
    licenseNotes: 'Sin autor, fuente ni licencia en el nombre ni en los metadatos.',
    attributionRequired: false,
  };
}

mkdirSync(join(OUT, 'datos'), { recursive: true });
const files = walk(SRC).sort();
const rows = [];
const shaMap = new Map();
for (const file of files) {
  const rel = relative(SRC, file);
  const base = rel.split(/[\\/]/).pop();
  const st = statSync(file);
  const buf = readFileSync(file);
  const sha256 = createHash('sha256').update(buf).digest('hex');
  const dup = shaMap.get(sha256);
  if (dup) shaMap.get(sha256).push(base);
  else shaMap.set(sha256, [base]);
  const probe = ffprobe(file);
  const lev = levels(file);
  const cls = CLASIFICACION[base] ?? ['D', 'Sin clasificar', '', '', 'SIN CORRESPONDENCIA', 'NO INTEGRADO'];
  const src = audioSourceInfo(base);
  const integ = INTEGRATED[base];
  rows.push({
    id: integ?.id ?? `audio-${String(rows.length + 1).padStart(2, '0')}`,
    nombreOriginal: base,
    rutaOrigen: rel.replace(/\\/g, '/'),
    carpetaOrigen: rel.split(/[\\/]/)[0],
    extension: base.split('.').pop().toLowerCase(),
    tamanoBytes: st.size,
    sha256,
    duplicadoDe: dup ? dup[0] : null,
    duracionS: probe.durationS,
    frecuenciaHz: probe.sampleRateHz,
    canales: probe.channels,
    codec: probe.codec,
    bitrateBps: probe.formatBitrate,
    etiquetas: probe.tags,
    nivelMedioDb: lev.meanDb,
    picoDb: lev.maxDb,
    avisosDecodificacion: lev.decodeWarnings,
    seReproduce: probe.codec ? true : false,
    categoriaContenido: cls[0],
    tipoContenido: cls[1],
    destinoCandidato: cls[2],
    evidencia: cls[3],
    estadoCorrespondencia: cls[4],
    decision: cls[5],
    integrado: !!integ,
    nombreFinal: integ?.finalName ?? null,
    rutaFinal: integ?.path ?? null,
    tipoAudio: integ?.type ?? null,
    contexto: integ?.context ?? null,
    volumenRecomendado: integ?.recommendedVolume ?? null,
    fuente: src.source,
    urlFuente: src.sourceUrl,
    autor: src.author,
    tituloFuente: src.title,
    licencia: src.license,
    urlLicencia: src.licenseUrl,
    estadoLicencia: src.licenseStatus,
    notasLicencia: src.licenseNotes,
    requiereAtribucion: src.attributionRequired,
  });
}

const duplicates = [...shaMap.values()].filter((v) => v.length > 1);
const by = (field) => rows.reduce((acc, r) => { const k = String(r[field]); acc[k] = (acc[k] ?? 0) + 1; return acc; }, {});
const summary = {
  totalArchivos: rows.length,
  tamanoTotalBytes: rows.reduce((s, r) => s + r.tamanoBytes, 0),
  duplicadosExactos: duplicates.length,
  reproducenSinAvisos: rows.filter((r) => r.seReproduce && r.avisosDecodificacion === 0).length,
  porCategoria: by('categoriaContenido'),
  porEstadoCorrespondencia: by('estadoCorrespondencia'),
  porEstadoLicencia: by('estadoLicencia'),
  porExtension: by('extension'),
  integrados: rows.filter((r) => r.integrado).map((r) => ({ id: r.id, original: r.nombreOriginal, rutaFinal: r.rutaFinal })),
  conAvisoDecodificacion: rows.filter((r) => r.avisosDecodificacion > 0).map((r) => r.nombreOriginal),
  picoCercaDeCero: rows.filter((r) => r.picoDb !== null && r.picoDb >= -0.5).map((r) => ({ archivo: r.nombreOriginal, picoDb: r.picoDb })),
};

const out = {
  generado: new Date().toISOString(),
  fuente: SRC,
  nota: 'Inventario leído desde cero del disco. Clasificación por nombre, carpeta, metadatos, ficha de fuente y medición técnica de señal; no hubo escucha humana.',
  resumen: summary,
  archivos: rows,
};
writeFileSync(join(OUT, 'datos', 'inventario-audio.json'), JSON.stringify(out, null, 2) + '\n');

const md = [];
md.push('# Matriz de correspondencia de audio — Atlas de Luz');
md.push('');
md.push(`Generada: ${out.generado}`);
md.push('');
md.push('| Audio | Destino candidato | Evidencia | Confianza | Decisión |');
md.push('|---|---|---|---|---|');
for (const r of rows) {
  md.push(`| ${r.nombreOriginal} | ${r.destinoCandidato || '—'} | ${r.evidencia.replace(/\|/g, '/')} | ${r.estadoCorrespondencia} | ${r.decision.replace(/\|/g, '/')} |`);
}
md.push('');
md.push('Estados permitidos: CONFIRMADO, PROBABLE REQUIERE VALIDACIÓN, SIN CORRESPONDENCIA, DUPLICADO, NO APTO, LICENCIA PENDIENTE.');
md.push('');
writeFileSync(join(OUT, 'datos', 'matriz-correspondencia.md'), md.join('\n') + '\n');

console.log(JSON.stringify({ total: rows.length, resumen: summary }, null, 2));
