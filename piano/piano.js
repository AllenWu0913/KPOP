'use strict';

const $ = id => document.getElementById(id);
const noteCodes = 'gab12345678';
const tones = ['#148982','#396cbc','#7f4aaf','#e85953','#ee8936','#dcab19','#53a65c','#1fa99c','#4487db','#9666cb','#dd629b'];
const names = ['Sol','La','Si','Do','Re','Mi','Fa','Sol','La','Si','Do'];
const pitches = [55,57,59,60,62,64,65,67,69,71,72];
const shortcuts = new Map();
const keys = new Map();
const pointers = new Map();
const holding = new Map();
const history = [];
let song = kidsSongs[0];
let phrase = 0, position = 0;
let free = false, playing = false, completed = false;
let speed = 1, timer, feedbackTimer, lastVolume = 68;
let audio, master, demoVoice, demoPitch;
let pendingStart, audioTimer;

function buildKeyboard() {
  const notes = free ? [] : [...song.phrases.join('')].map(code => noteCodes.indexOf(code));
  const first = Math.min(noteCodes.indexOf('1'), ...notes);
  const last = Math.max(first + 7, ...notes);
  const count = last - first + 1;
  const keyboard = $('keyboard');
  keyboard.replaceChildren();
  keyboard.style.setProperty('--white-count',count);
  keys.clear();
  shortcuts.clear();
  for (let midi = pitches[first]; midi <= pitches[last]; midi++) {
    const index = pitches.indexOf(midi);
    const white = index >= 0;
    const base = white ? index : pitches.indexOf(midi - 1);
    const shortcut = (white ? 'ASDFGHJKL;' : 'WERTYUIOP')[base - first];
    shortcuts.set(shortcut === ';' ? 'Semicolon' : 'Key' + shortcut, midi);
    const button = document.createElement('button');
    button.className = 'key ' + (white ? 'white' : 'black');
    button.dataset.midi = midi;
    const name = (white ? '' : '升 ') + noteName(base);
    button.setAttribute('aria-label', name + '，鍵盤 ' + shortcut);
    button.setAttribute('aria-keyshortcuts', shortcut);
    if (white) {
      button.style.setProperty('--tone', tones[index]);
      button.innerHTML = ball(index) + '<span class="syllable">' + names[index] + '</span>';
    } else {
      button.style.left = (base - first + 1) / count * 100 + '%';
    }
    const label = document.createElement('span');
    label.className = 'shortcut';
    label.textContent = shortcut;
    button.append(label);
    button.addEventListener('click', event => {
      if (event.detail === 0) {
        press('assist', midi);
        release('assist');
      }
    });
    keyboard.append(button);
    keys.set(midi, button);
  }
}

function noteName(index) {
  const octave = pitches[index] < 60 ? '低音 ' : pitches[index] === 72 ? '高音 ' : '';
  return octave + names[index];
}

function noteNumber(index) {
  return (index + 4) % 7 + 1;
}

function ball(index) {
  const octave = pitches[index] < 60 ? ' low' : pitches[index] === 72 ? ' high' : '';
  return '<span class="ball' + octave + '">' + noteNumber(index) + '</span>';
}

function noteElement(index) {
  const note = document.createElement('div');
  note.className = 'note';
  note.style.setProperty('--tone', tones[index]);
  note.innerHTML = ball(index) + '<span>' + names[index] + '</span>';
  note.setAttribute('aria-label', noteName(index));
  return note;
}

function createAudio() {
  // Ask Safari to route the instrument as music playback.
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'playback';
  } catch { /* The default session also supports Web Audio. */ }
  audio = new (window.AudioContext || window.webkitAudioContext)();
  master = audio.createGain();
  master.gain.value = Number($('volume').value) / 100;
  const limiter = audio.createDynamicsCompressor();
  master.connect(limiter);
  limiter.connect(audio.destination);
  audio.onstatechange = () => {
    if (audio.state === 'running') startPendingSound();
    else if (playing) {
      stopDemo();
      render();
      showAudioRetry();
    }
  };
}

function closeAudio() {
  if (!audio) return;
  audio.onstatechange = null;
  if (audio.state !== 'closed') audio.close().catch(() => {});
  audio = master = null;
}

function showAudioRetry() {
  $('enableAudio').hidden = false;
  $('hint').hidden = true;
}

function cancelPendingSound() {
  clearTimeout(audioTimer);
  pendingStart = null;
}

function startPendingSound() {
  const start = pendingStart;
  cancelPendingSound();
  $('enableAudio').hidden = true;
  $('hint').hidden = false;
  if (start) start();
}

function resumeAudio() {
  if (!pendingStart || !audio) return;
  if (audio.state === 'running') return startPendingSound();
  // A touch may grant permission only on pointerup or touchend.
  audio.resume().catch(() => {});
}

function withAudio(start) {
  cancelPendingSound();
  pendingStart = start;
  try {
    if (!audio || audio.state === 'closed') createAudio();
  } catch {
    showAudioRetry();
    return;
  }
  if (audio.state !== 'running') audioTimer = setTimeout(showAudioRetry, 700);
  resumeAudio();
}

// Each partial rings for a different length of time. Higher harmonics fade first.
function sound(midi) {
  const now = audio.currentTime;
  const fundamental = 440 * 2 ** ((midi - 69) / 12);
  const output = audio.createGain();
  output.connect(master);
  const partials = [1,.42,.19,.095,.06,.035,.019,.009];
  const oscillators = partials.map((strength, i) => {
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    const n = i + 1;
    oscillator.frequency.value = fundamental * n * Math.sqrt(1 + .00018 * n * n);
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(.24 * strength, now + .006);
    gain.gain.exponentialRampToValueAtTime(.105 * strength, now + .14 / Math.sqrt(n));
    gain.gain.exponentialRampToValueAtTime(.00001, now + 4.9 / Math.sqrt(n));
    oscillator.connect(gain).connect(output);
    oscillator.start(now);
    oscillator.stop(now + 5);
    return oscillator;
  });
  return () => {
    const releaseAt = Math.max(now + .12, audio.currentTime);
    output.gain.setTargetAtTime(.0001, releaseAt, .06);
    for (const oscillator of oscillators) oscillator.stop(releaseAt + .48);
  };
}

function setVolume(value) {
  $('volume').value = value;
  $('volume').style.setProperty('--fill', value + '%');
  $('mute').setAttribute('aria-pressed', String(value === 0));
  $('mute').setAttribute('aria-label', value === 0 ? '開啟聲音' : '靜音');
  if (value > 0) lastVolume = value;
  if (master) master.gain.setTargetAtTime(value / 100, audio.currentTime, .015);
}

function melody() { return song.phrases; }
function target() { return noteCodes.indexOf(melody()[phrase][position]); }

function paintKey(midi) {
  const key = keys.get(midi);
  const down = midi === demoPitch || [...holding.values()].some(voice => voice.midi === midi);
  key.classList.toggle('down', down);
}

function render() {
  clearTimeout(feedbackTimer);
  for (const [midi, key] of keys) {
    key.classList.toggle('next', !free && !completed && midi === pitches[target()]);
    key.classList.remove('miss');
  }
  $('practice').setAttribute('aria-pressed', String(!free));
  $('free').setAttribute('aria-pressed', String(free));
  const paper = document.querySelector('.paper');
  paper.classList.toggle('free', free);
  paper.querySelector('.free-panel').hidden = !free;
  if (free) {
    $('hint').textContent = '按下琴鍵，彈出你的旋律！';
    return;
  }
  $('title').textContent = song.title;
  $('choose').setAttribute('aria-label', '選歌，目前是' + song.title);
  paper.classList.toggle('long-title', song.title.length > 5);
  $('playLabel').textContent = playing ? '停止' : '聽示範';
  $('play').classList.toggle('playing', playing);
  $('phrase').textContent = '第 ' + (phrase + 1) + ' / ' + melody().length + ' 句';
  const notes = [...melody()[phrase]].map((code, index) => {
    const note = noteElement(noteCodes.indexOf(code));
    if (index < position || completed) note.classList.add('past');
    else if (index === position) note.classList.add('current');
    return note;
  });
  $('notes').replaceChildren(...notes);
  [...$('segments').children].forEach((button, index) => {
    button.classList.toggle('done', index < phrase || completed);
    button.setAttribute('aria-current', String(index === phrase));
  });
  $('hint').textContent = completed ? '彈完了！按 ↻ 可以再彈一次' :
    playing ? '聽一聽，看看亮起的琴鍵' : '跟著亮起的琴鍵彈一彈';
}

function chooseSong(nextSong) {
  stopAll();
  song = nextSong;
  buildKeyboard();
  drawSong($('songArt'), song.id);
  const choices = melody().map((_, i) => {
    const button = document.createElement('button');
    button.setAttribute('aria-label', '第 ' + (i + 1) + ' 句');
    button.addEventListener('click', () => jump(i));
    return button;
  });
  $('segments').replaceChildren(...choices);
  jump(0);
}

function jump(index) {
  cancelPendingSound();
  stopDemo();
  phrase = index;
  completed = false;
  position = 0;
  render();
}

function advance() {
  if (position + 1 < melody()[phrase].length) position++;
  else if (phrase + 1 < melody().length) {
    position = 0;
    phrase++;
  } else return false;
  return true;
}

function dance(midi) {
  const character = midi < 66 ? $('fox') : $('bird');
  character.classList.remove('bop');
  void character.offsetWidth;
  character.classList.add('bop');
}

function playNext() {
  const midi = pitches[target()];
  demoPitch = midi;
  demoVoice = sound(midi);
  dance(midi);
  paintKey(midi);
  render();
  const rhythm = song.rhythm[phrase % song.rhythm.length][position];
  const beats = rhythm === 'h' ? .5 : rhythm === 'd' ? 1.5 : Number(rhythm);
  const duration = 60000 / (song.bpm * speed) * beats;
  timer = setTimeout(() => {
    silenceDemo();
    timer = setTimeout(() => {
      if (advance()) playNext();
      else jump(0);
    }, duration * .16);
  }, duration * .84);
}

function silenceDemo() {
  if (!demoVoice) return;
  demoVoice();
  demoVoice = null;
  const midi = demoPitch;
  demoPitch = null;
  paintKey(midi);
}

function stopDemo() {
  clearTimeout(timer);
  silenceDemo();
  playing = false;
}

function recordNote(midi) {
  const index = pitches.indexOf(midi);
  let note;
  if (index >= 0) note = noteElement(index);
  else {
    note = noteElement(pitches.indexOf(midi - 1));
    note.style.setProperty('--tone','#514c48');
    note.firstChild.textContent = '♯' + note.firstChild.textContent;
    note.setAttribute('aria-label', '升 ' + note.lastChild.textContent);
    note.lastChild.textContent += '♯';
  }
  history.push(note);
  if (history.length > 8) history.shift();
  $('melody').replaceChildren(...history);
  $('freeHint').hidden = true;
  $('erase').hidden = false;
}

function press(source, midi) {
  if (holding.has(source)) return;
  if (playing) {
    stopDemo();
    render();
  }
  const voice = {midi};
  holding.set(source, voice);
  paintKey(midi);
  withAudio(() => {
    // Include other fingers resting on the keys when audio first starts.
    for (const held of holding.values()) {
      if (held.stop) continue;
      held.stop = sound(held.midi);
      playNote(held.midi);
    }
    if (holding.get(source) !== voice) {
      // A quick tap can finish before the browser starts its audio clock.
      const releaseNote = sound(midi);
      releaseNote();
      playNote(midi);
    }
  });
}

function playNote(midi) {
  dance(midi);
  if (free) return recordNote(midi);
  if (completed) jump(0);
  if (pitches[target()] !== midi) {
    render();
    keys.get(midi).classList.add('miss');
    $('hint').textContent = '再試試看，找找 ' + noteNumber(target()) + ' ' + noteName(target()) + '！';
    feedbackTimer = setTimeout(render, 1350);
    return;
  }
  completed = !advance();
  render();
  if (completed) {
    $('wellDone').textContent = '你彈完了《' + song.title + '》的 ' + melody().length + ' 句旋律！';
    $('finish').showModal();
  }
}

function release(source) {
  const voice = holding.get(source);
  if (!voice) return;
  holding.delete(source);
  voice.stop?.();
  paintKey(voice.midi);
}

function stopAll() {
  cancelPendingSound();
  if (playing) {
    stopDemo();
    render();
  }
  for (const source of holding.keys()) release(source);
  pointers.clear();
}

function slide(event) {
  const key = document.elementFromPoint(event.clientX,event.clientY)?.closest('.key');
  const midi = key ? Number(key.dataset.midi) : null;
  if (pointers.get(event.pointerId) === midi) return;
  release(event.pointerId);
  pointers.set(event.pointerId,midi);
  if (key) press(event.pointerId,midi);
}

$('keyboard').addEventListener('pointerdown', event => {
  if (event.button !== 0 || !event.target.closest('.key')) return;
  event.preventDefault();
  $('keyboard').setPointerCapture(event.pointerId);
  slide(event);
});
$('keyboard').addEventListener('pointermove', event => {
  if (pointers.has(event.pointerId)) slide(event);
});
$('keyboard').addEventListener('pointerup', resumeAudio);
$('keyboard').addEventListener('touchend', resumeAudio, {passive:true});
for (const type of ['pointerup','pointercancel','lostpointercapture']) {
  $('keyboard').addEventListener(type, event => {
    pointers.delete(event.pointerId);
    release(event.pointerId);
  });
}
$('keyboard').addEventListener('contextmenu', event => event.preventDefault());
window.addEventListener('keydown', event => {
  if (event.repeat || event.ctrlKey || event.altKey || event.metaKey || document.querySelector('dialog[open]')) return;
  if (event.code === 'Escape') stopAll();
  const midi = shortcuts.get(event.code);
  if (midi !== undefined) {
    event.preventDefault();
    press(event.code, midi);
  }
});
window.addEventListener('keyup', event => release(event.code));
window.addEventListener('blur', stopAll);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    stopAll();
    closeAudio();
  }
});
$('enableAudio').addEventListener('click', () => {
  const retry = pendingStart;
  stopAll();
  closeAudio();
  withAudio(retry || (() => {
    const releaseNote = sound(60);
    releaseNote();
  }));
});
$('volume').addEventListener('input', event => setVolume(Number(event.target.value)));
$('mute').addEventListener('click', () => setVolume(Number($('volume').value) ? 0 : lastVolume));
$('play').addEventListener('click', () => {
  if (playing) {
    stopDemo();
    render();
    return;
  }
  if (completed) jump(0);
  withAudio(() => {
    playing = true;
    playNext();
  });
});
$('tempo').addEventListener('click', () => {
  speed = speed === 1 ? .75 : speed === .75 ? .5 : 1;
  $('tempo').textContent = speed + '×';
  $('tempo').setAttribute('aria-label', '示範速度 ' + speed + ' 倍，按一下切換');
});
$('restart').addEventListener('click', () => jump(0));
$('again').addEventListener('click', () => jump(0));
$('another').addEventListener('click', event => {
  event.preventDefault();
  $('finish').close();
  openSongBook();
});
$('choose').addEventListener('click', openSongBook);
$('help').addEventListener('click', () => { stopAll(); $('guide').showModal(); });
$('erase').addEventListener('click', () => {
  history.length = 0;
  $('melody').replaceChildren();
  $('freeHint').hidden = false;
  $('erase').hidden = true;
});
for (const id of ['free','practice']) {
  $(id).addEventListener('click', () => {
    stopAll();
    free = id === 'free';
    buildKeyboard();
    render();
  });
}

function openSongBook() {
  stopAll();
  showCategory(popSongs.includes(song) ? popSongs : kidsSongs);
  $('songs').showModal();
}

function showCategory(list) {
  $('pop').setAttribute('aria-pressed', String(list === popSongs));
  $('kids').setAttribute('aria-pressed', String(list === kidsSongs));
  const choices = list.map(choice => {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-pressed', String(choice === song));
    const icon = document.createElement('canvas');
    icon.width = icon.height = 100;
    icon.setAttribute('aria-hidden', 'true');
    drawSong(icon,choice.id);
    const label = document.createElement('span');
    label.textContent = choice.title;
    if (choice.artist) {
      const artist = document.createElement('small');
      artist.textContent = choice.artist;
      label.append(artist);
    }
    button.append(icon,label);
    button.addEventListener('click', () => {
      chooseSong(choice);
      $('songs').close();
    });
    return button;
  });
  $('songList').replaceChildren(...choices);
  $('songList').scrollTop = 0;
}
$('pop').addEventListener('click', () => showCategory(popSongs));
$('kids').addEventListener('click', () => showCategory(kidsSongs));
for (const group of document.querySelectorAll('.binding')) {
  for (let i = 0; i < 3; i++) {
    const ring = document.createElement('span');
    ring.className = 'ring';
    group.append(ring);
  }
}
chooseSong(song);
