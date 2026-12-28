// --- STATE ---
let allSongs = [];
let filteredSongs = [];
let currentIndex = 0;
let playedOrder = [];
let shuffleEnabled = false;
let guessMode = false;
let guessHidden = false;
let sampleTimer = null;
let randomSampleEnabled = false;
let loopAudio = false;
let autoplay = false;
let ignoreMissing = true;
let learnedSet = new Set();
let searchFilter = null; // { cat, val, label } chosen from the dropdown
let ddItems = [];        // flat list of dropdown suggestions
let ddSel = -1;
let matched = [];        // playlist positions matching the search, ascending
let playlistPage = 0;
let searchTimer = null;
let removedStack = [];   // arrays of { song, index } for undo (one array per removal)
let answerMap = new Map(); // amqSongId -> Set of normalized accepted answers (all annIds)
let titlePool = [];        // { kind: "anime" | "alt", text, norm } for answer suggestions
let ansItems = [];
let ansSel = -1;
let ansTimer = null;
let advanceTimer = null;
let tabTitle = "";
let answerNames = new Map(); // amqSongId -> display names of every possible answer
let dbSongs = [];            // optional main database (names only), used for answers, never for the playlist
let fieldCache = new WeakMap(); // rebuilt with the answer index, since the alternative names come from it
const LS_KEY_SETTINGS = "amqPlayerSettings";
const LS_KEY_VOLUME = "amqPlayerVolume";
const CATEGORY_NAMES = ["Standard", "Chanting", "Character", "Instrumental"];
let categoryOn = new Set(CATEGORY_NAMES); // all on = no category filtering
const SONG_TYPE_KNOWN = ["Opening", "Ending", "Insert"];
const SONG_TYPE_NAMES = SONG_TYPE_KNOWN;
let songTypeOn = new Set(SONG_TYPE_NAMES); // all on = no song type filtering
const ANIME_TYPE_KNOWN = ["TV", "Movie", "OVA", "ONA", "Special"];
const ANIME_TYPE_NAMES = ANIME_TYPE_KNOWN.concat("Other"); // Other = no type, or any type that is not listed
let animeTypeOn = new Set(ANIME_TYPE_NAMES); // all on = no anime type filtering
const genreState = new Map(); // value -> "inc" | "exc"
const tagState = new Map();
const facetLists = { genre: [], tag: [] }; // [{ name, count }] read from the loaded files
let sources = [];           // loaded file names, one per file (playlist tabs); null = removed playlist
let songSource = new Map(); // song object -> index in sources
let activeTab = -1;         // -1 = every loaded file combined
let resolvedThisPlay = false; // only the first result of a song play counts in the stats
let playStamped = false;      // "last played" is stamped once per song play
let prevPlayedTs = 0;         // the last play BEFORE the current one, which is what the stats line shows

const fileInput = document.getElementById("fileInput");
const serverSelect = document.getElementById("serverSelect");
const qualitySelect = document.getElementById("qualitySelect");
const titlePref = document.getElementById("titlePref");
const videoSizeSelect = document.getElementById("videoSizeSelect");
const suggestionSizeSelect = document.getElementById("suggestionSizeSelect");
const autoplayToggle = document.getElementById("autoplayToggle");
const loopToggle = document.getElementById("loopToggle");
const randomSampleToggle = document.getElementById("randomSampleToggle");
const sampleDurationInput = document.getElementById("sampleDuration");
const sampleModeRadios = document.querySelectorAll("input[name='sampleMode']");
const guessModeToggle = document.getElementById("guessModeToggle");
const shuffleToggle = document.getElementById("shuffleToggle");
const ignoreMissingToggle = document.getElementById("ignoreMissingToggle");
const autoNextToggle = document.getElementById("autoNextToggle");
const autoSkipWrongToggle = document.getElementById("autoSkipWrongToggle");
const revealInput = document.getElementById("revealSeconds");
// kept between 0.5 and 5 seconds
const revealSeconds = () => Math.min(5, Math.max(0.5, Number(revealInput.value) || 1.5));
const autoPickToggle = document.getElementById("autoPickToggle");
const hideTabToggle = document.getElementById("hideTabToggle");
const autoFocusToggle = document.getElementById("autoFocusToggle");
const fuzzyToggle = document.getElementById("fuzzyToggle");
const otherAnswersEl = document.getElementById("otherAnswers");
const rebroadcastSelect = document.getElementById("rebroadcastSelect");
const dubSelect = document.getElementById("dubSelect");
const playModeSelect = document.getElementById("playModeSelect");
const minDiffInput = document.getElementById("minDiff");
const maxDiffInput = document.getElementById("maxDiff");
const songTypeBox = document.getElementById("songTypeBox");
const resetLearnedBtn = document.getElementById("resetLearned");
const downloadLearnedBtn = document.getElementById("downloadLearned");
const downloadToLearnBtn = document.getElementById("downloadToLearn");
const exportLearnedBtn = document.getElementById("exportLearned");
const importLearnedFile = document.getElementById("importLearnedFile");
const themeToggle = document.getElementById("themeToggle");

const playPauseBtn = document.getElementById("playPauseBtn");
const prevBtn = document.getElementById("prevBtn");
const nextBtn = document.getElementById("nextBtn");
const learnedBtn = document.getElementById("learnedBtn");
const unlearnBtn = document.getElementById("unlearnBtn");
const songCounter = document.getElementById("songCounter");
const videoPlayer = document.getElementById("videoPlayer");
const audioPlayer = document.getElementById("audioPlayer");
const mediaWrapper = document.getElementById("mediaWrapper");
const guessOverlay = document.getElementById("guessOverlay");
const songInfo = document.getElementById("songInfo");
const titleLine1 = document.getElementById("titleLine1");
const titleLine2 = document.getElementById("titleLine2");
const songNameEl = document.getElementById("songName");
const songArtistEl = document.getElementById("songArtist");
const songComposerEl = document.getElementById("songComposer");
const songArrangerEl = document.getElementById("songArranger");
const songDifficultyEl = document.getElementById("songDifficulty");
const songVintageEl = document.getElementById("songVintage");
const songTypeEl = document.getElementById("songType");
const songCategoryEl = document.getElementById("songCategoryInfo");
const animeTypeEl = document.getElementById("animeTypeInfo");
const genresEl = document.getElementById("genresInfo");
const tagsEl = document.getElementById("tagsInfo");
const genresRow = document.getElementById("genresRow");
const tagsRow = document.getElementById("tagsRow");
const learnedBadge = document.getElementById("learnedBadge");

const searchInput = document.getElementById("searchInput");
const searchDropdown = document.getElementById("searchDropdown");
const searchWrap = document.getElementById("searchWrap");
const searchChip = document.getElementById("searchChip");
const playlistEl = document.getElementById("playlist");
const playlistMeta = document.getElementById("playlistMeta");
const pageSizeSelect = document.getElementById("pageSizeSelect");
const pgFirst = document.getElementById("pgFirst");
const pgPrev = document.getElementById("pgPrev");
const pgNext = document.getElementById("pgNext");
const pgLast = document.getElementById("pgLast");
const pgInput = document.getElementById("pgInput");
const pgTotal = document.getElementById("pgTotal");
const guessBtn = document.getElementById("guessBtn");
const plTitlesToggle = document.getElementById("plTitlesToggle");
const undoRemoveBtn = document.getElementById("undoRemove");
const downloadCurrentBtn = document.getElementById("downloadCurrent");
const removedInfo = document.getElementById("removedInfo");

const answerInput = document.getElementById("answerInput");
const answerSubmit = document.getElementById("answerSubmit");
const answerDropdown = document.getElementById("answerDropdown");
const answerWrap = document.getElementById("answerWrap");
const answerFeedback = document.getElementById("answerFeedback");
const dbFileInput = document.getElementById("dbFileInput");
const dbInfo = document.getElementById("dbInfo");
const dbClearBtn = document.getElementById("dbClear");
const playlistTabs = document.getElementById("playlistTabs");
const diffReset = document.getElementById("diffReset");
const diffInfo = document.getElementById("diffInfo");
const seasonMinS = document.getElementById("seasonMinS");
const seasonMinY = document.getElementById("seasonMinY");
const seasonMaxS = document.getElementById("seasonMaxS");
const seasonMaxY = document.getElementById("seasonMaxY");
const seasonReset = document.getElementById("seasonReset");
const seasonInfo = document.getElementById("seasonInfo");
const categoryBox = document.getElementById("categoryBox");
const animeTypeBox = document.getElementById("animeTypeBox");
const genreBox = document.getElementById("genreBox");
const tagBox = document.getElementById("tagBox");
const genreSearch = document.getElementById("genreSearch");
const tagSearch = document.getElementById("tagSearch");
const genreMode = document.getElementById("genreMode");
const tagMode = document.getElementById("tagMode");
const genreReset = document.getElementById("genreReset");
const tagReset = document.getElementById("tagReset");
const newPerDayInput = document.getElementById("newPerDay");
const newOrderSelect = document.getElementById("newOrder");
const statsLine = document.getElementById("statsLine");

// --- UTIL ---
function saveSettings() {
  try { localStorage.setItem("amqNewPerDay", newPerDayInput.value); } catch (e) {}
  const settings = {
    server: serverSelect.value,
    quality: qualitySelect.value,
    titlePref: titlePref.value,
    videoSize: videoSizeSelect.value,
    suggestionSize: suggestionSizeSelect.value,
    autoplay: autoplayToggle.checked,
    loopAudio: loopToggle.checked,
    randomSample: randomSampleToggle.checked,
    sampleDuration: Number(sampleDurationInput.value) || 20,
    sampleMode: Array.from(sampleModeRadios).find(r => r.checked)?.value || "off",
    guessMode: guessModeToggle.checked,
    shuffle: shuffleToggle.checked,
    ignoreMissing: ignoreMissingToggle.checked,
    autoNext: autoNextToggle.checked,
    autoSkipWrong: autoSkipWrongToggle.checked,
    revealSeconds: revealSeconds(),
    autoPick: autoPickToggle.checked,
    hideTab: hideTabToggle.checked,
    autoFocus: autoFocusToggle.checked,
    fuzzy: fuzzyToggle.checked,
    rebroadcast: rebroadcastSelect.value,
    dub: dubSelect.value,
    playMode: playModeSelect.value,
    minDiff: Number(minDiffInput.value) || 0,
    maxDiff: Number(maxDiffInput.value) || 100,
    songTypes: Array.from(songTypeOn),
    categories: Array.from(categoryOn),
    animeTypes: Array.from(animeTypeOn),
    genreMode: genreMode.value,
    tagMode: tagMode.value,
    pageSize: pageSizeSelect.value,
    theme: document.body.classList.contains("light") ? "light" : "dark"
  };
  localStorage.setItem(LS_KEY_SETTINGS, JSON.stringify(settings));
}

function loadSettings() {
  const raw = localStorage.getItem(LS_KEY_SETTINGS);
  if (!raw) return;
  try {
    const s = JSON.parse(raw);
    if (s.server) serverSelect.value = s.server;
    if (s.quality) qualitySelect.value = s.quality;
    if (s.titlePref) titlePref.value = s.titlePref;
    if (s.videoSize) videoSizeSelect.value = s.videoSize;
    if (!videoSizeSelect.value) videoSizeSelect.value = "40vh";
    if (s.suggestionSize) suggestionSizeSelect.value = s.suggestionSize;
    if (!suggestionSizeSelect.value) suggestionSizeSelect.value = "m";
    autoplayToggle.checked = !!s.autoplay;
    loopToggle.checked = !!s.loopAudio;
    randomSampleToggle.checked = !!s.randomSample;
    if (typeof s.sampleDuration === "number") sampleDurationInput.value = s.sampleDuration;
    if (s.sampleMode) {
      sampleModeRadios.forEach(r => r.checked = (r.value === s.sampleMode));
    }
    guessModeToggle.checked = !!s.guessMode;
    shuffleToggle.checked = !!s.shuffle;
    ignoreMissingToggle.checked = s.ignoreMissing !== false;
    autoNextToggle.checked = !!s.autoNext;
    autoSkipWrongToggle.checked = !!s.autoSkipWrong;
    if (typeof s.revealSeconds === "number") revealInput.value = s.revealSeconds;
    autoPickToggle.checked = !!s.autoPick;
    hideTabToggle.checked = s.hideTab !== false;
    autoFocusToggle.checked = !!s.autoFocus;
    fuzzyToggle.checked = !!s.fuzzy;
    if (s.rebroadcast) rebroadcastSelect.value = s.rebroadcast;
    if (s.dub) dubSelect.value = s.dub;
    if (s.playMode) playModeSelect.value = s.playMode;
    if (typeof s.minDiff === "number") minDiffInput.value = s.minDiff;
    if (typeof s.maxDiff === "number") maxDiffInput.value = s.maxDiff;
    if (Array.isArray(s.songTypes)) {
      songTypeOn = new Set(s.songTypes.filter(c => SONG_TYPE_NAMES.includes(c)));
    } else { // saved with the old checkboxes
      songTypeOn = new Set();
      if (s.typeOpening !== false) songTypeOn.add("Opening");
      if (s.typeEnding !== false) songTypeOn.add("Ending");
      if (s.typeInsert !== false) songTypeOn.add("Insert");
    }
    if (Array.isArray(s.categories)) categoryOn = new Set(s.categories.filter(c => CATEGORY_NAMES.includes(c)));
    if (Array.isArray(s.animeTypes)) {
      animeTypeOn = new Set(s.animeTypes.filter(c => ANIME_TYPE_NAMES.includes(c)));
      // saved before "Other" existed with all five types on: everything was shown, so Other stays on too
      if (ANIME_TYPE_KNOWN.every(n => animeTypeOn.has(n))) animeTypeOn.add("Other");
    }
    if (s.genreMode) genreMode.value = s.genreMode;
    if (s.tagMode) tagMode.value = s.tagMode;
    if (s.pageSize) pageSizeSelect.value = s.pageSize;
    if (s.theme === "light") {
      document.body.classList.remove("dark");
      document.body.classList.add("light");
    }
  } catch (e) {}
}

function saveVolumeState() {
  const vol = {
    videoVolume: videoPlayer.volume,
    videoMuted: videoPlayer.muted,
    audioVolume: audioPlayer.volume,
    audioMuted: audioPlayer.muted
  };
  localStorage.setItem(LS_KEY_VOLUME, JSON.stringify(vol));
}

function loadVolumeState() {
  const raw = localStorage.getItem(LS_KEY_VOLUME);
  if (!raw) return;
  try {
    const v = JSON.parse(raw);
    if (typeof v.videoVolume === "number") videoPlayer.volume = v.videoVolume;
    if (typeof v.videoMuted === "boolean") videoPlayer.muted = v.videoMuted;
    if (typeof v.audioVolume === "number") audioPlayer.volume = v.audioVolume;
    if (typeof v.audioMuted === "boolean") audioPlayer.muted = v.audioMuted;
  } catch (e) {}
}



// Only the first result of a song play counts: a wrong try then a right one stays a miss
// Songs from an AMQ results export only have a stand-in id ("ann:…"). They can be learned (and have stats) once the
// main database, or a regular song file, tells which amqSongId they are.
const exportSongs = new WeakSet(); // song objects converted from an AMQ export
function isTrackable(song) {
  const id = song ? song.amqSongId : null;
  return id != null && !String(id).startsWith("ann:");
}
const UNMATCHED_NOTE = "This song is not matched to the main database yet, so it cannot be learned. Load the main database.";

function badgeText(song) {
  if (!isTrackable(song)) return "Not matched";
  return learnedSet.has(song.amqSongId) ? "Learned" : "To learn";
}

// annSongId -> amqSongId, from the main database and from any regular song file that has both ids
function buildAnnMap() {
  const m = new Map();
  const add = x => {
    if (x && x.annSongId != null && x.amqSongId != null && !String(x.amqSongId).startsWith("ann:")) m.set(x.annSongId, x.amqSongId);
  };
  dbSongs.forEach(add);
  allSongs.forEach(x => { if (!exportSongs.has(x)) add(x); }); // export songs must not vouch for themselves
  return m;
}

// Give the export songs their real amqSongId when it can be found, otherwise the stand-in. Returns true if an id changed.
function resolveExportIds() {
  const m = buildAnnMap();
  let changed = false;
  allSongs.forEach(song => {
    if (!exportSongs.has(song) || song.annSongId == null) return;
    const real = m.get(song.annSongId);
    const id = real != null ? real : "ann:" + song.annSongId;
    if (song.amqSongId !== id) { song.amqSongId = id; changed = true; }
  });
  return changed;
}

// --- SPACED REVIEW ---
// step 0 = missed (due now), 1..8 = come back after that many days; learned from step 3
const LS_KEY_SRS = "amqPlayerSrs";
const GAPS = [0, 1, 3, 7, 16, 35, 90, 180, 365];
const NOTE_MAX = 100; // notes are quick memos
let srs = {};
const today = () => { const d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5); };
const studying = () => playModeSelect.value === "study";
// Study today sets its own order, so Shuffle is greyed out there (its setting is kept for the other modes)
function syncShuffleToggle() {
  shuffleToggle.disabled = studying();
  shuffleToggle.parentElement.style.opacity = studying() ? 0.45 : "";
  shuffleToggle.parentElement.title = studying() ? "Study today sets its own order" : "Play the songs in random order";
}
function syncLearned() { learnedSet = new Set(Object.keys(srs).filter(k => srs[k].L).map(k => isNaN(k) ? k : Number(k))); }
function saveSrs() { try { localStorage.setItem(LS_KEY_SRS, JSON.stringify(srs)); } catch (e) {} syncLearned(); }
// Days until the next review: the step's gap, shorter or longer depending on the guess rate
// r = the last answers, oldest first ("1" right, "0" wrong), so early mistakes stop counting against a song
const RECENT = 5;
function gapFor(b, r = "") {
  const tries = r.length;
  let factor = 1;
  if (tries >= 4) { // too few answers say little
    const rate = [...r].filter(x => x === "1").length / tries;
    factor = rate < 0.5 ? 0.5 : rate < 0.75 ? 0.75 : rate < 0.9 ? 1 : 1.3;
  }
  return b ? Math.max(1, Math.round(GAPS[b] * factor)) : 0;
}
function setStep(id, b) {
  const old = srs[id] || { f: today(), L: 0, c: 0, w: 0 };
  srs[id] = { ...old, f: old.f ?? today(), b, d: today() + gapFor(b, old.r) };
}
// Last day each song was heard, so "learned" can require a week without it
const LS_KEY_HEARD = "amqPlayerHeard";
let heard = {}, prevHeard;
try {
  heard = JSON.parse(localStorage.getItem(LS_KEY_HEARD)) || {};
} catch (e) {}
// Exact time each song was last played, for the "last seen" text
const LS_KEY_SEEN = "amqPlayerSeenAt";
let seenAt = {}, prevSeen, stampedId;
try { seenAt = JSON.parse(localStorage.getItem(LS_KEY_SEEN)) || {}; } catch (e) {}
function stampPlayed() {
  const song = getCurrentSong();
  if (playStamped || !song) return;
  playStamped = true;
  prevHeard = heard[song.amqSongId];
  heard[song.amqSongId] = today();
  stampedId = song.amqSongId;
  prevSeen = seenAt[stampedId];
  seenAt[stampedId] = Date.now();
  try {
    localStorage.setItem(LS_KEY_HEARD, JSON.stringify(heard));
    localStorage.setItem(LS_KEY_SEEN, JSON.stringify(seenAt));
  } catch (e) {}
}
function loadSrs() {
  try { srs = JSON.parse(localStorage.getItem(LS_KEY_SRS)) || {}; } catch (e) { srs = {}; }
  syncLearned();
}
function recordResult(song, ok) {
  if (!song || resolvedThisPlay || !isTrackable(song)) return;
  if (!studying()) { // free mode: a right answer marks it learned (not after a reveal), misses change nothing
    if (ok && !(guessMode && !guessHidden) && !srs[song.amqSongId]?.L) markLearned();
    return;
  }
  if (!guessMode) return;
  resolvedThisPlay = true;
  const id = song.amqSongId, e = srs[id]?.d != null ? srs[id] : undefined; // a mark alone is not a schedule
  const last = playStamped ? prevHeard : heard[id];
  const weekGap = last != null && today() - last >= 7;
  const r = ((srs[id]?.r || "") + (ok ? "1" : "0")).slice(-RECENT);
  // x = the highest step reached before a miss, so relearning doesn't start over from the bottom
  const x = Math.max(srs[id]?.x || 0, ok ? 0 : e?.b || 0);
  if (!ok) {
    const slip = !!srs[id]?.L && !srs[id].s && !srs[id].p; // first miss on a learned song: it stays learned for now (not a provisional one)
    setStep(id, 0);
    if (slip) srs[id].s = 1;
    else { srs[id].L = 0; delete srs[id].s; }
    delete srs[id].p;
    srs[id].w++;
    srs[id].r = r;
    if (x) srs[id].x = x;
    if (studying()) { // ask again a few songs later
      playedOrder.splice(Math.min(currentIndex + 7, playedOrder.length), 0, playedOrder[currentIndex]);
      playlistDirty = true;
      updateSongCounter();
    }
  } else {
    const retry = !!e?.s && e.b === 0; // right after a slip: check again in 3 days
    if (e?.s && e.b > 0 && e.d <= today()) delete e.s; // passed that check: slip forgiven
    const rescheduled = !retry && (!e || e.d <= today());
    if (retry) Object.assign(srs[id], { b: 2, d: today() + 3 });
    else if (!e) setStep(id, 4);                               // right on first sight: already known, check in about two weeks
    else if (e.d <= today()) { // only due songs move up
      // passing a delayed check after a miss: back to 3 steps under where it was (not on the same-day retry, step 0)
      const back = e.b > 0 && e.x ? e.x - 3 : 0;
      setStep(id, Math.min(Math.max(e.b + 1, back), GAPS.length - 1));
      if (e.b > 0) delete srs[id].x;
    }
    srs[id].c++;
    srs[id].r = r;
    // Right on the very first answer, and not heard in the past week: learned, but provisional until the next review
    if (!e && srs[id].c + srs[id].w === 1 && (last == null || weekGap)) { srs[id].L = 1; srs[id].p = 1; }
    else if (e?.d <= today() || weekGap) delete srs[id].p; // confirmed
    if (rescheduled) srs[id].d = today() + gapFor(srs[id].b, r); // count this answer too
    if (weekGap) srs[id].L = 1;
  }
  srs[song.amqSongId].t = today(); // studied today, for the export
  saveSrs();
  refreshLearnedUI();
}
function refreshLearnedUI() {
  const song = getCurrentSong();
  if (!song) return;
  learnedBadge.textContent = badgeText(song);
  refreshActiveRowTag();
  renderStats();
}
function nextReviewText(song) {
  const e = srs[song.amqSongId];
  if (!e || e.d == null) return "New song";
  const n = e.d - today();
  return n <= 0 ? "Due for review" : n === 1 ? "Next review tomorrow" : `Next review in ${n} days`;
}
// When the song was seen before the current play: { text, exact }
function lastSeen(id) {
  const playing = playStamped && stampedId === id;
  const ts = playing ? prevSeen : seenAt[id];
  if (ts) return { text: "last played " + timeAgo(ts), exact: new Date(ts).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "medium" }) };
  return { text: "never played", exact: "" };
}
let seenEl = null, seenId = null, seenExactShown = false;
function updateLastSeen() {
  if (!seenEl || !seenEl.isConnected) return;
  const { text, exact } = lastSeen(seenId);
  seenEl.textContent = seenExactShown && exact ? "last played " + exact : text;
  seenEl.title = exact;
}
function renderStats() {
  const song = getCurrentSong();
  statsLine.textContent = "";
  if (!song || !isTrackable(song) || (guessMode && guessHidden)) return; // shown once revealed
  if (seenId !== song.amqSongId) seenExactShown = false;
  seenId = song.amqSongId;
  seenEl = document.createElement("span");
  seenEl.addEventListener("click", () => { seenExactShown = !seenExactShown; updateLastSeen(); }); // touch screens have no hover
  if (!studying()) { // free mode shows only when the song was last played
    statsLine.append(seenEl);
    updateLastSeen();
    return;
  }
  const e = srs[song.amqSongId];
  let text = nextReviewText(song);
  const tries = e ? e.c + e.w : 0;
  if (tries) {
    const rate = Math.round(10000 * e.c / tries) / 100; // up to 2 decimals
    text = `${e.c}/${tries} (${rate}%), ${text.toLowerCase()}`;
  }
  statsLine.append(text + ", ", seenEl);
  if (e?.r?.length >= 4 && [...e.r].filter(x => x === "1").length / e.r.length < 0.5) statsLine.append(". Troublesome: give it extra work");
  updateLastSeen();
}
// Today's session: due reviews (shuffled), then new songs in the chosen order, spread across anime.
// New songs are paused while the review backlog is more than four days' worth of them.
function buildSession(list) {
  const t = today();
  const perDay = Math.max(0, Math.min(500, Math.floor(Number(newPerDayInput.value)) || 0));
  const tracked = list.filter(isTrackable);
  const due = tracked.filter(s => srs[s.amqSongId] && srs[s.amqSongId].d <= t);
  shuffleArray(due);
  const started = Object.values(srs).filter(e => e.f === t).length;
  const room = due.length > perDay * 4 ? 0 : Math.max(0, perDay - started);
  const order = newOrderSelect.value;
  const unseen = tracked.filter(s => srs[s.amqSongId]?.d == null);
  if (order === "random") shuffleArray(unseen);
  else if (order === "hard") unseen.sort((a, b) => (a.songDifficulty ?? 101) - (b.songDifficulty ?? 101)); // no value goes last
  else unseen.sort((a, b) => (b.songDifficulty || 0) - (a.songDifficulty || 0));
  // One new song per anime per day, so one answer doesn't give away the next. Songs from an anime already
  // seen today only fill the places that no other anime can.
  const animeKey = x => x.annId ?? "song:" + x.amqSongId;
  const usedToday = new Set(tracked.filter(x => srs[x.amqSongId]?.f === t).map(animeKey));
  const reviewing = new Set(due.map(animeKey));
  const taken = new Set([...usedToday, ...reviewing]);
  const fresh = [], spare = [];
  const take = (x, key) => { taken.add(key); usedToday.add(key); fresh.push(x); };
  // A few places (3 of 25) go to anime that have a review today: big anime nearly always have one, and would never get new songs
  const reserved = Math.min(room, Math.ceil(perDay / 10));
  for (const x of unseen) {
    if (fresh.length >= reserved) break;
    const key = animeKey(x);
    if (reviewing.has(key) && !usedToday.has(key)) take(x, key);
  }
  const picked = new Set(fresh);
  for (const x of unseen) {
    if (fresh.length >= room) break;
    if (picked.has(x)) continue;
    const key = animeKey(x);
    if (taken.has(key)) spare.push(x);
    else take(x, key);
  }
  fresh.push(...spare.slice(0, room - fresh.length));
  document.getElementById("sessionInfo").textContent =
    `Today: ${due.length} reviews, ${fresh.length} new songs.` + (due.length + fresh.length ? "" : " You're done for today.");
  return due.concat(fresh);
}








function newShuffleOrder() {
  const a = filteredSongs.map((_, i) => i);
  shuffleArray(a);
  return a;
}

function queueLength() {
  return playedOrder.length;
}

// "5 minutes ago", "last week", "last year" ...
function timeAgo(ts) {
  const sec = Math.max(0, (Date.now() - ts) / 1000);
  const plural = (n, unit) => `${n} ${unit}${n === 1 ? "" : "s"} ago`;
  if (sec < 5) return "just now";
  if (sec < 60) return plural(Math.floor(sec), "second");
  const min = sec / 60;
  if (min < 60) return plural(Math.floor(min), "minute");
  const hr = min / 60;
  if (hr < 24) return plural(Math.floor(hr), "hour");
  const day = hr / 24;
  if (day < 7) return plural(Math.floor(day), "day");
  if (day < 14) return "last week";
  if (day < 30) return plural(Math.floor(day / 7), "week");
  if (day < 60) return "last month";
  if (day < 365) return plural(Math.floor(day / 30), "month");
  if (day < 730) return "last year";
  return plural(Math.floor(day / 365), "year");
}



function buildMediaUrl(song) {
  const server = serverSelect.value;
  const q = qualitySelect.value;
  const HQ = song.HQ;
  const MQ = song.MQ;
  const AU = song.audio;

  function pickPreferred() {
    if (q === "HQ") {
      if (HQ) return HQ;
      if (MQ) return MQ;
      if (AU) return AU;
    } else if (q === "MQ") {
      if (MQ) return MQ;
      if (HQ) return HQ;
      if (AU) return AU;
    } else {
      if (AU) return AU;
      if (MQ) return MQ;
      if (HQ) return HQ;
    }
    return null;
  }

  const file = pickPreferred();
  if (!file) return null;
  return server.replace(/\/$/, "") + "/" + file;
}

function esc(str) {
  return String(str == null ? "" : str).replace(/[&<>"']/g, c => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
  ));
}

// --- NORMALIZATION (AMQ SEARCH_CHARACTER_REPLACEMENT_MAP) ---
// Punctuation that AMQ's search treats as a space
const PUNCT_AS_SPACE = /[★☆\/*=+·♥∽・〜†♪→␣:;~\-?,.!_#]/g;

const AMQ_CHAR_MAP = { "ø": "o", "φ": "o", "æ": "a", "ß": "b", "²": "", "³": "", "×": "x", "@": "a" };

// Letters normalized (accents, AMQ character map) but punctuation and spaces left as they are
function normChars(str) {
  return String(str == null ? "" : str)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")      // accents: ō ü é ñ ā … -> o u e n a
    .replace(/[’‘ʼˈ`´]/g, "'")            // apostrophe variants are all the same '
    .replace(/[øφæß²³×@]/g, c => AMQ_CHAR_MAP[c]); // AMQ map: ø Φ -> o, æ -> a, ß -> b, ² ³ removed, × -> x, @ -> a
}

function norm(str) {
  const base = normChars(str).trim();
  const spaced = base.replace(PUNCT_AS_SPACE, " ").replace(/\s+/g, " ").trim();
  return spaced || base; // a title made only of punctuation keeps its characters
}

// Display key: keeps apostrophes, so "Dropkick'" and "Dropkick" stay two different titles
function textKey(str) {
  return String(str == null ? "" : str).trim().toLowerCase();
}

// --- MATCHING (AMQ ANIME_REGEX_REPLACE_RULES) ---
const AMQ_RULES = [
  ["ou", "(ou|ō)"],
  ["oo", "(oo|ō)"],
  ["o", "([oōóòöôōøΦφ]|ou|oo)"],
  ["u", "([uūûúùüǖ]|uu)"],
  ["a", "[aä@âàáạåæā]"],
  ["c", "[cč]"],
  ["e", "[eéêëèæē]"],
  ["'", "['’]"],
  ["n", "[nñ]"],
  ["2", "[2²]"],
  ["i", "[iíÍ]"],
  ["3", "[3³]"],
  ["x", "[x×]"],
  ["b", "[bß]"]
  // the " " rule (word separator) is handled in applyRules
];
// AMQ's " " rule, plus a generic non-word fallback for punctuation AMQ's list doesn't cover
const AMQ_SEPARATOR = "( ?[★☆\\/\\*=\\+·♥∽・〜†×♪→␣:;~\\-?,.!@_#∞°]+ ?| |[\\W_]+)";
// AMQ's own list only: used to rank titles whose words are separated by something AMQ itself would accept
const AMQ_SEPARATOR_STRICT = "( ?[★☆\\/\\*=\\+·♥∽・〜†×♪→␣:;~\\-?,.!@_#∞°]+ ?| )";
const AMQ_SINGLE = new Map(AMQ_RULES.filter(r => r[0].length === 1));
const AMQ_MULTI = AMQ_RULES.filter(r => r[0].length > 1);

// optApos: the title may have an apostrophe after any typed character ("whats" finds "What's").
// An apostrophe that is typed stays required.
function applyRules(str, optApos, strictSep) {
  const out = [];
  const skip = optApos ? "'?" : "";
  let i = 0;
  while (i < str.length) {
    const ch = str[i];
    if (ch === " ") { out.push(strictSep ? AMQ_SEPARATOR_STRICT : AMQ_SEPARATOR); i++; continue; }
    if (ch === "\\" && i + 1 < str.length) { out.push(ch + str[i + 1] + skip); i += 2; continue; } // escaped character
    const hit = AMQ_MULTI.find(r => str.startsWith(r[0], i));
    if (hit) { out.push(hit[1] + skip); i += hit[0].length; continue; }
    out.push((AMQ_SINGLE.get(ch) || ch) + (ch === "'" ? "" : skip));
    i++;
  }
  return out.join("");
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// exact = whole string must match (^...$), otherwise it can match anywhere
function ruleRegex(text, exact, optApos, boundary, leading, needsSep) {
  const t = norm(text);
  let body = applyRules(escapeRegExp(t), optApos);
  let keepText = false;
  if (exact) body = "^" + body + "$";
  else {
    // typed trailing space(s): that many separators have to follow, like in AMQ ("gantz " is "Gantz:O", not "Gantz";
    // "ute  " needs two, as in "Naritakute! 2nd Season"). Counted on the real title with its punctuation.
    if (needsSep) { body += "(?=[\\W_]{" + needsSep + "})"; keepText = true; }
    else if (boundary) body += "(?=$|[\\W_])"; // typed trailing punctuation = the word must end there ("kue!" is not "hyakuemu")
    // each typed leading space is one separator that has to come before the match, like in AMQ:
    // " sch" finds "Prison School", "  sch" needs two ("! " in "Love Live! School Idol"), never "School Days" or "Muscha"
    if (leading) { body = "[\\W_]{" + leading + "}" + body; keepText = true; }
  }
  try {
    const re = new RegExp(body);
    if (keepText) re.keepText = true; // tested on the title with its punctuation, which the normalized text no longer has
    return re;
  } catch (e) {
    return new RegExp(exact ? "^" + escapeRegExp(t) + "$" : escapeRegExp(t));
  }
}

// Query ends with punctuation (AMQ turns it into a trailing separator, so the word has to end there)
const TRAILING_PUNCT = /[★☆\/*=+·♥∽・〜†♪→␣:;~\-?,.!_#]$/;

// Takes the raw typed text. Used for suggestions and playlist search, so apostrophes are optional here.
// Fuzzy option off: the whole query is one ordered pattern (spaces match any separator).
// Fuzzy option on: one pattern per word, all must match in any order.
function tokenRegexes(raw) {
  const q = norm(raw);
  if (!q) return [];
  if (!/[\p{L}\p{N}]/u.test(String(raw))) {
    // punctuation only ("!!"): titles are normalized without punctuation, so match the raw title text
    const lit = String(raw).trim().toLowerCase().replace(/[’‘ʼˈ`´]/g, "'");
    const re = new RegExp(escapeRegExp(lit));
    re.rawText = true;
    return [re];
  }
  // a typed trailing space ("qq ") or trailing punctuation ("am,") means the word ends there
  // the run of spaces / punctuation typed at the end: with a space in it, that many separators have to follow the word
  const run = (String(raw).match(/[\s★☆\/*=+·♥∽・〜†♪→␣:;~\-?,.!_#]+$/) || [""])[0];
  const trailCount = /\s/.test(run) ? run.length : 0;
  const boundary = trailCount > 0 || TRAILING_PUNCT.test(String(raw).trimEnd());
  // typed leading spaces / punctuation (": bonds" = ":" and " "): that many separators come before the match
  const leading = String(raw).match(/^[\s★☆\/*=+·♥∽・〜†♪→␣:;~\-?,.!_#]*/)[0].length;
  if (!fuzzyToggle.checked) return [ruleRegex(q, false, true, boundary, leading, trailCount)];
  const words = q.split(/\s+/).filter(Boolean);
  return words.map((t, i) => {
    const last = i === words.length - 1;
    return ruleRegex(t, false, true, boundary && last, i === 0 ? leading : 0, last ? trailCount : 0);
  });
}

// Test a pattern against the normalized text, or against the raw lowercase text for punctuation-only queries
function reTest(re, normText, rawFn) {
  if (re.rawText) return re.test(rawFn());
  if (re.keepText) return re.test(normChars(rawFn())); // separators counted on the real title
  return re.test(normText);
}

function plainLower(str) {
  return String(str == null ? "" : str).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’‘ʼˈ`´]/g, "'");
}

// Suggestion order like AMQ: shortest first, then alphabetical.
// When the typed text has punctuation ("am,", "jo!", "re:zero"), titles that really contain it come first,
// then titles where the typed word is followed by some other punctuation, then the rest.
function rankSimple(arr, q, n, raw) {
  const typed = String(raw == null ? "" : raw).trim();
  const hasPunct = /[^\p{L}\p{N}\s'’‘ʼˈ`´]/u.test(typed);
  let tier = null;
  if (hasPunct) {
    const lit = plainLower(typed);
    let re = null;
    if (TRAILING_PUNCT.test(typed)) {
      try { re = new RegExp(applyRules(escapeRegExp(norm(typed)), true) + "(?=[^\\w\\s'])"); } catch (e) {}
    }
    tier = e => {
      const t = plainLower(e.text);
      if (t.includes(lit)) return 0;
      if (re && re.test(t)) return 1;
      return 2;
    };
  }
  // a typed trailing space or punctuation means "the whole word": whole-word matches go before words that merely end like it
  let whole = null;
  if (/\s$/.test(String(raw == null ? "" : raw)) || TRAILING_PUNCT.test(typed)) {
    const base = norm(typed);
    if (base) {
      try { whole = new RegExp("(?:^|[\\W_])" + applyRules(escapeRegExp(base), true) + "(?=$|[\\W_])"); } catch (e) {}
    }
  }
  // several words typed: titles where AMQ itself would accept the separators ("Re:Zero" for "re z") go before
  // titles that only match because of the looser fallback ("[Re]: Zekkai" for "re z")
  let strict = null;
  const typedNorm = norm(typed);
  if (/\s/.test(typedNorm)) {
    try { strict = new RegExp(applyRules(escapeRegExp(typedNorm), true, true)); } catch (e) {}
  }
  const keyed = arr.map(e => ({
    e,
    t: tier ? tier(e) : 0,
    x: strict ? (strict.test(e.norm) ? 0 : 1) : 0,
    w: whole ? (whole.test(e.norm) ? 0 : 1) : 0
  }));
  keyed.sort((a, b) => (a.t - b.t) || (a.x - b.x) || (a.w - b.w) || (a.e.text.length - b.e.text.length) ||
    (a.e.norm < b.e.norm ? -1 : a.e.norm > b.e.norm ? 1 : (a.e.text < b.e.text ? -1 : a.e.text > b.e.text ? 1 : 0)));
  return keyed.slice(0, n).map(x => x.e);
}

// Keeps punctuation: only case, accents and extra spaces are ignored
function exactKey(str) {
  return normChars(str).trim().replace(/\s+/g, " ");
}

// The submitted answer must be one of the song's titles, punctuation included
function isCorrectAnswer(song, raw) {
  const typed = exactKey(raw);
  const names = (song.amqSongId != null && answerNames.get(song.amqSongId))
    || mainNamesOf(song).concat(altNamesOf(song));
  return names.some(n => exactKey(n) === typed);
}

// --- ANSWERS (anime titles + animeAltName) ---
function altNamesOf(song) {
  const a = song.animeAltName;
  if (Array.isArray(a)) return a.filter(x => typeof x === "string" && x.trim());
  if (typeof a === "string" && a.trim()) return [a];
  return [];
}

function mainNamesOf(song) {
  return [song.animeENName, song.animeJPName].filter(x => typeof x === "string" && x.trim());
}

// Rebuild accepted answers per amqSongId (merged across every annId) and the suggestion pool
function rebuildAnswerIndex() {
  answerMap = new Map();
  answerNames = new Map();
  titlePool = [];
  fieldCache = new WeakMap(); // search fields include the alternative names, so they must be recomputed
  catCache = null;
  const nameKeys = new Map();  // amqSongId -> display keys already listed
  const seenAnime = new Set(); // display keys (apostrophes kept)
  const seenAlt = new Set();
  const source = allSongs.concat(dbSongs); // training songs first, then the optional main database
  source.forEach(s => {
    const main = mainNamesOf(s);
    const names = main.concat(altNamesOf(s));
    const id = s.amqSongId;
    if (id != null) {
      let set = answerMap.get(id);
      if (!set) { set = new Set(); answerMap.set(id, set); }
      let list = answerNames.get(id);
      let keys = nameKeys.get(id);
      if (!list) { list = []; answerNames.set(id, list); keys = new Set(); nameKeys.set(id, keys); }
      names.forEach(n => {
        const k = norm(n);
        if (k) set.add(k);
        const dk = textKey(n);
        if (dk && !keys.has(dk)) { keys.add(dk); list.push(n); }
      });
    }
    main.forEach(n => {
      const k = norm(n);
      const dk = textKey(n);
      if (k && !seenAnime.has(dk)) { seenAnime.add(dk); titlePool.push({ kind: "anime", text: n, norm: k }); }
    });
  });
  source.forEach(s => {
    altNamesOf(s).forEach(n => {
      const k = norm(n);
      const dk = textKey(n);
      if (k && !seenAnime.has(dk) && !seenAlt.has(dk)) { seenAlt.add(dk); titlePool.push({ kind: "alt", text: n, norm: k }); }
    });
  });
}

// Grouped suggestions: "Anime" first, then "Alternative name"
// One list for the answer suggestions (anime titles and alternative names together)
function buildAnswerSuggestions(raw) {
  const q = norm(raw);
  if (!q) return [];
  const res = tokenRegexes(raw);
  const all = titlePool.filter(e => res.every(re => reTest(re, e.norm, () => textKey(e.text))));
  return rankSimple(all, q, 20, raw).map(e => ({ kind: "all", label: "", text: e.text }));
}

function renderAnswerDropdown() {
  const raw = answerInput.value;
  if (!raw.trim()) { closeAnswerDropdown(); return; }
  ansItems = buildAnswerSuggestions(raw);
  ansSel = -1;
  if (!ansItems.length) {
    answerDropdown.innerHTML = `<div class="dd-empty">No match</div>`;
    answerDropdown.classList.remove("hidden");
    placeDropdown(answerDropdown);
    return;
  }
  let html = "";
  let lastKind = null;
  ansItems.forEach((it, i) => {
    if (it.kind !== lastKind) {
      if (it.label) html += `<div class="dd-group">${esc(it.label)}</div>`;
      lastKind = it.kind;
    }
    html += `<div class="dd-item" data-i="${i}"><span class="txt">${esc(it.text)}</span></div>`;
  });
  answerDropdown.innerHTML = html;
  answerDropdown.classList.remove("hidden");
    placeDropdown(answerDropdown);
}

// Suggestion menus open downward. They only open upward when less than about 9 rows fit below
// and there is more room above; they are never taller than the room they open into (then they scroll).
function placeDropdown(dd) {
  dd.classList.remove("up");
  dd.style.maxHeight = "";
  const wrap = dd.parentElement.getBoundingClientRect();
  const below = window.innerHeight - wrap.bottom - 12;
  const above = wrap.top - 12;
  const up = below < 260 && above > below;
  dd.classList.toggle("up", up);
  dd.style.maxHeight = Math.max(140, Math.min(up ? above : below, 22 * 16)) + "px";
}

function closeAnswerDropdown() {
  answerDropdown.classList.add("hidden");
  ansSel = -1;
}

function moveAnswerSelection(delta) {
  if (answerDropdown.classList.contains("hidden") || !ansItems.length) return;
  const els = answerDropdown.querySelectorAll(".dd-item");
  // nothing highlighted yet: Up goes straight to the last suggestion, Down to the first
  ansSel = ansSel < 0 ? (delta < 0 ? els.length - 1 : 0) : (ansSel + delta + els.length) % els.length;
  els.forEach((el, i) => el.classList.toggle("sel", i === ansSel));
  els[ansSel].scrollIntoView({ block: "nearest" });
}

function chooseAnswerSuggestion(i) {
  const it = ansItems[i];
  if (!it) return;
  answerInput.value = it.text;
  closeAnswerDropdown();
  answerInput.focus();
}

function setAnswerFeedback(text, cls) {
  answerFeedback.textContent = text;
  answerFeedback.className = "answer-feedback small" + (cls ? " " + cls : "");
}

// Other possible answers (names from every entry sharing the amqSongId), shown only if enabled
function renderOtherAnswers() {
  const el = otherAnswersEl;
  const song = getCurrentSong();
  if (!song) {
    el.classList.add("hidden");
    el.innerHTML = "";
    return;
  }
  const shown = new Set(mainNamesOf(song).map(textKey));
  const names = (song.amqSongId != null && answerNames.get(song.amqSongId)) || mainNamesOf(song).concat(altNamesOf(song));
  const others = names.filter(n => !shown.has(textKey(n)));
  if (!others.length) {
    el.classList.add("hidden");
    el.innerHTML = "";
    return;
  }
  el.innerHTML = others.map(n => `<div class="oa-item">${esc(n)}</div>`).join("");
  el.classList.remove("hidden");
}

// Shift+Enter: in guess mode a hidden answer is revealed first, the next press moves on
document.getElementById("skipBtn").addEventListener("click", () => skipSong());

function skipSong() {
  clearTimeout(ansTimer);
  closeAnswerDropdown();
  if (guessMode && guessHidden && getCurrentSong()) {
    recordResult(getCurrentSong(), false); // gave up
    applyGuessMode(false);
    setAnswerFeedback("Answer revealed — press Skip or Shift+Enter again for the next song", "");
    return;
  }
  goNext(true);
  if (autoFocusToggle.checked) answerInput.focus();
}

// Tab title never leaks the answer while guess mode is hiding it
function updateTabTitle() {
  const hide = guessMode && guessHidden && hideTabToggle.checked;
  document.title = (hide || !tabTitle) ? "AMQ Learned Tracker" : tabTitle;
}

// Enter-to-submit helper: the highlighted suggestion, else the first one shown.
// (No "exact match" shortcut: titles are compared without punctuation, so ";c" would "equal" C³ and skip the list order.)
function pickAutoSuggestion() {
  if (ansSel >= 0 && ansItems[ansSel]) return ansItems[ansSel];
  return buildAnswerSuggestions(answerInput.value)[0] || null;
}

function resetAnswer() {
  resolvedThisPlay = false;
  playStamped = false;
  clearTimeout(advanceTimer);
  advanceTimer = null;
  noteHold = false;
  answerInput.value = "";
  closeAnswerDropdown();
  setAnswerFeedback("", "");
}

function submitAnswer() {
  const song = getCurrentSong();
  if (!song) return;
  const a = norm(answerInput.value);
  if (!a) return;
  closeAnswerDropdown();
  if (isCorrectAnswer(song, answerInput.value)) {
    recordResult(song, true);
    applyGuessMode(false); // reveal the song
    const msg = !isTrackable(song) ? "✓ Correct — not matched to the main database, so no progress is saved"
      : studying() ? "✓ Correct — " + nextReviewText(song).toLowerCase()
      : learnedSet.has(song.amqSongId) ? "✓ Correct — learned" : "✓ Correct";
    setAnswerFeedback(msg, "ok");
    if (autoNextToggle.checked) {
      clearTimeout(advanceTimer);
      advanceTimer = setTimeout(() => {
        if (getCurrentSong() === song) { goNext(true); if (autoFocusToggle.checked) answerInput.focus(); }
      }, revealSeconds() * 1000); // pause so the revealed answer can be seen
    }
  } else if (autoSkipWrongToggle.checked) {
    recordResult(song, false);
    applyGuessMode(false); // show the answer, then move on
    setAnswerFeedback("✗ Wrong — moving on", "bad");
    clearTimeout(advanceTimer);
    advanceTimer = setTimeout(() => {
      if (getCurrentSong() === song) { goNext(true); if (autoFocusToggle.checked) answerInput.focus(); }
    }, revealSeconds() * 1000);
  } else {
    recordResult(song, false);
    setAnswerFeedback("✗ Not it, try again", "bad");
  }
}

// --- SEARCH FIELDS ---
function namesOf(list, fallback) {
  const out = [];
  if (Array.isArray(list)) {
    list.forEach(entry => {
      if (!entry) return;
      if (Array.isArray(entry.names)) entry.names.forEach(n => n && out.push(n));
      else if (typeof entry === "string") out.push(entry);
    });
  }
  if (!out.length && fallback) out.push(fallback);
  return out;
}

function getFields(song) {
  let f = fieldCache.get(song);
  if (f) return f;
  const main = [song.animeENName, song.animeJPName].filter(Boolean);
  // alternative names: every other accepted answer for this song (all entries sharing the amqSongId, plus the optional database)
  const mainKeys = new Set(main.map(textKey));
  const others = (song.amqSongId != null && answerNames.get(song.amqSongId)) || altNamesOf(song);
  f = {
    anime: main,
    alt: others.filter(n => !mainKeys.has(textKey(n))),
    song: song.songName ? [song.songName] : [],
    artist: namesOf(song.artists, song.songArtist),
    composer: namesOf(song.composers, song.songComposer),
    arranger: namesOf(song.arrangers, song.songArranger)
  };
  const all = [].concat(f.anime, f.alt, f.song, f.artist, f.composer, f.arranger, song.animeVintage || "", song.songType || "");
  f.blob = norm(all.join(" | "));
  f.rawBlob = all.join(" | ").toLowerCase();
  f.normCat = {};
  f.keyCat = {};
  ["anime", "alt", "song", "artist", "composer", "arranger"].forEach(c => {
    f.normCat[c] = f[c].map(x => norm(x));
    f.keyCat[c] = f[c].map(textKey);
  });
  fieldCache.set(song, f);
  return f;
}

const CATS = [
  { key: "anime", label: "Anime" },
  { key: "alt", label: "Alternative name" },
  { key: "song", label: "Song" },
  { key: "artist", label: "Artist" },
  { key: "composer", label: "Composer" },
  { key: "arranger", label: "Arranger" }
];

function matchesSearch(song, q) {
  if (!searchFilter && !q.length) return true;
  const f = getFields(song);
  if (searchFilter) {
    return f.keyCat[searchFilter.cat].includes(searchFilter.key);
  }
  return q.every(re => reTest(re, f.blob, () => f.rawBlob));
}

// Unique values per category with their song counts, rebuilt only when the playlist changes
let catCache = null;
function getCatIndex() {
  if (catCache && catCache.list === filteredSongs && catCache.len === filteredSongs.length) return catCache.idx;
  const idx = {};
  CATS.forEach(cat => {
    const map = new Map(); // key -> { text, norm, count }
    filteredSongs.forEach(s => {
      const f = getFields(s);
      const seenHere = new Set();
      f[cat.key].forEach((text, i) => {
        const n = f.normCat[cat.key][i];
        const dk = f.keyCat[cat.key][i];
        if (seenHere.has(dk)) return;
        seenHere.add(dk);
        const entry = map.get(dk);
        if (entry) entry.count++;
        else map.set(dk, { text, norm: n, key: dk, count: 1 });
      });
    });
    idx[cat.key] = Array.from(map.values());
  });
  catCache = { list: filteredSongs, len: filteredSongs.length, idx };
  return idx;
}

function buildSuggestions(rawQuery) {
  const q = norm(rawQuery);
  if (!q) return [];
  const res = tokenRegexes(rawQuery);
  const index = getCatIndex();
  const result = [];
  CATS.forEach(cat => {
    const cands = index[cat.key].filter(e => res.every(re => reTest(re, e.norm, () => e.key)));
    rankSimple(cands, q, 12, rawQuery)
      .forEach(e => result.push({ cat: cat.key, label: cat.label, text: e.text, norm: e.norm, key: e.key, count: e.count }));
  });
  return result;
}

function renderDropdown() {
  const raw = searchInput.value;
  if (!raw.trim() || searchFilter) {
    closeDropdown();
    return;
  }
  ddItems = buildSuggestions(raw);
  ddSel = -1;
  if (!ddItems.length) {
    searchDropdown.innerHTML = `<div class="dd-empty">No match</div>`;
    searchDropdown.classList.remove("hidden");
    placeDropdown(searchDropdown);
    return;
  }
  let html = "";
  let lastCat = null;
  ddItems.forEach((it, i) => {
    if (it.cat !== lastCat) {
      html += `<div class="dd-group">${esc(it.label)}</div>`;
      lastCat = it.cat;
    }
    html += `<div class="dd-item" data-i="${i}"><span class="txt">${esc(it.text)}</span><span class="count">${it.count} song${it.count > 1 ? "s" : ""}</span></div>`;
  });
  searchDropdown.innerHTML = html;
  searchDropdown.classList.remove("hidden");
    placeDropdown(searchDropdown);
}

function closeDropdown() {
  searchDropdown.classList.add("hidden");
  ddSel = -1;
}

function moveDropdownSelection(delta) {
  if (searchDropdown.classList.contains("hidden") || !ddItems.length) return;
  const els = searchDropdown.querySelectorAll(".dd-item");
  ddSel = ddSel < 0 ? (delta < 0 ? els.length - 1 : 0) : (ddSel + delta + els.length) % els.length;
  els.forEach((el, i) => el.classList.toggle("sel", i === ddSel));
  els[ddSel].scrollIntoView({ block: "nearest" });
}

function chooseSuggestion(i) {
  const it = ddItems[i];
  if (!it) return;
  searchFilter = { cat: it.cat, norm: it.norm, key: it.key, label: `${it.label}: ${it.text}` };
  searchInput.value = it.text;
  closeDropdown();
  renderChip();
  renderPlaylist(false);
}

function clearSearch() {
  searchFilter = null;
  searchInput.value = "";
  closeDropdown();
  renderChip();
  renderPlaylist(false);
}

function renderChip() {
  if (!searchFilter) {
    searchChip.classList.add("hidden");
    searchChip.innerHTML = "";
    return;
  }
  searchChip.classList.remove("hidden");
  searchChip.innerHTML = `<span class="chip">${esc(searchFilter.label)} <button id="chipClear" title="Clear">×</button></span>`;
  document.getElementById("chipClear").addEventListener("click", clearSearch);
}

// --- PLAYLIST ---
function songAtPosition(pos) {
  const idx = playedOrder[pos];
  return filteredSongs[idx];
}

function songTitle(song) {
  const en = song.animeENName || "";
  const jp = song.animeJPName || "";
  return titlePref.value === "English" ? (en || jp) : (jp || en);
}

// In guess mode every row is hidden, except the playing song once it has been revealed
function isMasked(pos) {
  if (!guessMode || plTitlesToggle.checked) return false;
  return !(pos === currentIndex && !guessHidden);
}

function rowInner(pos, song, masked) {
  const learned = learnedSet.has(song.amqSongId);
  if (masked) {
    return `<span class="pl-idx">${pos + 1}</span>
      <span class="pl-main"><div class="pl-title">???</div><div class="pl-sub">Hidden (guess mode)</div></span>
      <span class="pl-actions"><span class="pl-tag">${learned ? "✓" : ""}</span><button class="pl-del" title="Remove from list">✕</button></span>`;
  }
  const f = getFields(song);
  const sub = [song.songName, f.artist[0], song.songType].filter(Boolean).join(" • ");
  return `<span class="pl-idx">${pos + 1}</span>
    <span class="pl-main"><div class="pl-title">${esc(songTitle(song))}</div><div class="pl-sub">${esc(sub)}</div></span>
    <span class="pl-actions"><span class="pl-tag">${learned ? "✓" : ""}</span>${noteButton(song)}<button class="pl-del" title="Remove from list">✕</button></span>`;
}

function noteButton(song) {
  if (!isTrackable(song)) return "";
  const note = srs[song.amqSongId]?.note || "";
  const tip = esc(note || "Add a note");
  return `<button class="pl-note${note ? " has" : ""}" title="${tip}">✎</button>`;
}

function pageSize() {
  return Number(pageSizeSelect.value) || 100;
}

function locate(pos) {
  let lo = 0, hi = matched.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (matched[mid] === pos) return mid;
    if (matched[mid] < pos) lo = mid + 1; else hi = mid - 1;
  }
  return -1;
}

// Recompute matches; goToCurrent = open the page containing the playing song, else page 1
function renderPlaylist(goToCurrent = true, keepPage = false) {
  const q = searchFilter ? [] : tokenRegexes(searchInput.value);
  matched = [];
  const len = queueLength();
  for (let pos = 0; pos < len; pos++) {
    if (matchesSearch(songAtPosition(pos), q)) matched.push(pos);
  }
  const i = goToCurrent ? locate(currentIndex) : -1;
  if (!keepPage) playlistPage = i >= 0 ? Math.floor(i / pageSize()) : 0;
  renderPage();
}

function renderPage() {
  const total = queueLength();
  const ps = pageSize();
  const pages = Math.max(1, Math.ceil(matched.length / ps));
  playlistPage = Math.min(Math.max(0, playlistPage), pages - 1);
  const start = playlistPage * ps;
  const end = Math.min(matched.length, start + ps);
  const parts = [];
  for (let k = start; k < end; k++) {
    const pos = matched[k];
    const song = songAtPosition(pos);
    const isActive = pos === currentIndex;
    const masked = isMasked(pos);
    parts.push(`<div class="pl-row${isActive ? " active" : ""}" data-pos="${pos}">${rowInner(pos, song, masked)}</div>`);
  }
  if (!total) {
    playlistEl.innerHTML = `<div class="pl-empty">No songs loaded (or none match the current filters).</div>`;
  } else if (!matched.length) {
    playlistEl.innerHTML = `<div class="pl-empty">No song matches your search.</div>`;
  } else {
    playlistEl.innerHTML = parts.join("");
  }
  playlistMeta.textContent = total
    ? `${matched.length ? (start + 1) + "–" + end : 0} of ${matched.length} matching (${total} songs${total !== filteredSongs.length ? " in this round, " + filteredSongs.length + " in the playlist" : ""}) — click a song to play it`
    : "";
  pgInput.value = playlistPage + 1;
  pgInput.max = pages;
  pgTotal.textContent = `/ ${pages}`;
  pgFirst.disabled = pgPrev.disabled = playlistPage <= 0;
  pgNext.disabled = pgLast.disabled = playlistPage >= pages - 1;
  playlistEl.scrollTop = 0;
  scrollToActive();
}

// --- DIFFICULTY RANGE (0-100) ---
function updateDiffInfo() {
  const lo = Number(minDiffInput.value);
  const hi = Number(maxDiffInput.value);
  diffInfo.textContent = (lo > 0 || hi < 100)
    ? `Playing difficulty ${lo} to ${hi} (songs without a difficulty count as 0)`
    : "Full range: 0 – 100";
}

// Empty or out-of-range values are fixed, and if Min ends up above Max the two swap
function onDiffChange() {
  let lo = parseFloat(minDiffInput.value);
  let hi = parseFloat(maxDiffInput.value);
  if (!isFinite(lo)) lo = 0;
  if (!isFinite(hi)) hi = 100;
  lo = Math.max(0, Math.min(100, lo));
  hi = Math.max(0, Math.min(100, hi));
  if (lo > hi) [lo, hi] = [hi, lo];
  minDiffInput.value = String(lo);
  maxDiffInput.value = String(hi);
  updateDiffInfo();
  saveSettings();
  playlistDirty = true;
  applyFilters();
}

// --- SEASON RANGE (animeVintage like "Spring 1999") ---
const SEASON_NAMES = ["Winter", "Spring", "Summer", "Fall"];
let seasonBounds = { min: null, max: null }; // earliest / latest vintage found in the loaded files (year * 4 + season)

function parseVintage(v) {
  if (typeof v !== "string") return null;
  const m = v.trim().match(/^(winter|spring|summer|fall|autumn)\s+(\d{4})$/i);
  if (!m) return null;
  const name = m[1].toLowerCase();
  const idx = name === "autumn" ? 3 : SEASON_NAMES.findIndex(x => x.toLowerCase() === name);
  return Number(m[2]) * 4 + idx;
}

function vintageLabel(v) { return SEASON_NAMES[v % 4] + " " + Math.floor(v / 4); }
function seasonLo() { return Number(seasonMinY.value) * 4 + Number(seasonMinS.value); }
function seasonHi() { return Number(seasonMaxY.value) * 4 + Number(seasonMaxS.value); }
function setSeasonLo(v) { seasonMinS.value = String(v % 4); seasonMinY.value = String(Math.floor(v / 4)); }
function setSeasonHi(v) { seasonMaxS.value = String(v % 4); seasonMaxY.value = String(Math.floor(v / 4)); }

// the filter only acts when the chosen range is narrower than what the files contain
function seasonActive() {
  if (seasonBounds.min === null) return false;
  return seasonLo() > seasonBounds.min || seasonHi() < seasonBounds.max;
}

function passesSeason(song) {
  if (!seasonActive()) return true;
  const v = parseVintage(song.animeVintage);
  return v !== null && v >= seasonLo() && v <= seasonHi();
}

function updateSeasonInfo() {
  if (seasonBounds.min === null) { seasonInfo.textContent = "No season data in the loaded files."; return; }
  const full = `${vintageLabel(seasonBounds.min)} – ${vintageLabel(seasonBounds.max)}`;
  seasonInfo.textContent = seasonActive()
    ? `Playing ${vintageLabel(seasonLo())} to ${vintageLabel(seasonHi())} (files: ${full}). Songs without a season are left out.`
    : `Full range: ${full}`;
}

// Read the earliest and latest season from the loaded files and reset the range to all of it
function rebuildSeasonRange() {
  let mn = null, mx = null;
  allSongs.forEach(song => {
    const v = parseVintage(song.animeVintage);
    if (v === null) return;
    if (mn === null || v < mn) mn = v;
    if (mx === null || v > mx) mx = v;
  });
  seasonBounds = { min: mn, max: mx };
  if (mn === null) {
    [seasonMinY, seasonMaxY].forEach(el => { el.value = ""; el.removeAttribute("min"); el.removeAttribute("max"); });
  } else {
    [seasonMinY, seasonMaxY].forEach(el => { el.min = Math.floor(mn / 4); el.max = Math.floor(mx / 4); });
    setSeasonLo(mn);
    setSeasonHi(mx);
  }
  updateSeasonInfo();
}

// which = the end the user just edited. Different years the wrong way round: the two ends swap.
// Same year but the seasons the wrong way round: both ends become the value just picked.
function onSeasonChange(which) {
  if (seasonBounds.min === null) return;
  const yMin = Math.floor(seasonBounds.min / 4);
  const yMax = Math.floor(seasonBounds.max / 4);
  [seasonMinY, seasonMaxY].forEach(el => {
    let y = Math.round(Number(el.value));
    if (!isFinite(y) || el.value === "") y = el === seasonMinY ? yMin : yMax;
    el.value = String(Math.max(yMin, Math.min(yMax, y)));
  });
  const lo = seasonLo();
  const hi = seasonHi();
  if (lo > hi) {
    if (Math.floor(lo / 4) !== Math.floor(hi / 4)) {
      setSeasonLo(hi);
      setSeasonHi(lo);
    } else {
      const picked = which === "min" ? lo : hi;
      setSeasonLo(picked);
      setSeasonHi(picked);
    }
  }
  updateSeasonInfo();
  playlistDirty = true;
  applyFilters();
}

// --- CATEGORY / GENRE / TAG FILTERS ---
function renderSongTypeBox() {
  songTypeBox.innerHTML = SONG_TYPE_NAMES.map(n =>
    `<button class="tgl${songTypeOn.has(n) ? " on" : ""}" data-s="${esc(n)}">${esc(n)}s</button>`).join(""); // Openings, Endings, Inserts
}

// "Opening 1", "Ending 2", "Insert Song": all on = everything, some on = those types, none on = songs without a known type
function passesSongType(song) {
  if (songTypeOn.size === SONG_TYPE_NAMES.length) return true;
  const t = typeof song.songType === "string" ? song.songType.toLowerCase() : "";
  const known = SONG_TYPE_KNOWN.find(n => t.includes(n.toLowerCase()));
  if (songTypeOn.size === 0) return !known;
  return !!known && songTypeOn.has(known);
}

function renderAnimeTypeBox() {
  animeTypeBox.innerHTML = ANIME_TYPE_NAMES.map(n =>
    `<button class="tgl${animeTypeOn.has(n) ? " on" : ""}" data-t="${esc(n)}">${esc(n)}</button>`).join("");
}

// every song belongs to one button: its type if it is one of the five, otherwise "Other"
function passesAnimeType(song) {
  if (animeTypeOn.size === ANIME_TYPE_NAMES.length) return true;
  const t = typeof song.animeType === "string" ? song.animeType.trim().toLowerCase() : "";
  const known = ANIME_TYPE_KNOWN.find(n => n.toLowerCase() === t);
  return animeTypeOn.has(known || "Other");
}

function renderCategoryBox() {
  categoryBox.innerHTML = CATEGORY_NAMES.map(n =>
    `<button class="tgl${categoryOn.has(n) ? " on" : ""}" data-c="${esc(n)}">${esc(n)}</button>`).join("");
}

// all four on: no filtering; some on: only those; none on: only songs without a (known) category
function passesCategory(song) {
  if (categoryOn.size === CATEGORY_NAMES.length) return true;
  const c = typeof song.songCategory === "string" ? song.songCategory.trim().toLowerCase() : "";
  const known = CATEGORY_NAMES.find(n => n.toLowerCase() === c);
  if (categoryOn.size === 0) return !known;
  return !!known && categoryOn.has(known);
}

// values may be null / missing. Excluded: the song must have none of them.
// Included: the song must have all of them ("match all") or at least one ("match any").
function passesFacet(values, state, mode) {
  if (!state.size) return true;
  const have = Array.isArray(values) ? values : [];
  const inc = [];
  for (const [k, v] of state) {
    if (v === "exc") { if (have.includes(k)) return false; }
    else inc.push(k);
  }
  if (!inc.length) return true;
  return mode === "any" ? inc.some(k => have.includes(k)) : inc.every(k => have.includes(k));
}

const FACETS = {
  genre: { field: "genres", state: genreState, box: genreBox, search: genreSearch, mode: genreMode, reset: genreReset },
  tag: { field: "tags", state: tagState, box: tagBox, search: tagSearch, mode: tagMode, reset: tagReset }
};

function collectFacet(field) {
  const m = new Map();
  allSongs.forEach(song => {
    const arr = song[field];
    if (!Array.isArray(arr)) return;
    const seen = new Set();
    arr.forEach(v => {
      if (typeof v !== "string" || !v.trim() || seen.has(v)) return;
      seen.add(v);
      m.set(v, (m.get(v) || 0) + 1);
    });
  });
  return Array.from(m, ([name, count]) => ({ name, count })).sort((a, b) => a.name.localeCompare(b.name));
}

function renderFacetBox(kind) {
  const f = FACETS[kind];
  const all = facetLists[kind];
  const q = f.search.value.trim().toLowerCase();
  const list = q ? all.filter(x => x.name.toLowerCase().includes(q)) : all;
  if (!all.length) f.box.innerHTML = `<span class="small">None found in the loaded files.</span>`;
  else if (!list.length) f.box.innerHTML = `<span class="small">No match.</span>`;
  else f.box.innerHTML = list.map(x => {
    const st = f.state.get(x.name);
    return `<button class="tgl${st ? " " + st : ""}" data-v="${esc(x.name)}" title="${x.count} song${x.count > 1 ? "s" : ""}">${esc(x.name)}</button>`;
  }).join("");
  f.reset.disabled = !f.state.size;
}

// Read the genres and tags from the loaded files; prune = forget selections that no longer exist
function rebuildFacets(prune) {
  facetLists.genre = collectFacet("genres");
  facetLists.tag = collectFacet("tags");
  if (prune) {
    Object.keys(FACETS).forEach(kind => {
      const names = new Set(facetLists[kind].map(x => x.name));
      Array.from(FACETS[kind].state.keys()).forEach(k => { if (!names.has(k)) FACETS[kind].state.delete(k); });
    });
  }
  renderFacetBox("genre");
  renderFacetBox("tag");
}

function facetClick(kind, e) {
  const b = e.target.closest(".tgl");
  if (!b) return;
  const f = FACETS[kind];
  const v = b.dataset.v;
  const cur = f.state.get(v);
  if (!cur) f.state.set(v, "inc");
  else if (cur === "inc") f.state.set(v, "exc");
  else f.state.delete(v);
  b.className = "tgl" + (f.state.get(v) ? " " + f.state.get(v) : "");
  f.reset.disabled = !f.state.size;
  playlistDirty = true;
  applyFilters();
}

function facetReset(kind) {
  FACETS[kind].state.clear();
  renderFacetBox(kind);
  playlistDirty = true;
  applyFilters();
}

// --- PLAYLIST TABS (one per loaded file, plus "All") ---
function renderTabs() {
  const live = sources.map((n, i) => ({ n, i })).filter(x => x.n !== null);
  if (live.length < 2) {
    playlistTabs.classList.add("hidden");
    playlistTabs.innerHTML = "";
    return;
  }
  const counts = new Array(sources.length).fill(0);
  allSongs.forEach(s => { const i = songSource.get(s); if (i != null) counts[i]++; });
  const tab = (i, label, count, closable) =>
    `<span class="tab${i === activeTab ? " active" : ""}"><button class="tab-main" data-tab="${i}" title="${esc(label)}">${esc(label)} <span class="small">(${count})</span></button>` +
    (closable ? `<button class="tab-x" data-close="${i}" title="Remove this playlist">✕</button>` : "") + `</span>`;
  playlistTabs.innerHTML = tab(-1, "All", allSongs.length, false) + live.map(x => tab(x.i, x.n, counts[x.i], true)).join("");
  playlistTabs.classList.remove("hidden");
}

// Removes a whole playlist (its songs leave the list and the answer suggestions)
function removePlaylist(i) {
  if (sources[i] == null) return;
  if (!confirm(`Remove the playlist "${sources[i]}" and all its songs? Reload the file to get it back.`)) return;
  allSongs = allSongs.filter(s => {
    if (songSource.get(s) !== i) return true;
    songSource.delete(s);
    return false;
  });
  sources[i] = null;
  removedStack = []; // old undo entries point at positions that no longer exist
  if (activeTab === i) activeTab = -1;
  clearSearch();
  rebuildAnswerIndex();
  rebuildFacets(true);
  rebuildSeasonRange();
  updateRemovedInfo();
  playlistDirty = true;
  applyFilters();
}

function setTab(i) {
  if (i === activeTab) return;
  activeTab = i;
  searchFilter = null; // a search chip from the other playlist would not mean much here
  searchInput.value = "";
  closeDropdown();
  renderChip();
  playlistDirty = true;
  applyFilters();
  renderTabs();
}

function currentTabSongs() {
  return activeTab >= 0 ? allSongs.filter(s => songSource.get(s) === activeTab) : allSongs;
}

function updateRemovedInfo() {
  renderTabs();
  undoRemoveBtn.disabled = !removedStack.length;
  removedInfo.textContent = removedStack.length
    ? `${removedStack.length} song(s) removed. Download the JSON to keep the change.`
    : "Use ✕ in the playlist to remove a song. Removals are not saved unless you download the JSON.";
}

function removeSong(pos) {
  const fi = playedOrder[pos];
  const song = filteredSongs[fi];
  if (!song) return;

  // remove every entry sharing this amqSongId (the hidden duplicates too)
  const id = song.amqSongId;
  const items = [];
  for (let i = allSongs.length - 1; i >= 0; i--) {
    const s = allSongs[i];
    if (s === song || (id != null && s.amqSongId === id)) {
      items.push({ song: s, index: i });
      allSongs.splice(i, 1);
    }
  }
  items.reverse(); // ascending indexes, so undo re-inserts in the right order
  if (items.length) removedStack.push(items);
  rebuildAnswerIndex();

  const curFi = playedOrder[currentIndex];
  const wasCurrent = curFi === fi; // the playing song, even if ✕ was clicked on another entry of it
  const media = !audioPlayer.classList.contains("hidden") ? audioPlayer : videoPlayer;
  const wasPlaying = wasCurrent && !media.paused;

  filteredSongs.splice(fi, 1);
  // drop every queue entry of this song (smart shuffle can hold several) and shift the others
  const kept = [];
  let removedBefore = 0;
  for (let i = 0; i < playedOrder.length; i++) {
    const v = playedOrder[i];
    if (v === fi) { if (i < currentIndex) removedBefore++; continue; }
    kept.push(v > fi ? v - 1 : v);
  }
  playedOrder = kept;
  currentIndex -= removedBefore;
  if (currentIndex >= queueLength()) currentIndex = 0;

  playlistDirty = false;
  renderPlaylist(false, true);
  updateRemovedInfo();
  if (wasCurrent) {
    loadCurrentSong(true);
    if (wasPlaying || autoplay) playCurrent();
  } else {
    updateSongCounter();
  }
}

function undoRemove() {
  const last = removedStack.pop();
  if (!last) return;
  const cur = getCurrentSong();
  last.forEach(it => allSongs.splice(Math.min(it.index, allSongs.length), 0, it.song));
  rebuildAnswerIndex();
  playlistDirty = true;
  applyFilters();
  if (cur) {
    for (let pos = 0; pos < queueLength(); pos++) {
      if (songAtPosition(pos) === cur) {
        currentIndex = pos;
        loadCurrentSong(true);
        break;
      }
    }
  }
  updateRemovedInfo();
}

function goToPage(n) {
  playlistPage = n;
  renderPage();
}

function updatePlaylistHighlight() {
  if (playlistDirty) return;
  const prev = playlistEl.querySelector(".pl-row.active");
  const song = getCurrentSong();
  if (prev && Number(prev.dataset.pos) !== currentIndex) {
    prev.classList.remove("active");
    const ps = songAtPosition(Number(prev.dataset.pos));
    if (ps) prev.innerHTML = rowInner(Number(prev.dataset.pos), ps, isMasked(Number(prev.dataset.pos)));
  }
  const cur = playlistEl.querySelector(`.pl-row[data-pos="${currentIndex}"]`);
  if (cur && song) {
    cur.classList.add("active");
    cur.innerHTML = rowInner(currentIndex, song, isMasked(currentIndex));
    scrollToActive();
  } else if (song) {
    // playing song is on another page: follow it
    const i = locate(currentIndex);
    if (i >= 0) {
      playlistPage = Math.floor(i / pageSize());
      renderPage();
    }
  }
}

function scrollToActive() {
  const cur = playlistEl.querySelector(".pl-row.active");
  if (!cur) return;
  const top = cur.offsetTop - playlistEl.offsetTop;
  const viewTop = playlistEl.scrollTop;
  const viewBottom = viewTop + playlistEl.clientHeight;
  if (top < viewTop || top + cur.offsetHeight > viewBottom) {
    playlistEl.scrollTop = top - playlistEl.clientHeight / 2 + cur.offsetHeight / 2;
  }
}

function jumpTo(pos) {
  if (studying()) return;
  if (pos < 0 || pos >= queueLength()) return;
  currentIndex = pos;
  loadCurrentSong(false);
  playCurrent();
}

function applyFilters() {
  ignoreMissing = ignoreMissingToggle.checked;
  syncShuffleToggle();
  shuffleEnabled = shuffleToggle.checked;
  autoplay = autoplayToggle.checked;
  loopAudio = loopToggle.checked;
  randomSampleEnabled = randomSampleToggle.checked;
  if (studying()) guessModeToggle.checked = true; // progress needs guess mode
  guessMode = guessModeToggle.checked;

  let minDiff = Number(minDiffInput.value);
  let maxDiff = Number(maxDiffInput.value);

  if (isNaN(minDiff)) minDiff = 0;
  if (isNaN(maxDiff)) maxDiff = 100;

  const rebroadcastMode = rebroadcastSelect.value;
  const dubMode = dubSelect.value;
  const playMode = playModeSelect.value;

  let list = allSongs.slice();

  if (activeTab >= 0) {
    list = list.filter(s => songSource.get(s) === activeTab);
  }

  if (ignoreMissing) {
    list = list.filter(s => s.HQ || s.MQ || s.audio);
  }

  list = list.filter(s => {
    if (!passesCategory(s)) return false;
    if (!passesAnimeType(s)) return false;
    if (!passesSeason(s)) return false;
    if (!passesFacet(s.genres, genreState, genreMode.value)) return false;
    if (!passesFacet(s.tags, tagState, tagMode.value)) return false;

    const diff = (s.songDifficulty == null ? 0 : Number(s.songDifficulty));

    if (diff < minDiff || diff > maxDiff) return false;

    const isRebroadcast = !!s.isRebroadcast;
    if (rebroadcastMode === "exclude" && isRebroadcast) return false;
    if (rebroadcastMode === "only" && !isRebroadcast) return false;

    const isDub = !!s.isDub;
    if (dubMode === "exclude" && isDub) return false;
    if (dubMode === "only" && !isDub) return false;

    if (!passesSongType(s)) return false;

    const id = s.amqSongId;
    const isLearned = learnedSet.has(id);
    if (playMode === "learned" && !isLearned) return false;
    if (playMode === "tolearn" && isLearned) return false;

    return true;
  });

  // Always one entry per amqSongId (learned state is shared by id anyway)
  const seen = new Set();
  list = list.filter(s => {
    const id = s.amqSongId;
    if (id == null) return true;
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });

  if (studying()) list = buildSession(list);
  else document.getElementById("sessionInfo").textContent = "";
  filteredSongs = list;

  playedOrder = shuffleEnabled && !studying() ? newShuffleOrder() : filteredSongs.map((_, i) => i);
  currentIndex = 0;

  updateSongCounter();
  loadCurrentSong(false);
}

function shuffleArray(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
}

let holdPlayback = false; // set while newly loaded files are shown: wait for Play
function applyFiltersQuietly() {
  holdPlayback = true;
  try { applyFilters(); } finally { holdPlayback = false; }
}

function updateSongCounter() {
  const total = queueLength();
  const idx = total === 0 ? 0 : (currentIndex + 1);
  songCounter.textContent = `${idx} / ${total}`;
}

function getCurrentSong() {
  if (!filteredSongs.length) return null;
  const idx = playedOrder[currentIndex];
  return filteredSongs[idx];
}

// Rebuilds the playlist only when the list itself changed, otherwise just moves the highlight
let playlistDirty = true;

function loadCurrentSong(initial = false) {
  clearSampleTimer();
  resetAnswer();
  const song = getCurrentSong();
  if (!song) {
    // nothing matches the filters: stop whatever was playing instead of letting it run on
    videoPlayer.pause();
    audioPlayer.pause();
    videoPlayer.removeAttribute("src");
    audioPlayer.removeAttribute("src");
    videoPlayer.load();
    audioPlayer.load();
    applyGuessMode(false); // no leftover blur / overlay
    videoPlayer.classList.add("hidden");
    audioPlayer.classList.add("hidden");
    titleLine1.textContent = "";
    titleLine2.textContent = "";
    tabTitle = "";
    updateTabTitle();
    renderOtherAnswers();
    songNameEl.textContent = "";
    songArtistEl.textContent = "";
    songComposerEl.textContent = "";
    songArrangerEl.textContent = "";
    songDifficultyEl.textContent = "";
    songVintageEl.textContent = "";
    songTypeEl.textContent = "";
    songCategoryEl.textContent = "";
    animeTypeEl.textContent = "";
    genresEl.textContent = "";
    tagsEl.textContent = "";
    genresRow.classList.add("hidden");
    tagsRow.classList.add("hidden");
    learnedBadge.textContent = "No song";
    renderStats();
    updatePlayBtn();
    renderPlaylist();
    updateSongCounter();
    return;
  }

  const url = buildMediaUrl(song);
  const isAudio = url && url.toLowerCase().endsWith(".mp3");

  if (isAudio) {
    audioPlayer.src = url;
    audioPlayer.classList.remove("hidden");
    videoPlayer.classList.add("hidden");
    videoPlayer.src = "";
  } else {
    videoPlayer.src = url || "";
    videoPlayer.classList.remove("hidden");
    audioPlayer.classList.add("hidden");
    audioPlayer.src = "";
  }

  const en = song.animeENName || "";
  const jp = song.animeJPName || "";
  let line1 = "";
  let line2 = "";
  if (titlePref.value === "English") {
    line1 = en || jp;
    line2 = (jp && jp !== en) ? jp : "";
  } else {
    line1 = jp || en;
    line2 = (en && en !== jp) ? en : "";
  }
  titleLine1.textContent = line1;
  titleLine2.textContent = line2;
  renderOtherAnswers();

  songNameEl.textContent = song.songName || "";
  songArtistEl.textContent = (song.artists && song.artists[0] && song.artists[0].names && song.artists[0].names[0]) || song.songArtist || "";
  songComposerEl.textContent = (song.composers && song.composers[0] && song.composers[0].names && song.composers[0].names[0]) || song.songComposer || "";
  songArrangerEl.textContent = (song.arrangers && song.arrangers[0] && song.arrangers[0].names && song.arrangers[0].names[0]) || song.songArranger || "";
  const diff = song.songDifficulty == null ? 0 : song.songDifficulty;
  songDifficultyEl.textContent = diff;
  songVintageEl.textContent = song.animeVintage || "";
  songTypeEl.textContent = song.songType || "";
  songCategoryEl.textContent = (typeof song.songCategory === "string" && song.songCategory.trim()) || "Uncategorized";
  animeTypeEl.textContent = (typeof song.animeType === "string" && song.animeType.trim()) || "Other";
  // genres and tags can be null, missing or empty: then the line is not shown at all
  const listText = v => (Array.isArray(v) ? v.filter(x => typeof x === "string" && x.trim()) : []).join(", ");
  const genresText = listText(song.genres);
  const tagsText = listText(song.tags);
  genresEl.textContent = genresText;
  tagsEl.textContent = tagsText;
  genresRow.classList.toggle("hidden", !genresText);
  tagsRow.classList.toggle("hidden", !tagsText);

  tabTitle = `${line1} • ${song.songName} • ${songArtistEl.textContent}`;

  const isLearned = learnedSet.has(song.amqSongId);
  learnedBadge.textContent = badgeText(song);
  learnedBadge.title = isTrackable(song) ? "" : UNMATCHED_NOTE;
  renderStats();
  updatePlayBtn();

  applyGuessMode(guessMode);

  updateSongCounter();

  if (playlistDirty) {
    playlistDirty = false;
    renderPlaylist();
  } else {
    updatePlaylistHighlight();
  }

  if (!initial && autoplay && !holdPlayback) {
    playCurrent();
  }
}

function playCurrent() {
  const song = getCurrentSong();
  if (!song) return;
  const isAudioVisible = !audioPlayer.classList.contains("hidden");
  const media = isAudioVisible ? audioPlayer : videoPlayer;

  media.currentTime = 0;

  if (randomSampleEnabled) {
    const length = song.songLength || 0;
    const sampleMode = Array.from(sampleModeRadios).find(r => r.checked)?.value || "off";
    const sampleDuration = Number(sampleDurationInput.value) || 20;

    let startTime = 0;
    if (sampleMode === "on") {
      if (length > sampleDuration + 20) {
        const maxStart = length - sampleDuration - 20;
        startTime = Math.random() * maxStart;
      } else if (length > 20) {
        const maxStart = length - 20;
        startTime = Math.random() * maxStart;
      } else {
        startTime = 0;
      }
    } else {
      if (length > 20) {
        const maxStart = length - 20;
        startTime = Math.random() * maxStart;
      } else {
        startTime = 0;
      }
    }
    media.currentTime = startTime;

    if (sampleMode === "on") {
      clearSampleTimer();
      sampleTimer = setTimeout(() => {
        songFinished();
      }, sampleDuration * 1000);
    }
  }

  media.play().catch(() => {});
}

function visibleMedia() {
  return !audioPlayer.classList.contains("hidden") ? audioPlayer : videoPlayer;
}

// P / the button: pause when playing, resume when paused, start the song (random sample rules included) if it never started
function togglePlayPause() {
  if (!getCurrentSong()) return;
  const media = visibleMedia();
  if (media.paused) {
    if (media.currentTime === 0) playCurrent();
    else media.play().catch(() => {});
  } else {
    media.pause();
  }
}

function updatePlayBtn() {
  const media = visibleMedia();
  const playing = !!getCurrentSong() && !media.paused && !media.ended;
  playPauseBtn.textContent = playing ? "⏸ Pause" : "▶ Play";
  playPauseBtn.disabled = !getCurrentSong();
}

function clearSampleTimer() {
  if (sampleTimer) {
    clearTimeout(sampleTimer);
    sampleTimer = null;
  }
}

/* --- PAUSE / RESUME CONTROL FOR SAMPLE MODE --- */
videoPlayer.addEventListener("pause", () => {
  clearSampleTimer();
});
audioPlayer.addEventListener("pause", () => {
  clearSampleTimer();
});

videoPlayer.addEventListener("play", () => {
  stampPlayed();
  restartSampleTimerIfNeeded();
});
audioPlayer.addEventListener("play", () => {
  stampPlayed();
  restartSampleTimerIfNeeded();
});

function restartSampleTimerIfNeeded() {
  const song = getCurrentSong();
  if (!song) return;

  const sampleMode = Array.from(sampleModeRadios).find(r => r.checked)?.value || "off";
  if (sampleMode !== "on") return;

  const sampleDuration = Number(sampleDurationInput.value) || 20;

  clearSampleTimer();
  sampleTimer = setTimeout(() => {
    songFinished();
  }, sampleDuration * 1000);
}
/* --- END PAUSE / RESUME CONTROL --- */

// Song or sample is over. A still hidden answer in guess mode is shown first, like a skipped wrong answer
function songFinished() {
  if (loopAudio) { playCurrent(); return; }
  if (noteSong && document.activeElement === noteBox) { noteHold = true; return; } // still typing a note
  if (advanceTimer) return; // a reveal is already counting down: let it finish
  const song = getCurrentSong();
  if (!song || !guessMode || !guessHidden) { goNext(true); return; }
  clearSampleTimer();
  closeAnswerDropdown();
  recordResult(song, false); // no right answer in time = miss
  applyGuessMode(false);
  setAnswerFeedback("", ""); // the reveal alone is enough
  clearTimeout(advanceTimer);
  advanceTimer = setTimeout(() => {
    if (getCurrentSong() === song) { goNext(true); if (autoFocusToggle.checked) answerInput.focus(); }
  }, revealSeconds() * 1000);
}

// Study mode: no going back or jumping around, and Next only once the answer is showing
const nextLocked = () => studying() && guessHidden;

function goNext(fromEnd = false) {
  if (!fromEnd && nextLocked()) return; // fromEnd = the app itself moving on
  clearSampleTimer();
  if (!filteredSongs.length) return;
  currentIndex++;
  if (currentIndex >= playedOrder.length) {
    playlistDirty = true;
    if (studying()) { applyFilters(); if (autoplay || fromEnd) playCurrent(); return; }
    if (shuffleEnabled) playedOrder = newShuffleOrder();
    currentIndex = 0;
  }
  loadCurrentSong(fromEnd);
  if (autoplay || fromEnd) {
    playCurrent();
  }
}

function goPrev() {
  if (studying()) return;
  clearSampleTimer();
  if (!filteredSongs.length) return;

  if (shuffleEnabled) {
    currentIndex--;
    if (currentIndex < 0) currentIndex = playedOrder.length - 1;
  } else {
    currentIndex--;
    if (currentIndex < 0) currentIndex = playedOrder.length - 1;
  }

  loadCurrentSong(false);
  if (autoplay) {
    playCurrent();
  }
}

// Notes live in the progress entry, so Export / Import progress carries them.
// An entry without a date does not affect Study today.
function setNote(song, text) {
  const id = song.amqSongId;
  srs[id] = srs[id] || { b: 0, c: 0, w: 0, L: 0 };
  if (text.trim()) srs[id].note = text;
  else delete srs[id].note;
  saveSrs();
}

const noteBox = document.getElementById("songNote");
let noteSong = null; // the song the box belongs to

// only shown once the answer is, so a note can't give it away
function showNote() {
  const song = getCurrentSong();
  noteSong = song && !guessHidden && isTrackable(song) ? song : null;
  noteBox.classList.toggle("hidden", !noteSong);
  noteBox.value = noteSong ? srs[noteSong.amqSongId]?.note || "" : "";
}

noteBox.addEventListener("input", () => {
  if (!noteSong) return;
  setNote(noteSong, noteBox.value);
  refreshActiveRowTag();
});
noteBox.addEventListener("keydown", (e) => {
  if (e.key === "Escape") { e.preventDefault(); noteBox.blur(); } // shortcuts work again
});
// writing a note pauses the countdown to the next song; leaving the box starts it again
let noteHold = false;
noteBox.addEventListener("focus", () => {
  if (advanceTimer) noteHold = true;
  clearTimeout(advanceTimer);
  advanceTimer = null;
});
noteBox.addEventListener("blur", () => {
  const song = getCurrentSong();
  if (!noteHold || !song || song !== noteSong) return;
  advanceTimer = setTimeout(() => {
    if (getCurrentSong() === song) { goNext(true); if (autoFocusToggle.checked) answerInput.focus(); }
  }, revealSeconds() * 1000);
});

function applyGuessMode(hidden) {
  guessHidden = !!hidden;
  videoPlayer.classList.toggle("blurred", guessHidden);
  audioPlayer.classList.toggle("blurred", guessHidden);
  songInfo.classList.toggle("blurred", guessHidden);
  guessOverlay.classList.toggle("hidden", !guessHidden);
  guessBtn.classList.toggle("hidden", !guessMode);
  updateTabTitle();
  prevBtn.disabled = studying();
  nextBtn.disabled = nextLocked();
  learnedBtn.disabled = unlearnBtn.disabled = studying();
  updatePlaylistHighlight();
  renderStats();
  showNote();
}

// Space / click toggles reveal <-> hide while guess mode is on
function toggleGuess() {
  if (!guessMode) return;
  if (guessHidden) recordResult(getCurrentSong(), false); // revealing = gave up (ignored if already answered right)
  applyGuessMode(!guessHidden);
}

function refreshActiveRowTag() {
  const song = getCurrentSong();
  const cur = playlistEl.querySelector(`.pl-row[data-pos="${currentIndex}"]`);
  if (song && cur) cur.innerHTML = rowInner(currentIndex, song, isMasked(currentIndex));
}

// The learned mark. L also schedules the song (see markLearned); K removes the mark, and the schedule too if the song was never studied.
// A song with no date (d) has not been studied yet, so Study today still treats it as new.
function setMark(song, L) {
  const id = song.amqSongId;
  srs[id] = srs[id] || { b: 0, c: 0, w: 0 };
  srs[id].L = L;
  delete srs[id].s;
  delete srs[id].p; // a mark set by hand is not provisional
  saveSrs(); refreshLearnedUI();
}

function markLearned() { // "Mark learned"
  const song = getCurrentSong();
  if (!song) return;
  if (!isTrackable(song)) { setAnswerFeedback(UNMATCHED_NOTE, "bad"); return; }
  resolvedThisPlay = true;
  const id = song.amqSongId, isNew = srs[id]?.d == null;
  if (!(srs[id]?.b >= 3)) { // keeps a later date
    setStep(id, 3);
    srs[id].d = today() + 7 + Math.floor(Math.random() * 50); // first review in 1 to 8 weeks, so bulk marking doesn't pile up
  }
  if (isNew) srs[id].f = 0; // doesn't use up today's new songs
  setMark(song, 1);
}

function unmarkLearned() { // "Unmark"
  const song = getCurrentSong();
  if (!song || !isTrackable(song)) return;
  resolvedThisPlay = true;
  const e = srs[song.amqSongId];
  if (e && !e.t && !(e.c + e.w)) { // never answered in Study today: forget it, so it counts as new again
    delete srs[song.amqSongId];
    if (e.note) setNote(song, e.note);
    saveSrs(); refreshLearnedUI();
    return;
  }
  setMark(song, 0);
}

function resetLearned() {
  if (!confirm("Reset all study progress?")) return;
  // notes survive a progress reset
  srs = Object.fromEntries(Object.entries(srs).filter(([, e]) => e.note)
    .map(([id, e]) => [id, { b: 0, c: 0, w: 0, L: 0, note: e.note }]));
  saveSrs();
  playlistDirty = true; applyFilters();
}

function downloadJSON(data, filename) {
  const blob = new Blob([JSON.stringify(data)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function exportLearned() {
  downloadJSON(srs, "study_progress.json");
}

// Today's set: songs already studied today, plus the ones still in the queue
function exportToday() {
  if (!studying()) return alert("Switch to Study today first.");
  const t = today();
  const done = allSongs.filter(s => isTrackable(s) && (srs[s.amqSongId]?.t === t || srs[s.amqSongId]?.f === t));
  const byId = new Map(done.concat(filteredSongs.filter(isTrackable)).map(s => [s.amqSongId, s]));
  if (!byId.size) return alert("No songs for today.");
  downloadJSON([...byId.values()].filter(passesExportFilters), "today_songs.json");
}

function importLearned(json) {
  if (json && typeof json === "object" && Object.values(json).every(e => e && typeof e.b === "number")) srs = json;
  else return;
  saveSrs();
  playlistDirty = true; applyFilters();
}

// Learned / to-learn exports follow the dub, rebroadcast and missing-media settings
function passesExportFilters(s) {
  if (ignoreMissingToggle.checked && !(s.HQ || s.MQ || s.audio)) return false;
  const rb = !!s.isRebroadcast;
  const dub = !!s.isDub;
  const rbMode = rebroadcastSelect.value;
  const dubMode = dubSelect.value;
  if (rbMode === "exclude" && rb) return false;
  if (rbMode === "only" && !rb) return false;
  if (dubMode === "exclude" && dub) return false;
  if (dubMode === "only" && !dub) return false;
  return true;
}

function downloadLearnedSongs() {
  const songs = allSongs.filter(s => learnedSet.has(s.amqSongId) && passesExportFilters(s));
  downloadJSON(songs, "learned_songs.json");
}

function downloadToLearnSongs() {
  const songs = allSongs.filter(s => !learnedSet.has(s.amqSongId) && passesExportFilters(s));
  downloadJSON(songs, "to_learn_songs.json");
}

function toggleTheme() {
  if (document.body.classList.contains("light")) {
    document.body.classList.remove("light");
    document.body.classList.add("dark");
  } else {
    document.body.classList.remove("dark");
    document.body.classList.add("light");
  }
  saveSettings();
}

// --- LOADING: our own song lists, or the results file AMQ exports after a quiz ---
// AMQ export: { roomName, startTime, songs: [{ songInfo: {...}, videoUrl, ... }] }. It is converted to the usual song format.
function isAmqExport(json) {
  return !!json && !Array.isArray(json) && Array.isArray(json.songs) && json.songs.some(x => x && x.songInfo);
}

function convertAmqExportSong(item) {
  const info = item && item.songInfo;
  if (!info) return null;
  const names = info.animeNames || {};
  const en = names.english || "";
  const jp = names.romaji || "";
  const known = new Set([en, jp]);
  const alts = [];
  [].concat(info.altAnimeNames || [], info.altAnimeNamesAnswers || []).forEach(n => {
    if (typeof n === "string" && n.trim() && !known.has(n) && !alts.includes(n)) alts.push(n);
  });
  // song type: type 1 / 2 / 3 + typeNumber -> "Opening 1" / "Ending 1" / "Insert Song"
  let songType = "";
  if (info.type === 3) songType = "Insert Song";
  else if (info.type === 1 || info.type === 2) songType = (info.type === 1 ? "Opening" : "Ending") + (info.typeNumber ? " " + info.typeNumber : "");
  // the export has one media file, as a full URL: keep the file name, the server is chosen in the settings
  const url = typeof item.videoUrl === "string" ? item.videoUrl : "";
  const file = url ? decodeURIComponent(url.split(/[?#]/)[0].split("/").pop() || "") : "";
  const isAudio = /\.mp3$/i.test(file);
  const diff = info.animeDifficulty == null ? NaN : Number(info.animeDifficulty);
  return {
    annId: info.annId != null ? info.annId : null,
    annSongId: info.annSongId != null ? info.annSongId : null,
    // the export has no amqSongId: the AMQ song id stands in for it (prefixed so it can never clash with a real amqSongId)
    amqSongId: info.annSongId != null ? "ann:" + info.annSongId : null,
    animeENName: en,
    animeJPName: jp,
    animeAltName: alts.length ? alts : null,
    animeVintage: info.vintage || null,
    genres: Array.isArray(info.animeGenre) ? info.animeGenre : null,
    tags: Array.isArray(info.animeTags) ? info.animeTags : null,
    animeType: info.animeType || null,
    songType,
    songName: info.songName || "",
    songArtist: info.artist || "",
    songComposer: (info.composerInfo && info.composerInfo.name) || "",
    songArranger: (info.arrangerInfo && info.arrangerInfo.name) || "",
    songDifficulty: isFinite(diff) ? Math.round(diff) : null,
    songCategory: null, // not in the export
    songLength: Number(item.videoLength) || 0,
    isDub: !!info.dub,
    isRebroadcast: !!info.rebroadcast,
    HQ: file && !isAudio ? file : null, // a single file: any quality choice falls back to it
    MQ: null,
    audio: file && isAudio ? file : null
  };
}

// The song list of a parsed JSON file, in the usual format, or null when it is neither format
function toSongList(json) {
  if (Array.isArray(json)) return json;
  if (isAmqExport(json)) {
    const list = json.songs.map(convertAmqExportSong).filter(Boolean);
    list.forEach(x => exportSongs.add(x));
    return list;
  }
  return null;
}

// --- EVENTS ---
async function loadSongFiles(files) {
  const loaded = [];
  const newSources = [];
  const newMap = new Map();
  for (const f of files) {
    try {
      const text = await f.text();
      const list = toSongList(JSON.parse(text));
      if (list) {
        const idx = newSources.length;
        newSources.push(f.name.replace(/\.json$/i, ""));
        for (const x of list) {
          loaded.push(x);
          if (x && typeof x === "object") newMap.set(x, idx);
        }
      }
    } catch (err) {
      console.error("Failed to parse", f.name, err);
    }
  }
  allSongs = loaded;
  resolveExportIds();
  sources = newSources;
  songSource = newMap;
  activeTab = -1;
  removedStack = [];
  genreState.clear(); // a new load starts with nothing toggled
  tagState.clear();
  rebuildAnswerIndex();
  rebuildFacets(true);
  rebuildSeasonRange();
  updateRemovedInfo();
  clearSearch();
  playlistDirty = true;
  applyFiltersQuietly();
}
fileInput.addEventListener("change", (e) => {
  const files = Array.from(e.target.files || []);
  if (files.length) loadSongFiles(files);
});

[
  serverSelect, qualitySelect, titlePref, autoplayToggle, loopToggle,
  randomSampleToggle, sampleDurationInput, guessModeToggle, shuffleToggle,
  ignoreMissingToggle, rebroadcastSelect, dubSelect,
  playModeSelect
].forEach(el => {
  el.addEventListener("change", () => {
    saveSettings();
    playlistDirty = true;
    applyFilters();
  });
});

sampleModeRadios.forEach(r => {
  r.addEventListener("change", () => {
    saveSettings();
  });
});

newOrderSelect.addEventListener("change", () => {
  try { localStorage.setItem("amqNewOrder", newOrderSelect.value); } catch (e) {}
  playlistDirty = true; applyFilters();
});
newPerDayInput.addEventListener("change", () => { saveSettings(); playlistDirty = true; applyFilters(); });
playModeSelect.addEventListener("change", () => {
});
[autoNextToggle, autoSkipWrongToggle, autoPickToggle, autoFocusToggle].forEach(el => el.addEventListener("change", saveSettings));
revealInput.addEventListener("change", () => { revealInput.value = revealSeconds(); saveSettings(); });
hideTabToggle.addEventListener("change", () => { saveSettings(); updateTabTitle(); });
fuzzyToggle.addEventListener("change", () => { saveSettings(); renderPlaylist(false); });

// Optional main database: only the names are kept, and only the answer index uses them
function updateDbInfo(msg) {
  if (!dbSongs.length) {
    dbInfo.textContent = msg || "Not loaded. Optional: adds every title to the answer suggestions and accepted answers. The playlist only uses the files above.";
    dbClearBtn.classList.add("hidden");
    return;
  }
  const ids = new Set();
  dbSongs.forEach(x => { if (x.amqSongId != null) ids.add(x.amqSongId); });
  dbInfo.textContent = `Loaded ${dbSongs.length} entries (${ids.size} songs). Used for answers only, the playlist is unchanged.`;
  dbClearBtn.classList.remove("hidden");
}

async function loadDbFiles(files) {
  dbInfo.textContent = "Loading…";
  const loaded = [];
  for (const f of files) {
    try {
      const list = toSongList(JSON.parse(await f.text()));
      if (list) {
        list.forEach(x => {
          if (x) loaded.push({ amqSongId: x.amqSongId, annSongId: x.annSongId, animeENName: x.animeENName, animeJPName: x.animeJPName, animeAltName: x.animeAltName });
        });
      }
    } catch (err) {
      console.error("Failed to parse", f.name, err);
    }
  }
  dbSongs = loaded;
  updateDbInfo("No valid song list found in the selected file(s).");
  const idsChanged = resolveExportIds(); // export songs can now be matched
  rebuildAnswerIndex();
  renderOtherAnswers();
  if (idsChanged) { playlistDirty = true; applyFiltersQuietly(); }
}
dbFileInput.addEventListener("change", (e) => {
  const files = Array.from(e.target.files || []);
  if (files.length) loadDbFiles(files);
});

dbClearBtn.addEventListener("click", () => {
  dbSongs = [];
  dbFileInput.value = "";
  updateDbInfo();
  const idsChanged = resolveExportIds();
  rebuildAnswerIndex();
  renderOtherAnswers();
  if (idsChanged) { playlistDirty = true; applyFilters(); }
});
playPauseBtn.addEventListener("click", () => togglePlayPause());
["play", "pause", "ended", "emptied"].forEach(ev => {
  videoPlayer.addEventListener(ev, updatePlayBtn);
  audioPlayer.addEventListener(ev, updatePlayBtn);
});
prevBtn.addEventListener("click", () => goPrev());
nextBtn.addEventListener("click", () => goNext(false));
learnedBtn.addEventListener("click", () => { if (!studying()) markLearned(); });
unlearnBtn.addEventListener("click", () => { if (!studying()) unmarkLearned(); });
resetLearnedBtn.addEventListener("click", () => resetLearned());
downloadLearnedBtn.addEventListener("click", () => downloadLearnedSongs());
downloadToLearnBtn.addEventListener("click", () => downloadToLearnSongs());
exportLearnedBtn.addEventListener("click", () => exportLearned());
document.getElementById("exportToday").addEventListener("click", () => exportToday());
importLearnedFile.addEventListener("change", async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    const text = await file.text();
    const json = JSON.parse(text);
    importLearned(json);
  } catch (err) {
    console.error("Import failed", err);
  }
});

themeToggle.addEventListener("click", toggleTheme);

// Guess mode: overlay click reveals, song info click toggles
guessOverlay.addEventListener("click", () => toggleGuess());
// song info is click-through while blurred, so listen on the parent card (media area excluded)
document.getElementById("card").addEventListener("click", (e) => {
  if (guessMode && !mediaWrapper.contains(e.target)) toggleGuess();
});

videoPlayer.addEventListener("ended", () => songFinished());
audioPlayer.addEventListener("ended", () => songFinished());

videoPlayer.addEventListener("volumechange", saveVolumeState);
audioPlayer.addEventListener("volumechange", saveVolumeState);

// Guess mode: clicking the video picture again re-hides (bottom strip is left to the player controls)
mediaWrapper.addEventListener("click", (e) => {
  if (!guessMode || guessHidden || e.target !== videoPlayer) return;
  const r = videoPlayer.getBoundingClientRect();
  if (e.clientY > r.bottom - 56) return;
  const wasPlaying = !videoPlayer.paused;
  toggleGuess();
  setTimeout(() => { if (wasPlaying && videoPlayer.paused) videoPlayer.play().catch(() => {}); }, 50);
});
guessBtn.addEventListener("click", () => toggleGuess());
undoRemoveBtn.addEventListener("click", () => undoRemove());
downloadCurrentBtn.addEventListener("click", () => downloadJSON(
  currentTabSongs(),
  activeTab >= 0 ? sources[activeTab] + "_edited.json" : "amq_songs_edited.json"
));
playlistTabs.addEventListener("click", (e) => {
  const x = e.target.closest(".tab-x");
  if (x) { removePlaylist(Number(x.dataset.close)); return; }
  const b = e.target.closest(".tab-main");
  if (b) setTab(Number(b.dataset.tab));
});
songTypeBox.addEventListener("click", (e) => {
  const b = e.target.closest(".tgl");
  if (!b) return;
  const t = b.dataset.s;
  if (songTypeOn.has(t)) songTypeOn.delete(t); else songTypeOn.add(t);
  b.classList.toggle("on", songTypeOn.has(t));
  saveSettings();
  playlistDirty = true;
  applyFilters();
});
animeTypeBox.addEventListener("click", (e) => {
  const b = e.target.closest(".tgl");
  if (!b) return;
  const t = b.dataset.t;
  if (animeTypeOn.has(t)) animeTypeOn.delete(t); else animeTypeOn.add(t);
  b.classList.toggle("on", animeTypeOn.has(t));
  saveSettings();
  playlistDirty = true;
  applyFilters();
});
categoryBox.addEventListener("click", (e) => {
  const b = e.target.closest(".tgl");
  if (!b) return;
  const c = b.dataset.c;
  if (categoryOn.has(c)) categoryOn.delete(c); else categoryOn.add(c);
  b.classList.toggle("on", categoryOn.has(c));
  saveSettings();
  playlistDirty = true;
  applyFilters();
});
[minDiffInput, maxDiffInput].forEach(el => el.addEventListener("change", onDiffChange));
diffReset.addEventListener("click", () => {
  minDiffInput.value = "0";
  maxDiffInput.value = "100";
  onDiffChange();
});
[seasonMinS, seasonMinY].forEach(el => el.addEventListener("change", () => onSeasonChange("min")));
[seasonMaxS, seasonMaxY].forEach(el => el.addEventListener("change", () => onSeasonChange("max")));
seasonReset.addEventListener("click", () => {
  rebuildSeasonRange();
  playlistDirty = true;
  applyFilters();
});
Object.keys(FACETS).forEach(kind => {
  const f = FACETS[kind];
  f.box.addEventListener("click", (e) => facetClick(kind, e));
  f.reset.addEventListener("click", () => facetReset(kind));
  f.search.addEventListener("input", () => renderFacetBox(kind));
  f.mode.addEventListener("change", () => {
    saveSettings();
    if (f.state.size) { playlistDirty = true; applyFilters(); }
  });
});
plTitlesToggle.addEventListener("change", () => renderPage());

// Paging
pgFirst.addEventListener("click", () => goToPage(0));
pgPrev.addEventListener("click", () => goToPage(playlistPage - 1));
pgNext.addEventListener("click", () => goToPage(playlistPage + 1));
pgLast.addEventListener("click", () => goToPage(Infinity));
pgInput.addEventListener("change", () => goToPage((Number(pgInput.value) || 1) - 1));
pageSizeSelect.addEventListener("change", () => {
  saveSettings();
  renderPlaylist(true);
});

// Playlist: click a row to jump to it
playlistEl.addEventListener("click", (e) => {
  const row = e.target.closest(".pl-row");
  if (!row) return;
  if (e.target.closest(".pl-note")) {
    const pos = Number(row.dataset.pos), song = songAtPosition(pos);
    const old = srs[song.amqSongId]?.note || "";
    const text = prompt(`Note for ${songTitle(song)} (max ${NOTE_MAX} characters)`, old);
    if (text === null) return;
    setNote(song, text.slice(0, NOTE_MAX));
    row.innerHTML = rowInner(pos, song, isMasked(pos));
    if (noteSong && noteSong.amqSongId === song.amqSongId) showNote();
    return;
  }
  if (e.target.closest(".pl-del")) {
    e.stopPropagation();
    removeSong(Number(row.dataset.pos));
    return;
  }
  jumpTo(Number(row.dataset.pos));
});

// Search events
searchInput.addEventListener("input", () => {
  if (searchFilter) {
    searchFilter = null;
    renderChip();
  }
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    renderDropdown();
    renderPlaylist(false);
  }, 200);
});
searchInput.addEventListener("focus", () => renderDropdown());
searchInput.addEventListener("keydown", (e) => {
  if (e.key === "ArrowDown") { e.preventDefault(); moveDropdownSelection(1); }
  else if (e.key === "ArrowUp") { e.preventDefault(); moveDropdownSelection(-1); }
  else if (e.key === "Enter") {
    e.preventDefault();
    if (ddSel >= 0) chooseSuggestion(ddSel);
    else closeDropdown();
  } else if (e.key === "Escape") {
    if (!searchDropdown.classList.contains("hidden")) closeDropdown();
    else clearSearch();
  }
});
searchDropdown.addEventListener("mousedown", (e) => {
  const item = e.target.closest(".dd-item");
  if (!item) return;
  e.preventDefault();
  chooseSuggestion(Number(item.dataset.i));
});

// Answer events
answerInput.addEventListener("input", () => {
  setAnswerFeedback("", "");
  clearTimeout(ansTimer);
  ansTimer = setTimeout(renderAnswerDropdown, 150);
});
answerInput.addEventListener("focus", () => renderAnswerDropdown());
answerInput.addEventListener("keydown", (e) => {
  if (e.key === "ArrowDown") { e.preventDefault(); moveAnswerSelection(1); }
  else if (e.key === "ArrowUp") { e.preventDefault(); moveAnswerSelection(-1); }
  else if (e.key === "Enter" && e.shiftKey) {
    e.preventDefault();
    skipSong();
  } else if (e.key === "Enter") {
    e.preventDefault();
    clearTimeout(ansTimer);
    if (autoPickToggle.checked) {
      const it = pickAutoSuggestion();
      if (it) answerInput.value = it.text;
      submitAnswer();
    } else if (ansSel >= 0) chooseAnswerSuggestion(ansSel); // first Enter picks, next Enter submits
    else submitAnswer();
  } else if (e.key === "Escape") {
    e.preventDefault();
    closeAnswerDropdown();
    answerInput.blur(); // shortcuts (Space, L, K, arrows) work again; Tab focuses it back
  }
});
answerDropdown.addEventListener("mousedown", (e) => {
  const item = e.target.closest(".dd-item");
  if (!item) return;
  e.preventDefault();
  chooseAnswerSuggestion(Number(item.dataset.i));
});
answerSubmit.addEventListener("click", () => submitAnswer());

document.addEventListener("click", (e) => {
  if (!searchWrap.contains(e.target)) closeDropdown();
  if (!answerWrap.contains(e.target)) closeAnswerDropdown();
});

document.addEventListener("keydown", (e) => {
  const t = e.target;
  // don't hijack keys while typing in a field
  if (t && (t.tagName === "SELECT" || t.tagName === "TEXTAREA" ||
      (t.tagName === "INPUT" && ["text", "number", "search"].includes(t.type)))) {
    return;
  }
  if (e.key === "Tab" && !e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey &&
      !(t && t.matches && t.matches("input, select, textarea, a"))) {
    e.preventDefault();
    answerInput.focus();
    return;
  }
  if (e.key === "Enter" && e.shiftKey) {
    e.preventDefault();
    skipSong();
    return;
  }
  if (e.code === "Space") {
    e.preventDefault();
    toggleGuess();
  } else if (e.key === "ArrowRight") {
    goNext(false);
  } else if (e.key === "ArrowLeft") {
    goPrev();
  } else if (e.key.toLowerCase() === "l") {
    if (!studying()) markLearned(); // study mode: only your answers count
  } else if (e.key.toLowerCase() === "k") {
    if (!studying()) unmarkLearned();
  } else if (e.key.toLowerCase() === "p" && !e.ctrlKey && !e.metaKey && !e.altKey) {
    togglePlayPause();
  }
});

// Colour the Learned / To learn badge from its text, whichever code path changed it
new MutationObserver(() => {
  const t = learnedBadge.textContent;
  learnedBadge.dataset.state = t === "Learned" ? "learned" : t === "To learn" ? "to-learn" : "unmatched";
}).observe(learnedBadge, { childList: true, characterData: true, subtree: true });

// The shortcuts popover closes when you click elsewhere
document.addEventListener("click", (e) => {
  const d = document.querySelector("details.shortcuts");
  if (d && d.open && !d.contains(e.target)) d.open = false;
});

// Video height as a share of the screen height; the song info card takes the remaining width
function applyVideoSize() {
  document.body.style.setProperty("--video-h", videoSizeSelect.value || "40vh");
}
videoSizeSelect.addEventListener("change", () => { applyVideoSize(); saveSettings(); });

// Text size and row height of the answer suggestions, for smaller screens (or for reading them more easily)
const SUGGESTION_SIZES = { s: ["0.86rem", "0.26rem"], m: ["1.02rem", "0.5rem"], l: ["1.2rem", "0.62rem"] };
function applySuggestionSize() {
  const [font, pad] = SUGGESTION_SIZES[suggestionSizeSelect.value] || SUGGESTION_SIZES.m;
  document.body.style.setProperty("--dd-font", font);
  document.body.style.setProperty("--dd-pad", pad);
  if (!answerDropdown.classList.contains("hidden")) placeDropdown(answerDropdown);
}
suggestionSizeSelect.addEventListener("change", () => { applySuggestionSize(); saveSettings(); });

// --- REMEMBERED FOLDERS (Chrome / Edge) ---
// Only the folder handle is stored (IndexedDB); the files are read fresh on every load
function folderStore(mode, run) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open("amqFolders", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("h");
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result, tx = db.transaction("h", mode), req = run(tx.objectStore("h"));
      tx.oncomplete = () => { db.close(); resolve(req.result); };
      tx.onabort = () => { db.close(); reject(tx.error); };
    };
  });
}

async function setupFolder(key, load) {
  if (!window.showDirectoryPicker) return; // unsupported browser: the file inputs still work
  const box = document.getElementById(key + "Folder");
  const info = box.querySelector("[data-info]");
  const btn = act => box.querySelector(`[data-act="${act}"]`);
  let handle = null;
  const show = msg => {
    btn("pick").textContent = handle ? "Change folder" : "Choose folder";
    btn("reload").classList.toggle("hidden", !handle);
    btn("forget").classList.toggle("hidden", !handle);
    info.textContent = msg || (handle ? "Folder: " + handle.name : "");
  };
  // ask = true only from a click, where the browser allows a permission prompt
  const read = async ask => {
    if (!handle) return;
    try {
      let state = await handle.queryPermission({ mode: "read" });
      if (state !== "granted" && ask) state = await handle.requestPermission({ mode: "read" });
      if (state !== "granted") { show(`Folder: ${handle.name}. Click "Reload folder" to allow access.`); return; }
      const files = [];
      for await (const entry of handle.values()) {
        if (entry.kind === "file" && /\.json$/i.test(entry.name)) files.push(await entry.getFile());
      }
      files.sort((a, b) => a.name.localeCompare(b.name));
      if (!files.length) { show(`No JSON files in "${handle.name}".`); return; }
      await load(files);
      show(`Folder: ${handle.name} (${files.length} JSON file(s) read)`);
    } catch (err) {
      console.error("Folder read failed", err);
      show(`Could not read "${handle.name}". Choose the folder again.`);
    }
  };
  btn("pick").addEventListener("click", async () => {
    try { handle = await window.showDirectoryPicker({ id: "amq-" + key }); }
    catch (err) { return; } // cancelled
    try { await folderStore("readwrite", st => st.put(handle, key)); }
    catch (err) { console.error("Folder not saved", err); }
    show();
    await read(true);
  });
  btn("reload").addEventListener("click", () => read(true));
  btn("forget").addEventListener("click", async () => {
    handle = null;
    show();
    try { await folderStore("readwrite", st => st.delete(key)); } catch (err) { console.error(err); }
  });
  box.classList.remove("hidden");
  try { handle = (await folderStore("readonly", st => st.get(key))) || null; } catch (err) { console.error(err); }
  show();
  await read(false);
}

// --- INIT ---
loadSettings();
syncShuffleToggle();
applyVideoSize();
applySuggestionSize();
loadSrs();
try { newPerDayInput.value = localStorage.getItem("amqNewPerDay") || 25; } catch (e) {}
try { newOrderSelect.value = localStorage.getItem("amqNewOrder") || "easy"; } catch (e) {}
loadVolumeState();
renderCategoryBox();
renderAnimeTypeBox();
renderSongTypeBox();
rebuildFacets(false);
updateDiffInfo();
applyFilters();
// database first, so exported results can be matched when the playlists load
setupFolder("db", loadDbFiles).then(() => setupFolder("songs", loadSongFiles));
