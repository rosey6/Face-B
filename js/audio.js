/* Une petite boucle originale, jouée par le navigateur : guitare pincée, basse, percussions et craquements de vinyle.
   Aucun enregistrement : remplacer par une vraie sélection, avec les autorisations, pour un site en production. */
(() => {
  const bouton = document.querySelector('.son');
  const libelle = bouton.querySelector('[data-son]');
  let ac, sortie, minuteur, pas = 0, prochain = 0;
  const tempo = 104, croche = 60 / tempo / 2;
  const note = (n) => 440 * 2 ** ((n - 69) / 12);
  const accords = [[60, 64, 67, 72], [65, 69, 72, 77], [67, 71, 74, 79], [65, 69, 72, 77]];
  const motif = [0, 2, 1, 3, 2, 1, 3, 2];
  const cordes = new Map();

  function corde(freq) { // Karplus-Strong : une corde pincée
    if (cordes.has(freq)) return cordes.get(freq);
    const sr = ac.sampleRate, n = Math.round(sr / freq), tampon = ac.createBuffer(1, sr, sr), d = tampon.getChannelData(0);
    const ligne = Float32Array.from({ length: n }, () => Math.random() * 2 - 1);
    for (let i = 0; i < sr; i++) {
      const j = i % n;
      d[i] = ligne[j];
      ligne[j] = (ligne[j] + ligne[(j + 1) % n]) * .4965;
    }
    cordes.set(freq, tampon);
    return tampon;
  }
  function joue(tampon, t, volume) {
    const s = ac.createBufferSource(), g = ac.createGain();
    s.buffer = tampon; g.gain.value = volume;
    s.connect(g).connect(sortie); s.start(t);
  }
  function basse(freq, t) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = 'triangle'; o.frequency.value = freq;
    g.gain.setValueAtTime(.32, t); g.gain.exponentialRampToValueAtTime(.001, t + .42);
    o.connect(g).connect(sortie); o.start(t); o.stop(t + .45);
  }
  function bruit(duree, forme) {
    const b = ac.createBuffer(1, Math.ceil(ac.sampleRate * duree), ac.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = forme(i / d.length);
    return b;
  }
  let shaker, craque;

  function planifie() {
    while (prochain < ac.currentTime + .25) {
      const accord = accords[Math.floor(pas / 8) % accords.length], i = pas % 8;
      joue(corde(note(accord[motif[i]])), prochain, .22);
      if (i === 2 || i === 6) joue(corde(note(accord[(motif[i] + 1) % 4] + 12)), prochain + croche / 2, .09);
      if (i === 0 || i === 3 || i === 6) basse(note(accord[i === 3 ? 2 : 0] - 24), prochain);
      joue(shaker, prochain, i % 2 ? .12 : .05);
      pas++; prochain += croche;
    }
  }
  bouton.addEventListener('click', async () => {
    const actif = bouton.getAttribute('aria-pressed') !== 'true';
    if (!ac) {
      ac = new AudioContext();
      sortie = ac.createBiquadFilter(); sortie.type = 'lowpass'; sortie.frequency.value = 3200;
      const volume = ac.createGain(); volume.gain.value = .7;
      sortie.connect(volume).connect(ac.destination);
      shaker = bruit(.07, (p) => (Math.random() * 2 - 1) * (1 - p) ** 3 * .6);
      craque = ac.createBufferSource();
      craque.buffer = bruit(3, () => (Math.random() < .0004 ? (Math.random() * 2 - 1) * .7 : (Math.random() * 2 - 1) * .008));
      craque.loop = true; craque.connect(volume); craque.start();
    }
    bouton.setAttribute('aria-pressed', String(actif));
    libelle.textContent = actif ? 'Lever l’aiguille' : 'Poser l’aiguille';
    document.body.classList.toggle('joue', actif);
    if (actif) { await ac.resume(); prochain = ac.currentTime + .1; minuteur = setInterval(planifie, 60); planifie(); }
    else { clearInterval(minuteur); await ac.suspend(); }
  });
})();
