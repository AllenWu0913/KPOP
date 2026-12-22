'use strict';

const $ = id => document.getElementById(id);
const tones = ['#e85953','#ee8936','#dcab19','#53a65c','#1fa99c','#4487db','#9666cb','#dd629b'];
const names = ['Do','Re','Mi','Fa','Sol','La','Si','Do'];
const pitches = [60,62,64,65,67,69,71,72];
const shortcuts = 'AWSEDFTGYHUJK';
const phrases = {
  star: ['1155665','4433221','5544332','5544332','1155665','4433221'],
  tiger: ['1231','1231','345','345','565431','565431','151','151'],
  lamb: ['3212333','222355','32123333','22321'],
  bridge: ['5654345','234345','5654345','2531'],
  joy: ['33455432','1123322','33455432','1123211','2231','23431','23432','125','33455432','1123211']
};
const songs = [
  { id:'star', title:'小星星', bpm:102, rhythm:['1111112'] },
  { id:'tiger', title:'兩隻老虎', bpm:105, rhythm:['1111','1111','112','112','hhhh11','hhhh11','112','112'] },
  { id:'lamb', title:'瑪莉有隻小綿羊', bpm:108, rhythm:['dh11112','112112','dh111111','11114'] },
  { id:'bridge', title:'倫敦鐵橋', bpm:104, rhythm:['dh11112','112112','dh11112','2114'] },
  { id:'joy', title:'歡樂頌', bpm:118, rhythm:['11111111','1111dh2','11111111','1111dh2','1111','1hh11','1hh11','112','11111111','1111dh2'] }
];
const keys = new Map();
const pointers = new Map();
const holding = new Map();
const history = [];
let song = songs[0];
let phrase = 0, position = 0;
let free = false, playing = false, completed = false;
let speed = 1, timer, feedbackTimer, lastVolume = 68;
let audio, master, demoVoice, demoPitch;

function buildKeyboard() {
  for (let midi = 60; midi <= 72; midi++) {
    const index = pitches.indexOf(midi);
    const white = index >= 0;
    const shortcut = shortcuts[midi - 60];
    const button = document.createElement('button');
    button.className = 'key ' + (white ? 'white' : 'black');
    button.dataset.midi = midi;
    const name = white ? (midi === 72 ? '高音 Do' : names[index]) : '升 ' + names[pitches.indexOf(midi - 1)];
    button.setAttribute('aria-label', name + '，鍵盤 ' + shortcut);
    button.setAttribute('aria-keyshortcuts', shortcut);
    if (white) {
      button.style.setProperty('--tone', tones[index]);
      button.innerHTML = ball(index) + '<span class="syllable">' + names[index] + '</span>';
    } else {
      const boundary = pitches.indexOf(midi + 1);
      button.style.left = 'calc(' + boundary * 12.5 + '% - var(--black-width,7.35%) / 2)';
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
    $('keyboard').append(button);
    keys.set(midi, button);
  }
}

function ball(index) {
  return '<span class="ball' + (index === 7 ? ' high' : '') + '">' + (index % 7 + 1) + '</span>';
}

function noteElement(index) {
  const note = document.createElement('div');
  note.className = 'note';
  note.style.setProperty('--tone', tones[index]);
  note.innerHTML = ball(index) + '<span>' + names[index] + '</span>';
  note.setAttribute('aria-label', index === 7 ? '高音 Do' : names[index]);
  return note;
}

function ensureAudio() {
  if (!audio) {
    audio = new (window.AudioContext || window.webkitAudioContext)();
    master = audio.createGain();
    master.gain.value = Number($('volume').value) / 100;
    const limiter = audio.createDynamicsCompressor();
    master.connect(limiter).connect(audio.destination);
  }
  if (audio.state !== 'running') audio.resume();
}

// Each partial rings for a different length of time. Higher harmonics fade first.
function sound(midi) {
  ensureAudio();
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

function melody() { return phrases[song.id]; }
function target() { return Number(melody()[phrase][position]) - 1; }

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
  $('choose').setAttribute('aria-label', '選擇兒歌，目前是' + song.title);
  paper.classList.toggle('long-title', song.title.length > 5);
  $('playLabel').textContent = playing ? '停止' : '聽示範';
  $('play').classList.toggle('playing', playing);
  $('phrase').textContent = '第 ' + (phrase + 1) + ' / ' + melody().length + ' 句';
  const notes = [...melody()[phrase]].map((digit, index) => {
    const note = noteElement(Number(digit) - 1);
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
  stopDemo();
  song = nextSong;
  drawSong($('songArt'), song.id);
  [...$('songList').children].forEach((button, i) => button.setAttribute('aria-pressed', String(song === songs[i])));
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
  holding.set(source, {midi, stop:sound(midi)});
  paintKey(midi);
  dance(midi);
  if (free) return recordNote(midi);
  if (completed) jump(0);
  if (pitches[target()] !== midi) {
    render();
    keys.get(midi).classList.add('miss');
    $('hint').textContent = '再試試看，找找 ' + (target() + 1) + ' ' + names[target()] + '！';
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
  voice.stop();
  paintKey(voice.midi);
}

function stopAll() {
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
  if (!/^Key[A-Z]$/.test(event.code)) return;
  const index = shortcuts.indexOf(event.code.slice(3));
  if (index >= 0) {
    event.preventDefault();
    press(event.code, 60 + index);
  }
});
window.addEventListener('keyup', event => release(event.code));
window.addEventListener('blur', stopAll);
document.addEventListener('visibilitychange', () => { if (document.hidden) stopAll(); });
$('volume').addEventListener('input', event => setVolume(Number(event.target.value)));
$('mute').addEventListener('click', () => setVolume(Number($('volume').value) ? 0 : lastVolume));
$('play').addEventListener('click', () => {
  if (playing) {
    stopDemo();
    render();
    return;
  }
  if (completed) jump(0);
  playing = true;
  playNext();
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
  $('songs').showModal();
});
$('choose').addEventListener('click', () => { stopAll(); $('songs').showModal(); });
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
    render();
  });
}
for (const songChoice of songs) {
  const button = document.createElement('button');
  const icon = document.createElement('canvas');
  icon.width = icon.height = 100;
  drawSong(icon,songChoice.id);
  button.append(icon,songChoice.title);
  button.addEventListener('click', () => chooseSong(songChoice));
  $('songList').append(button);
}
for (const group of document.querySelectorAll('.binding')) {
  for (let i = 0; i < 3; i++) {
    const ring = document.createElement('span');
    ring.className = 'ring';
    group.append(ring);
  }
}
buildKeyboard();
chooseSong(song);
