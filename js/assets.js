/* downloads every file once; the loader shows real byte progress */
window.Assets = (() => {
  const files = {}, add = (p, size) => files[p] = { size, got: 0 };
  /* GEN:BEGIN — sizes are generated, do not edit by hand: npm run gen-assets */
  add('assets/audio/i-bass.m4a', 3149199);
  add('assets/audio/i-drums.m4a', 3675522);
  add('assets/audio/i-gtr.m4a', 3415610);
  add('assets/audio/i-keys.m4a', 3563281);
  add('assets/audio/i-other.m4a', 3675221);
  add('assets/audio/i-perc.m4a', 3556497);
  add('assets/audio/i-vox.m4a', 3501176);
  add('assets/audio/i-winds.m4a', 3197834);
  add('assets/audio/u-bass.m4a', 3776204);
  add('assets/audio/u-drums.m4a', 4311641);
  add('assets/audio/u-gtr.m4a', 3738084);
  add('assets/audio/u-keys.m4a', 4230210);
  add('assets/audio/u-other.m4a', 4273850);
  add('assets/audio/u-perc.m4a', 3972347);
  add('assets/audio/u-piano.m4a', 3448488);
  add('assets/audio/u-vox.m4a', 4113398);
  add('assets/audio/u-winds.m4a', 4177015);
  add('assets/gel/c0-0.webp', 5196);
  add('assets/gel/c0-1.webp', 5096);
  add('assets/gel/c0-2.webp', 6556);
  add('assets/gel/c0-3.webp', 4982);
  add('assets/gel/c0-4.webp', 5976);
  add('assets/gel/c1-0.webp', 16356);
  add('assets/gel/c1-1.webp', 14218);
  add('assets/gel/c1-2.webp', 11098);
  add('assets/gel/c1-3.webp', 10386);
  add('assets/gel/c1-4.webp', 9576);
  add('assets/gel/c2-0.webp', 6108);
  add('assets/gel/c2-1.webp', 6428);
  add('assets/gel/c2-2.webp', 6036);
  add('assets/gel/c2-3.webp', 5962);
  add('assets/gel/c2-4.webp', 6440);
  add('assets/gel/c3-0.webp', 8918);
  add('assets/gel/c3-1.webp', 8186);
  add('assets/gel/c3-2.webp', 7266);
  add('assets/gel/c3-3.webp', 7488);
  add('assets/gel/c3-4.webp', 8010);
  add('assets/gel/c4-0.webp', 10040);
  add('assets/gel/c4-1.webp', 8282);
  add('assets/gel/c4-2.webp', 8534);
  add('assets/gel/c4-3.webp', 10116);
  add('assets/gel/c4-4.webp', 10438);
  add('assets/gel/c5-0.webp', 9812);
  add('assets/gel/c5-1.webp', 9774);
  add('assets/gel/c5-2.webp', 7840);
  add('assets/gel/c5-3.webp', 10364);
  add('assets/gel/c5-4.webp', 6322);
  add('assets/gel/c6-0.webp', 7276);
  add('assets/gel/c6-1.webp', 8510);
  add('assets/gel/c6-2.webp', 6974);
  add('assets/gel/c6-3.webp', 7966);
  add('assets/gel/c6-4.webp', 6830);
  add('assets/gel/c7-0.webp', 8672);
  add('assets/gel/c7-1.webp', 8652);
  add('assets/gel/c7-2.webp', 8300);
  add('assets/gel/c7-3.webp', 7968);
  add('assets/gel/c7-4.webp', 15292);
  add('assets/gel/c8-0.webp', 10206);
  add('assets/gel/c8-1.webp', 16746);
  add('assets/gel/c8-2.webp', 22806);
  add('assets/gel/c8-3.webp', 11706);
  add('assets/gel/c8-4.webp', 13758);
  add('assets/gel/c9-0.webp', 14428);
  add('assets/gel/c9-1.webp', 14118);
  add('assets/gel/c9-2.webp', 16056);
  add('assets/gel/c9-3.webp', 14888);
  add('assets/gel/c9-4.webp', 13792);
  add('assets/let-i.png', 5797);
  add('assets/let-u.png', 7195);
  add('assets/logo-i.png', 4962);
  add('assets/logo-u.png', 6446);
  add('assets/moth-dark.png', 136135);
  add('assets/moth-light.png', 116721);
  /* GEN:END */
  async function once(p) {
    const f = files[p], r = await fetch(p);
    if (!r.ok) throw new Error(r.status + ' ' + p);
    f.got = 0;
    if (!r.body) return r.blob();
    const rd = r.body.getReader(), parts = [];
    for (;;) {
      const { done, value } = await rd.read();
      if (done) break;
      parts.push(value); f.got += value.length;
    }
    return new Blob(parts, { type: r.headers.get('Content-Type') || '' });
  }
  function get(p) {
    const f = files[p] || add(p, 1);
    return f.job || (f.job = once(p).catch(() => once(p)).catch(() => once(p))
      .then(b => { f.done = true; f.url = URL.createObjectURL(b); return b; })
      .catch(e => { f.job = null; f.got = 0; f.failed = true; throw e; }));
  }
  /* a few files at a time: phones choke on 70 parallel requests */
  function all() {
    const q = Object.keys(files).filter(p => !files[p].done);
    q.forEach(p => files[p].failed = false);
    const next = () => q.length && get(q.shift()).catch(() => {}).then(next);
    for (let i = 0; i < 6; i++) next();
  }
  function state() {
    let t = 0, g = 0, ready = true, failed = false;
    for (const f of Object.values(files)) {
      t += f.size; g += f.done ? f.size : Math.min(f.got, f.size);
      ready = ready && !!f.done; failed = failed || !!f.failed;
    }
    return { p: ready ? 1 : Math.min(g / t, .99), ready, failed };
  }
  return { get, all, state, url: p => files[p] && files[p].url };
})();
