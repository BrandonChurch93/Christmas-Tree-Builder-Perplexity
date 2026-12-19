// Christmas Tree Builder: how it's made. Three small jobs: the film's player, the rail's lit part, the sample controls.
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };

  // ---- The film. The file is fetched whole, once, and played from the loaded copy, so the position line can go to
  // any second on a host that serves no part of a file. Until it is whole the poster stands and a line says how much
  // has come. A press before then is kept and the film starts when it can.
  var player = $('player'), video = $('film'), go = $('go'), play = $('play'), pos = $('pos'), clock = $('clock'),
    load = $('load'), sound = $('sound');
  var ready = false, wanted = false, dragging = false, plain = false;
  var mb = function (n) { return (n / 1e6).toFixed(n < 1e7 ? 1 : 0); };
  var mmss = function (s) { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); };
  var say = function (t) { load.textContent = t; };
  var paint = function () {
    var d = video.duration || 0, t = video.currentTime || 0;
    if (!dragging) { pos.value = d ? Math.round((t / d) * 1000) : 0; }
    pos.style.setProperty('--f', String(pos.value / 1000));
    pos.setAttribute('aria-valuetext', mmss(t) + ' of ' + mmss(d));
    clock.textContent = mmss(t) + ' / ' + mmss(d);
  };
  var state = function () {
    var on = !video.paused && !video.ended;
    player.setAttribute('data-state', on ? 'playing' : 'paused');
    play.setAttribute('aria-label', on ? 'Pause the film' : 'Play the film');
    go.setAttribute('aria-label', on ? 'Pause the film' : 'Play the film');
    var a = play.querySelector('.i-play'), b = play.querySelector('.i-pause');
    if (on) { a.setAttribute('hidden', ''); b.removeAttribute('hidden'); } else { b.setAttribute('hidden', ''); a.removeAttribute('hidden'); }
  };
  var start = function () {
    var p = video.play();
    if (p && p.catch) { p.catch(function () { say('Press play to start the film.'); }); }
  };
  var press = function () {
    if (!ready) {
      wanted = !wanted;
      if (wanted) { player.setAttribute('data-wait', ''); } else { player.removeAttribute('data-wait'); }
      return;
    }
    if (video.paused || video.ended) { start(); } else { video.pause(); }
  };
  var use = function (src) {
    video.preload = 'auto';
    video.src = src;
    video.load();
    ready = true;
    play.disabled = false;
    pos.disabled = false;
    player.removeAttribute('data-wait');
    if (wanted) { start(); }
  };
  var fetchFilm = function () {
    var url = video.getAttribute('data-src');
    var known = Number(video.getAttribute('data-bytes')) || 0;
    if (!window.fetch || !window.Blob || !window.URL || !URL.createObjectURL) { use(url); say(''); return; }
    say('Loading the film.');
    fetch(url).then(function (res) {
      if (!res.ok) { throw new Error('answer ' + res.status); }
      var total = Number(res.headers.get('Content-Length')) || known;
      var kind = res.headers.get('Content-Type') || '';
      if (kind.indexOf('video/') !== 0) { kind = 'video/mp4'; }
      if (!res.body || !res.body.getReader) { return res.blob().then(function (b) { return new Blob([b], { type: kind }); }); }
      var reader = res.body.getReader(), parts = [], got = 0;
      var step = function () {
        return reader.read().then(function (r) {
          if (r.done) { return new Blob(parts, { type: kind }); }
          parts.push(r.value);
          got += r.value.length;
          say(total ? 'Loading the film: ' + mb(got) + ' of ' + mb(total) + ' MB' + (wanted ? '. It starts when it is whole.' : '')
            : 'Loading the film: ' + mb(got) + ' MB' + (wanted ? '. It starts when it is whole.' : ''));
          return step();
        });
      };
      return step();
    }).then(function (blob) {
      use(URL.createObjectURL(blob));
      say('');
    }).catch(function () {
      // The whole file could not be fetched this way: the film is handed to the browser as it is.
      use(url);
      say('');
    });
  };
  if (video) {
    go.addEventListener('click', press);
    play.addEventListener('click', press);
    video.addEventListener('play', state);
    video.addEventListener('pause', state);
    video.addEventListener('ended', state);
    video.addEventListener('timeupdate', paint);
    video.addEventListener('loadedmetadata', paint);
    video.addEventListener('durationchange', paint);
    video.addEventListener('error', function () {
      if (!ready) { return; }
      // A browser that will not play the loaded copy is handed the file itself, once.
      var url = video.getAttribute('data-src');
      if (!plain && video.src.indexOf('blob:') === 0) { plain = true; wanted = wanted || !video.paused; use(url); return; }
      say('The film could not be played in this browser.');
    });
    pos.addEventListener('input', function () {
      dragging = true;
      pos.style.setProperty('--f', String(pos.value / 1000));
      if (video.duration) { video.currentTime = (pos.value / 1000) * video.duration; }
    });
    pos.addEventListener('change', function () { dragging = false; paint(); });
    // By keyboard the line moves five seconds a press, and Home and End go to the film's ends.
    pos.addEventListener('keydown', function (e) {
      var d = video.duration, t;
      if (!d) { return; }
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { t = video.currentTime + 5; }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { t = video.currentTime - 5; }
      else if (e.key === 'Home') { t = 0; }
      else if (e.key === 'End') { t = d; }
      else { return; }
      e.preventDefault();
      video.currentTime = Math.max(0, Math.min(d, t));
      paint();
    });
    sound.addEventListener('click', function () {
      video.muted = !video.muted;
      sound.setAttribute('aria-pressed', String(!video.muted));
    });
    state();
    paint();
    fetchFilm();
  }

  // ---- The one way out: the button to the live app, under the film and again in the foot.
  // Until its address is filled in it is not shown.
  ['live', 'live2'].forEach(function (id) {
    var live = $(id);
    if (live && !/^https?:\/\//.test(live.getAttribute('href') || '')) { live.hidden = true; }
  });

  // ---- The rail: the part of the page under the eye is the lit one.
  var links = Array.prototype.slice.call(document.querySelectorAll('#rail a'));
  var parts = links.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); });
  var lit = -1;
  var light = function () {
    var line = window.innerHeight * 0.35, now = 0;
    parts.forEach(function (p, i) { if (p && p.getBoundingClientRect().top <= line) { now = i; } });
    if (now === lit) { return; }
    lit = now;
    links.forEach(function (a, i) {
      if (i === now) { a.classList.add('on'); a.setAttribute('aria-current', 'true'); } else { a.classList.remove('on'); a.removeAttribute('aria-current'); }
    });
    // In a row that goes on sideways, a lit link that is cut or out of sight brings the row to that end.
    var ul = links[now].parentNode.parentNode;
    if (ul.scrollWidth > ul.clientWidth + 1) {
      var li = links[now].parentNode, a = li.offsetLeft, b = a + li.offsetWidth;
      if (b > ul.scrollLeft + ul.clientWidth + 1) { ul.scrollLeft = ul.scrollWidth; }
      else if (a < ul.scrollLeft - 1) { ul.scrollLeft = 0; }
    }
  };
  var due = false;
  window.addEventListener('scroll', function () {
    if (due) { return; }
    due = true;
    window.requestAnimationFrame(function () { due = false; light(); });
  }, { passive: true });
  window.addEventListener('resize', light);
  light();
  // At phone size the rail is a row that can be moved sideways: an edge fades while the row goes on past it.
  var rail = $('rail'), row = rail ? rail.querySelector('ul') : null;
  var edges = function () {
    var l = row.scrollLeft > 2, r = row.scrollLeft + row.clientWidth < row.scrollWidth - 2;
    if (l) { rail.classList.add('more-l'); } else { rail.classList.remove('more-l'); }
    if (r) { rail.classList.add('more-r'); } else { rail.classList.remove('more-r'); }
  };
  if (row) {
    row.addEventListener('scroll', edges, { passive: true });
    window.addEventListener('resize', edges);
    edges();
  }

  // ---- The sample controls: one of a group is chosen, the slider moves. They change nothing else.
  Array.prototype.forEach.call(document.querySelectorAll('[data-one]'), function (group) {
    group.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('button') : null;
      if (!b || !group.contains(b)) { return; }
      Array.prototype.forEach.call(group.querySelectorAll('button'), function (x) { x.setAttribute('aria-pressed', String(x === b)); });
    });
  });
  var amount = $('amount');
  if (amount) {
    var set = function () { amount.style.setProperty('--f', String(amount.value / amount.max)); };
    amount.addEventListener('input', set);
    set();
  }
  var out = $('lights-out');
  if (out) { out.addEventListener('click', function () { out.setAttribute('aria-pressed', String(out.getAttribute('aria-pressed') !== 'true')); }); }
})();
