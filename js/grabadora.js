// Grabaciones de prueba: se guardan solo en este dispositivo (IndexedDB) y nunca se envían a ningún servidor.

const BD = 'violingo-grabaciones';
const ALMACEN = 'grabaciones';

function abrir() {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) return reject(new Error('Sin IndexedDB'));
    const pet = indexedDB.open(BD, 1);
    pet.onupgradeneeded = () => pet.result.createObjectStore(ALMACEN);
    pet.onsuccess = () => resolve(pet.result);
    pet.onerror = () => reject(pet.error);
  });
}

async function operar(modo, fn) {
  const bd = await abrir();
  return new Promise((resolve, reject) => {
    const tx = bd.transaction(ALMACEN, modo);
    const pet = fn(tx.objectStore(ALMACEN));
    tx.oncomplete = () => resolve(pet?.result);
    tx.onerror = () => reject(tx.error);
  });
}

export function guardarGrabacion(clave, blob) {
  return operar('readwrite', (s) => s.put(blob, clave));
}

export function leerGrabacion(clave) {
  return operar('readonly', (s) => s.get(clave)).catch(() => null);
}

export function borrarGrabacion(clave) {
  return operar('readwrite', (s) => s.delete(clave)).catch(() => null);
}

export function puedeGrabar() {
  return !!(navigator.mediaDevices?.getUserMedia && window.MediaRecorder);
}

let grabadora = null;
let trozos = [];
let inicio = 0;

export async function empezarGrabacion() {
  const flujo = await navigator.mediaDevices.getUserMedia({ audio: true });
  trozos = [];
  grabadora = new MediaRecorder(flujo);
  grabadora.ondataavailable = (e) => { if (e.data.size) trozos.push(e.data); };
  grabadora.start();
  inicio = Date.now();
}

export function grabando() {
  return !!grabadora && grabadora.state === 'recording';
}

export function pararGrabacion() {
  return new Promise((resolve) => {
    if (!grabadora) return resolve(null);
    const g = grabadora;
    g.onstop = () => {
      g.stream.getTracks().forEach((t) => t.stop());
      const blob = new Blob(trozos, { type: g.mimeType || 'audio/webm' });
      grabadora = null;
      resolve({ blob, segundos: Math.round((Date.now() - inicio) / 1000) });
    };
    g.stop();
  });
}
