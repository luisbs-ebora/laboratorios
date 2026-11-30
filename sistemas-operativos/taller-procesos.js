// taller-procesos.js — Taller del Tema 2 «Procesos en el Administrador de tareas» (SO monopuesto, UD2, RA1 c).
// Solo lo de las secciones 1 y 2 del tema: Administrador de tareas (Procesos, Rendimiento, Detalles), PID, estado
// «En ejecución» / «Suspendido», subprocesos, prioridad base y Establecer prioridad, tasklist, Get-Process, start /low,
// ps y su columna STAT, y los estados del modelo teórico. Una tanda distinta por semilla.
import { azar } from './taller-archivos.js';

const barajar = (r, l) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = r.n(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// Lo que gasta el equipo «a propósito»: el que ocupa el procesador y el que se come la memoria
const CULPABLES_CPU = [
  { app: 'Conversor de vídeo', exe: 'conversor.exe', hace: 'está convirtiendo un vídeo de las vacaciones a otro formato' },
  { app: 'Compresor de archivos', exe: 'compresor.exe', hace: 'está comprimiendo una carpeta enorme de fotos' },
  { app: 'Renderizador 3D', exe: 'render3d.exe', hace: 'está generando la imagen de un modelo en 3D' },
  { app: 'Exportador de música', exe: 'exportador.exe', hace: 'está exportando una lista de canciones a otro formato' },
];
const CULPABLES_RAM = [
  { app: 'Editor de fotos', exe: 'editorfotos.exe' },
  { app: 'Máquina de juegos', exe: 'juegos.exe' },
  { app: 'Editor de vídeo', exe: 'editorvideo.exe' },
];
// Procesos normales de un Windows 11 (nombre en Procesos, ejecutable en Detalles)
const BASE = [
  { app: 'Explorador de Windows', exe: 'explorer.exe', tipo: 'app', sub: [52, 96], mem: [80, 160] },
  { app: 'Microsoft Word', exe: 'WINWORD.EXE', tipo: 'app', sub: [30, 88], mem: [140, 260] },
  { app: 'Bloc de notas', exe: 'notepad.exe', tipo: 'app', sub: [6, 12], mem: [12, 30] },
  { app: 'Símbolo del sistema', exe: 'cmd.exe', tipo: 'app', sub: [1, 3], mem: [4, 9] },
  { app: 'Administrador de tareas', exe: 'Taskmgr.exe', tipo: 'app', sub: [18, 28], mem: [30, 60], prioridad: 'Alta' },
  { app: 'Antimalware Service Executable', exe: 'MsMpEng.exe', tipo: 'fondo', sub: [44, 92], mem: [120, 220] },
  { app: 'Microsoft OneDrive', exe: 'OneDrive.exe', tipo: 'fondo', sub: [25, 45], mem: [40, 90] },
  { app: 'Host de servicio', exe: 'svchost.exe', tipo: 'fondo', sub: [8, 20], mem: [10, 40] },
];
const SUSPENDIBLES = [
  { app: 'Calculadora', exe: 'CalculatorApp.exe', sub: [14, 22], mem: [20, 40] },
  { app: 'Fotos', exe: 'Photos.exe', sub: [20, 34], mem: [50, 110] },
  { app: 'Configuración', exe: 'SystemSettings.exe', sub: [16, 26], mem: [30, 60] },
];
const PERSONAS = ['Lucía', 'Hugo', 'Martina', 'Daniel', 'Paula', 'Álvaro', 'Noa', 'Iker'];
export const PRIORIDADES = ['Tiempo real', 'Alta', 'Por encima de lo normal', 'Normal', 'Por debajo de lo normal', 'Baja'];

// Estados del modelo teórico (sección 1, apartado 2)
export const ESTADOS = ['Nuevo', 'Listo', 'En ejecución', 'Bloqueado', 'Terminado'];
const SITUACIONES = [
  ['Un juego está calculando ahora mismo la posición de los personajes.', 'En ejecución', 'El procesador está ejecutando sus instrucciones en este instante.'],
  ['Un navegador espera a que llegue una página de Internet.', 'Bloqueado', 'Espera algo que no es el procesador (datos de la red): aunque el procesador esté libre, no puede seguir.'],
  ['Un antivirus tiene todo preparado para analizar, pero el procesador está ocupado con otro proceso.', 'Listo', 'Solo le falta el procesador: espera su turno en la cola de listos.'],
  ['Has cerrado el Paint y el sistema ha liberado su memoria.', 'Terminado', 'Ha acabado: el sistema libera su memoria y borra su ficha (PCB).'],
  ['Un programa espera a que pulses «Aceptar».', 'Bloqueado', 'Espera al usuario, no al procesador.'],
  ['Acabas de hacer doble clic en un programa y el sistema está preparando su ficha y su memoria.', 'Nuevo', 'Se está creando: el sistema prepara su PCB y su memoria.'],
  ['Un proceso estaba bloqueado esperando al disco y el disco termina. ¿A qué estado pasa?', 'Listo', 'Un proceso bloqueado nunca pasa directamente a ejecución: vuelve a la cola de listos y espera su turno.'],
  ['A un proceso en ejecución se le acaba su turno (el quantum). ¿A qué estado pasa?', 'Listo', 'Transición «Expira el turno»: vuelve a la cola de listos.'],
  ['Un procesador de textos pide al sistema que escriba el fichero en el disco. ¿A qué estado pasa?', 'Bloqueado', 'Pide algo lento (escribir en el disco): pasa de ejecución a bloqueado.'],
];
// La columna STAT de ps en Linux (sección 1, apartado 5.1)
const LINUX = [['firefox', 'S'], ['bash', 'S'], ['gzip', 'R'], ['cp', 'D'], ['sleep', 'S'], ['python3', 'R'], ['vim', 'T'], ['defunct', 'Z'], ['sshd', 'S'], ['make', 'R']];
export const OPCIONES_STAT = [['ejec', 'En ejecución o listo'], ['bloq', 'Bloqueado'], ['parado', 'Parado por el usuario'], ['term', 'Terminado (zombi)']];
const STAT = { R: ['ejec', 'R: en ejecución o en la cola para ejecutarse'], S: ['bloq', 'S: durmiendo, espera un evento'], D: ['bloq', 'D: espera de entrada/salida'], T: ['parado', 'T: detenido, por ejemplo con Ctrl + Z'], Z: ['term', 'Z: zombi, ha terminado pero su «padre» aún no ha recogido su resultado'] };

export const OPCIONES_SUSPENDIDO = [
  ['congelada', 'Es una app que no estás usando y Windows la ha «congelado» para ahorrar recursos'],
  ['bloqueado', 'Es el estado «bloqueado» del modelo: espera al disco'],
  ['colgada', 'El programa se ha colgado y hay que cerrarlo'],
  ['terminada', 'El proceso ya ha terminado, pero sigue en la lista'],
];
export const OPCIONES_EJECUCION = [
  ['vivo', 'No: quiere decir que el proceso está vivo y funcionando, no que use el procesador en ese instante'],
  ['cpu', 'Sí: está usando el procesador justo ahora'],
  ['listo', 'Sí: es el estado «listo» del modelo teórico'],
];
export const OPCIONES_ORDEN_PS = [['Get-Process', 'Get-Process'], ['tasklist', 'tasklist'], ['ps', 'ps'], ['start /low', 'start /low']];
export const OPCIONES_START = [['start /low notepad', 'start /low notepad'], ['start /high notepad', 'start /high notepad'], ['notepad /low', 'notepad /low'], ['nice -n 10 notepad', 'nice -n 10 notepad']];

export function crearTanda(semilla) {
  const r = azar(semilla);
  const usados = new Set(), pid = () => { let p; do p = 4 * r.n(250, 5200); while (usados.has(p)); usados.add(p); return p; };
  const entre = ([a, b]) => r.n(a, b);
  const cpu = r.de(CULPABLES_CPU), ram = r.de(CULPABLES_RAM), persona = r.de(PERSONAS);
  const nChrome = r.n(3, 6);
  const suspendidos = barajar(r, SUSPENDIBLES).slice(0, r.n(1, 2));
  // Prioridad distinta de Normal: Taskmgr (Alta, como en Windows) y una más al azar
  const raro = r.de(['OneDrive.exe', 'svchost.exe', 'MsMpEng.exe']), prioRaro = r.de(['Por debajo de lo normal', 'Baja', 'Por encima de lo normal']);

  const filas = [];   // una fila por proceso (como en Detalles)
  const add = (o, extra = {}) => filas.push({ app: o.app, exe: o.exe, tipo: o.tipo || 'app', pid: pid(), estado: 'En ejecución', sub: entre(o.sub), mem: entre(o.mem), cpu: 0, disco: 0, prioridad: o.prioridad || (o.exe === raro ? prioRaro : 'Normal'), ...extra });
  for (let i = 0; i < nChrome; i++) add({ app: 'Google Chrome', exe: 'chrome.exe', sub: i === 0 ? [36, 84] : [12, 22], mem: i === 0 ? [180, 320] : [60, 150] });
  BASE.forEach(o => add(o));
  suspendidos.forEach(o => add({ ...o, tipo: 'app' }, { estado: 'Suspendido' }));
  add({ ...cpu, tipo: 'app', sub: [16, 24], mem: [150, 260] }, { cpuAlta: true });
  add({ ...ram, tipo: 'app', sub: [20, 32], mem: [2400, 3800] }, { ramAlta: true });
  // CPU: el culpable se lleva casi todo; el resto, poco
  for (const f of filas) f.cpu = f.cpuAlta ? r.n(78, 92) : (f.estado === 'Suspendido' ? 0 : r.n(0, 25) / 10);
  for (const f of filas) f.disco = f.estado === 'Suspendido' ? 0 : r.n(0, 4) / 10;
  // El proceso con más subprocesos es siempre único
  const masSub = filas.reduce((a, b) => (b.sub > a.sub ? b : a));
  filas.filter(f => f !== masSub && f.sub === masSub.sub).forEach(f => { f.sub -= 1; });

  const totalProcesos = r.n(140, 230), totalSub = r.n(1900, 3100);
  const preguntaPid = r.de(filas.filter(f => f.exe !== 'chrome.exe' && f.estado === 'En ejecución'));
  const preguntaPrio = r.de([filas.find(f => f.exe === raro), filas.find(f => f.exe === 'Taskmgr.exe'), r.de(filas.filter(f => f.prioridad === 'Normal'))]);
  const suspendido = suspendidos[0];
  const enEjecucion = r.de(filas.filter(f => f.estado === 'En ejecución' && !f.cpuAlta && f.exe !== 'chrome.exe'));
  enEjecucion.cpu = r.n(0, 3) / 10;   // vivo, pero casi sin usar el procesador
  const tl = barajar(r, filas.filter(f => f.exe !== 'chrome.exe')).slice(0, 6);
  const tlPregunta = r.de(tl);
  const situaciones = barajar(r, SITUACIONES).slice(0, 3);
  const ps = barajar(r, LINUX).slice(0, 5).map(([comm, s], i) => ({ pid: 900 + i * r.n(37, 160) + r.n(0, 30), stat: s + r.de(['', 's', 's+', '+']), comm, letra: s })).sort((a, b) => a.pid - b.pid);
  // dos procesos de ps por los que preguntar, con estados distintos si se puede
  const psPreg = [];
  for (const p of barajar(r, ps)) if (psPreg.length < 2 && !psPreg.some(q => STAT[q.letra][0] === STAT[p.letra][0])) psPreg.push(p);
  while (psPreg.length < 2) psPreg.push(ps.find(p => !psPreg.includes(p)));

  return {
    semilla, persona, cpu, ram, nChrome, filas: barajar(r, filas), totalProcesos, totalSub, usoCpu: Math.min(99, filas.reduce((s, f) => s + f.cpu, 0) | 0),
    preguntaPid, preguntaPrio, masSub, suspendido, enEjecucion, tl, tlPregunta, situaciones, ps, psPreg,
  };
}

const n = t => String(t ?? '').trim().replace(/\s+/g, '');
export function corregir(t, resp) {
  const lista = [
    { id: 'cpu', ok: resp.cpu === t.cpu.app, correcta: t.cpu.app,
      porque: `En Procesos, la columna CPU: «${t.cpu.app}» está por encima del 75 % (${t.cpu.hace}). Los demás apenas usan el procesador.` },
    { id: 'ram', ok: resp.ram === t.ram.app, correcta: t.ram.app,
      porque: `En Procesos, la columna Memoria: «${t.ram.app}» usa más de 2 GB; ningún otro pasa de unos cientos de MB.` },
    { id: 'prio', ok: ['Baja', 'Por debajo de lo normal'].includes(resp.prio), correcta: 'Baja (o Por debajo de lo normal)',
      porque: `Con menos prioridad, el planificador le da el procesador a los demás cuando lo necesitan y «${t.cpu.app}» sigue con lo que sobra. Se hace en Detalles → clic derecho en ${t.cpu.exe} → Establecer prioridad. Tiempo real es justo lo contrario: le quitaría el procesador a todo lo demás, incluido el ratón.` },
    { id: 'pid', ok: n(resp.pid) === String(t.preguntaPid.pid), correcta: String(t.preguntaPid.pid),
      porque: `En Detalles, la columna PID de ${t.preguntaPid.exe}. El PID es el número que identifica al proceso y no se repite mientras existe.` },
    { id: 'programas', ok: n(resp.programas) === '1', correcta: '1',
      porque: 'Todas las filas son del mismo programa, chrome.exe: un programa es el fichero del disco.' },
    { id: 'procesos', ok: n(resp.procesos) === String(t.nChrome), correcta: String(t.nChrome),
      porque: `Hay ${t.nChrome} filas de chrome.exe en Detalles, cada una con su PID: ${t.nChrome} procesos del mismo programa (los navegadores separan las pestañas en procesos distintos).` },
    { id: 'hilos', ok: resp.hilos === t.masSub.exe, correcta: t.masSub.exe,
      porque: `La columna Subprocesos (hilos) de Detalles: ${t.masSub.exe} tiene ${t.masSub.sub}, más que ningún otro.` },
    { id: 'prioridad', ok: resp.prioridad === t.preguntaPrio.prioridad, correcta: t.preguntaPrio.prioridad,
      porque: `La columna Prioridad base de ${t.preguntaPrio.exe} dice «${t.preguntaPrio.prioridad}». La mayoría de procesos están en Normal.` },
    { id: 'suspendido', ok: resp.suspendido === 'congelada', correcta: OPCIONES_SUSPENDIDO[0][1],
      porque: '«Suspendido» es un estado propio de Windows para las apps que no estás usando y que se congelan para ahorrar recursos. Los estados del modelo teórico (listo, bloqueado…) no se muestran tal cual.' },
    { id: 'ejecucion', ok: resp.ejecucion === 'vivo', correcta: OPCIONES_EJECUCION[0][1],
      porque: `${t.enEjecucion.exe} marca «En ejecución» y su CPU está casi a 0: en el Administrador de tareas quiere decir «vivo y funcionando», no que esté usando el procesador en ese instante.` },
    { id: 'total', ok: n(resp.total) === String(t.totalProcesos), correcta: String(t.totalProcesos),
      porque: 'En Rendimiento → CPU, abajo, aparecen el número total de Procesos y de Subprocesos del equipo.' },
    { id: 'tasklist', ok: n(resp.tasklist) === String(t.tlPregunta.pid), correcta: String(t.tlPregunta.pid),
      porque: `En la salida de tasklist, la columna PID de ${t.tlPregunta.exe}. Es el mismo número que en Detalles: es el mismo proceso.` },
    { id: 'powershell', ok: resp.powershell === 'Get-Process', correcta: 'Get-Process',
      porque: 'En PowerShell, Get-Process muestra los procesos con su Id (el PID) y el tiempo de CPU. tasklist es la de CMD y ps la de Linux.' },
    { id: 'start', ok: resp.start === 'start /low notepad', correcta: 'start /low notepad',
      porque: 'start /low notepad abre el Bloc de notas con prioridad Baja. nice es la orden de Linux.' },
    ...t.psPreg.map((p, i) => ({ id: 'ps' + i, ok: resp['ps' + i] === STAT[p.letra][0], correcta: OPCIONES_STAT.find(o => o[0] === STAT[p.letra][0])[1],
      porque: `La primera letra de STAT de ${p.comm} es ${STAT[p.letra][1]}.` })),
    ...t.situaciones.map((s, i) => ({ id: 'est' + i, ok: resp['est' + i] === s[1], correcta: s[1], porque: s[2] })),
  ];
  return { lista, aciertos: lista.filter(x => x.ok).length, total: lista.length };
}
export function solucion(t) {
  return { cpu: t.cpu.app, ram: t.ram.app, prio: 'Baja', pid: String(t.preguntaPid.pid), programas: '1', procesos: String(t.nChrome), hilos: t.masSub.exe, prioridad: t.preguntaPrio.prioridad,
    suspendido: 'congelada', ejecucion: 'vivo', total: String(t.totalProcesos), tasklist: String(t.tlPregunta.pid), powershell: 'Get-Process', start: 'start /low notepad',
    ...Object.fromEntries(t.psPreg.map((p, i) => ['ps' + i, STAT[p.letra][0]])), ...Object.fromEntries(t.situaciones.map((s, i) => ['est' + i, s[1]])) };
}
