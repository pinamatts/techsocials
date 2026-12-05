/* TechSocials site editor store: lets the owner's desk change what the public site shows
   (posts, photos, menu, hours) without a developer.
   Sample mode keeps everything in this browser (IndexedDB, so photos fit). At launch this file is
   swapped for the same four calls backed by a real database, and the site and desk code stay unchanged. */
(function (w) {
  const DB = 'tsk-cms', ST = 'kv';
  let dbp;
  function db() {
    return dbp || (dbp = new Promise((res, rej) => {
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(ST);
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    }));
  }
  async function get(site, key, fallback) {
    try {
      const d = await db();
      return await new Promise(res => {
        const q = d.transaction(ST).objectStore(ST).get(site + ':' + key);
        q.onsuccess = () => res(q.result === undefined ? fallback : q.result);
        q.onerror = () => res(fallback);
      });
    } catch (e) { return fallback; }
  }
  async function set(site, key, val) {
    const d = await db();
    return new Promise((res, rej) => {
      const t = d.transaction(ST, 'readwrite');
      t.objectStore(ST).put(val, site + ':' + key);
      t.oncomplete = () => { try { localStorage.setItem('tsk-cms-ping', String(Date.now())); } catch (e) {} res(val); };
      t.onerror = () => rej(t.error);
    });
  }
  async function reset(site, keys) { for (const k of keys) await set(site, k, undefined); }
  // shrink a photo picked from the phone or computer to a JPEG data URL the store can hold
  async function photo(file, max, q) {
    max = max || 1600; q = q || 0.82;
    let bmp;
    try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch (e) { bmp = await createImageBitmap(file); }
    const s = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', q);
  }
  // the public page listens for this, so an edit on the desk tab shows up without a reload
  function onChange(fn) { addEventListener('storage', e => { if (e.key === 'tsk-cms-ping') fn(); }); }
  w.TSKCMS = { get, set, reset, photo, onChange };
})(window);
