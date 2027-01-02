import React, { useState, useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import { Sparkles, Volume2, VolumeX, RotateCcw, Smartphone, X, Play, Pause, SkipForward, SkipBack, Eraser } from 'lucide-react';
import duckImg from './assets/duck.jpg';
import appleImg from './assets/apple.jpg';
import bananaImg from './assets/banana.jpg';
import grapeImg from './assets/grape.jpg';
import watermelonImg from './assets/watermelon.jpg';
import strawberryImg from './assets/strawberry.jpg';
import tangerineImg from './assets/tangerine.jpg';
import peachImg from './assets/peach.jpg';
import melonImg from './assets/melon.jpg';
import pineappleImg from './assets/pineapple.jpg';
import cherryImg from './assets/cherry.jpg';
import blueberryImg from './assets/blueberry.jpg';
import carrotImg from './assets/carrot.jpg';
import broccoliImg from './assets/broccoli.jpg';
import cornImg from './assets/corn.jpg';
import sweetPotatoImg from './assets/sweet_potato.jpg';
import potatoImg from './assets/potato.jpg';
import tomatoImg from './assets/tomato.jpg';
import cucumberImg from './assets/cucumber.jpg';
import eggplantImg from './assets/eggplant.jpg';
import pearImg from './assets/pear.jpg';
import kiwiImg from './assets/kiwi.jpg';
import lemonImg from './assets/lemon.jpg';
import mangoImg from './assets/mango.jpg';
import persimmonImg from './assets/persimmon.jpg';
import plumImg from './assets/plum.jpg';
import { VOICE, FEED_PRAISE_COUNT, attachJosa, formatSpokenKoreanText, voiceKey } from './voiceLines.js';
import VOICE_INDEX from './voiceIndex.json';
import openPage from './openPage.jsx';   // 메뉴 화면은 열 때만 불러온다
const AquariumGame = openPage(() => import('./AquariumGame.jsx'));
const FarmGame = openPage(() => import('./FarmGame.jsx'));
const TrainGame = openPage(() => import('./TrainGame.jsx'));
const GardenGame = openPage(() => import('./GardenGame.jsx'));
const LottoGacha = openPage(() => import('./LottoGacha.jsx'));
import PaintMotion from './PaintMotion.jsx';
const StoryBook = openPage(() => import('./StoryBook.jsx'));
const PhoneCall = openPage(() => import('./PhoneCall.jsx'));
const BirthdayParty = openPage(() => import('./BirthdayParty.jsx'));
const KitchenGame = openPage(() => import('./KitchenGame.jsx'));
const HospitalGame = openPage(() => import('./HospitalGame.jsx'));
import { AccountButton } from './LoginGate.jsx';
const AdventureGame = openPage(() => import('./AdventureGame.jsx'));   // 3D(three.js)라 열 때만 불러온다
const BathGame = openPage(() => import('./BathGame.jsx'));   // 3D 목욕 놀이도 열 때만 불러온다
const ShopGame = openPage(() => import('./ShopGame.jsx'));
import { settleBranches } from './branchData.js';
import { settleRent } from './rentData.js';
import { backTab, reopen } from './graphicsReset.js';
import { checkPics } from './dropPics.js';
import { loadShop, MART_LV } from './shopData.js';
import MartMark, { MART_HUE } from './MartMark.jsx';
const RoomGame = openPage(() => import('./RoomGame.jsx'), '집으로 가는 중이에요');   // 유나의 방(3D)도 열 때만 불러온다
const TownGame = openPage(() => import('./TownGame.jsx'));
const RadishGame = openPage(() => import('./RadishGame.jsx'));
const DanceGame = openPage(() => import('./DanceGame.jsx'));   // 💃 율동 (노래 + 가사 + 춤추는 캐릭터)
const LearnGames = openPage(() => import('./LearnGames.jsx'));   // 📚 배움터 놀이 (어디 있지? · 하나 둘 셋 · 무슨 색?)
import STORY_VOICE_INDEX from './storyVoiceIndex.json';

// 남성 아나운서 음성 MP3가 준비된 문장 키 목록 (npm run voices 로 생성)
const VOICE_KEYS = new Set(VOICE_INDEX);
// 🌙 그림책은 부드러운 여성 목소리(ko-KR-SunHiNeural) MP3 를 따로 쓴다 (scripts/generate-story-voices.mjs)
const STORY_VOICE_KEYS = new Set(STORY_VOICE_INDEX);
const storyClipUrl = (text) => { const key = voiceKey(text); return STORY_VOICE_KEYS.has(key) ? `/story-voice/${key}.mp3` : null; };
const voiceClipUrl = (text) => {
  const key = voiceKey(text);
  return VOICE_KEYS.has(key) ? `/voice/${key}.mp3` : null;
};
// 미리 만든 MP3 가 없는 문장(아이가 직접 지은 물고기 이름 인사 등)을 같은 남성 아나운서 목소리로 만들어 주는 서버
// (supabase/functions/baby-voice, baby-play-studio 전용 Supabase 프로젝트). 비어 있으면 기기 음성으로 읽는다.
const REMOTE_VOICE_API = 'https://auaygojvfrvxmaerzmzi.supabase.co/functions/v1/baby-voice';
const remoteVoiceUrl = (text) => (REMOTE_VOICE_API && text && text.length <= 60 ? `${REMOTE_VOICE_API}?text=${encodeURIComponent(text)}` : null);
const isRemoteVoice = (url) => !!REMOTE_VOICE_API && url.startsWith(REMOTE_VOICE_API);
const REMOTE_VOICE_CACHE = 'bps-voice-v1';   // 한 번 받은 이름 음성은 기기에 저장 (다음부터 서버·인터넷 없이 재생)

const MASTER_GAIN = 2.2;   // 마스터 출력 증폭 (압축기 뒤, 약 +7dB)
const IS_IOS_DEVICE = typeof navigator !== 'undefined' && (/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));

// --- 실제 동물 울음소리 MP3 재생 사운드 엔진 ---
class BabySoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.currentAudio = null;
    this.audioCache = new Map();
    this.voiceBufferCache = new Map();
    this.currentVoiceSource = null;
    this.voicePlayToken = 0;
    // 화면 전환/모달 닫기 때마다 증가 → 이전 화면에서 예약된 음성 타이머 무효화
    this.sceneEpoch = 0;
    this.isAudioUnlocked = false;

    // 📱 iOS Safari 비동기 타이머 오디오 차단 원천 해결용 전역 싱글톤 Audio 객체
    if (typeof window !== 'undefined') {
      try {
        this.sharedVoiceAudio = new Audio();
        this.sharedVoiceAudio.preload = 'auto';
      } catch (e) {
        this.sharedVoiceAudio = null;
      }
    } else {
      this.sharedVoiceAudio = null;
    }
  }

  init() {
    if (!this.ctx) {
      // 📱 iOS 16.4+: 무음 스위치/모드에서도 Web Audio 음성이 들리도록 재생 세션으로 지정 (마이크를 쓴 뒤로는 브라우저에 맡김)
      this.applySession();
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx) {
      const st = this.ctx.state;
      if (st === 'suspended' || st === 'interrupted') {
        this.applySession();
        this.ctx.resume().catch(() => { });
      }
    }

    // 📱 iOS Safari 제스처 언락 (사용자 터치 시 1회 무음 활성화)
    if (this.sharedVoiceAudio && !this.isAudioUnlocked && !this.elementVoiceOn) {   // <audio> 로 음성을 트는 중이면 건드리지 않는다
      try {
        const silent = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
        this.sharedVoiceAudio.src = silent;
        const p = this.sharedVoiceAudio.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            this.isAudioUnlocked = true;
            if (this.sharedVoiceAudio.src === silent) this.sharedVoiceAudio.pause();
          }).catch(() => { });
        }
      } catch (e) { }
    }
  }

  // 🔊 모든 Web Audio 소리(안내 음성·실로폰·효과음)가 나가는 마스터 출력: 압축기로 큰 소리를 눌러 두고 전체를 키운다
  //    (휴대폰·태블릿 스피커에서 작게 들려서). AudioContext 를 새로 만들면 출력도 새로 만든다
  //    (elementMode 에서는 Web Audio 를 스피커로 내지 않는다: 안내 음성·효과음 모두 WAV 로 만들어 <audio> 로)
  out() {
    const ctx = this.ctx;
    if (this._out && this._outCtx === ctx) return this._out;
    this._gate = ctx.createGain(); this._gate.gain.value = this.muted ? 0 : 1; this._gate.connect(ctx.destination);   // 음소거 문: 소리는 계속 흐르고 여기서만 막는다 (setMuted)
    this._tap = ctx.createAnalyser(); this._tap.fftSize = 2048; this._tap.connect(this._gate); this._zero = 0;   // 정말 소리가 나가고 있는지 보는 곳 (watch)
    this._out = this._master(ctx, this._tap); this._outCtx = ctx;
    return this._out;
  }
  // 🔇 음소거: 나오던 소리를 멈추지 않고 출력만 막는다. 그래서 다시 켜면 나오던 음성·배경 소리·노래가 그대로 이어진다
  //    (예전에는 음소거 중에 시작된 소리가 아예 재생되지 않아, 소리를 켜도 한참 조용했다). 버튼을 누른 그 터치 안에서 부를 것
  setMuted(on) {
    if (this.muted === on) return;
    this.muted = on;
    if (on) cancelNativeSpeech(); else { this.onUserGesture(); if (IS_IOS_DEVICE && this.ctx && !this.elementMode) this._renewCtx(); }   // 아이패드: 소리를 다시 켜면 소리 장치도 새로 만든다 (겉으로는 멀쩡한데 벙어리가 된 것까지 되살아나게)
    if (this._gate && this._outCtx === this.ctx) this._gate.gain.value = on ? 0 : 1;
    [this.sharedVoiceAudio, this.currentAudio, ...(this.fxPool || []), ...(this.tracked || [])].forEach(a => { if (a) a.muted = on; });
    this.syncAmbience();
    if (!on) this.playXylophone(784, 0.5);   // 켜졌다는 소리
  }
  // 게임이 따로 만든 <audio>(노래·자장가)도 음소거를 따르게 맡긴다
  track(a) {
    a.muted = this.muted;
    this.tracked = [...(this.tracked || []).filter(q => q !== a), a].slice(-16);
    return a;
  }
  _master(ctx, dest) {
    try {
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -20; comp.knee.value = 12; comp.ratio.value = 4;
      comp.attack.value = 0.003; comp.release.value = 0.2;
      const gain = ctx.createGain();
      gain.gain.value = MASTER_GAIN;
      comp.connect(gain); gain.connect(dest);
      return comp;
    } catch (e) { return dest; }
  }

  // 📱 iOS 오디오 세션: 평소엔 'playback'(무음 스위치를 켜도 소리 남, 가장 큼).
  //    마이크가 켜져 있는 동안만 'auto'(브라우저에 맡김 → 녹음 가능). 'auto' 로 계속 두면 아이패드가 통화용 음량으로 남아 소리가 작았다.
  //    (마이크를 쓴 뒤 Web Audio 가 스피커로 소리를 못 내는 문제는 elementMode 로 우회)
  applySession() {
    const want = this.micOpen ? 'auto' : 'playback';
    try { if (navigator.audioSession && navigator.audioSession.type !== want) navigator.audioSession.type = want; } catch (e) { }
  }
  // 마이크를 열기 직전에 부른다
  beforeMic() {
    this.micUsed = true;
    this.micOpen = true;
    this.applySession();
  }
  // 마이크를 닫은 뒤에 부른다
  afterMic() {
    this.micOpen = false;
    this.applySession();
  }

  // 📱 iOS·iPadOS: 마이크를 쓰고 나면(전화 놀이) 기존 AudioContext 가 겉으로는 살아 있어도 소리가 안 날 때가 있다
  //    → AudioContext 를 새로 만들어 다시 잠금 해제한다 (탭을 누른 터치 안에서 부르면 바로 살아난다)
  //    그래도 아이패드에서는 새 AudioContext 도 'running' 인데 소리가 안 났다 → 그 뒤로는 elementMode 로
  //    (안내 음성·효과음 모두 크게 만든 WAV 를 보통 <audio> 로. Web Audio 를 스트림으로 <audio> 에 흘려 보내면 통화 음량이 되어 작았다)
  resetAfterMic() {
    this.micUsed = true;
    this.micOpen = false;
    if (IS_IOS_DEVICE) this.elementMode = true;
    this.applySession();
    const old = this.ctx; this.ctx = null;
    if (old) { try { old.close().catch(() => { }); } catch (e) { } }
    this.isAudioUnlocked = false;
    this.init();
    if (this.elementMode) this._unlockFxPool();   // 터치 안에서 효과음용 <audio> 를 미리 깨워 둔다
  }

  // 📱 화면을 터치할 때마다 (App 의 전역 터치 핸들러). 터치 안에서만 AudioContext 를 확실히 깨울 수 있다.
  //    iPadOS: 전화 놀이(마이크)를 쓰고 나오면 AudioContext 가 resume() 해도 영영 깨어나지 않을 때가 있다
  //    (<audio> 로 트는 동물 울음소리·동요는 나는데 Web Audio 소리만 안 남) →
  //    지난 터치에서 깨웠는데도 아직 멈춰 있으면, 이번 터치 안에서 새로 만든다
  //    (한 번 탭하면 touchstart·pointerdown·click 이 모두 오므로, 깨우기를 시도하고 0.6초 넘게 지난 뒤의 터치에서만 새로 만든다)
  //    (아이패드는 손을 대는 순간(touchstart·pointerdown)은 '사용자 동작'으로 치지 않고 손을 뗄 때(touchend·click)만 쳐 준다.
  //     끌어서 노는 화면에서는 click 이 아예 안 올 수 있어 touchend 도 꼭 들어야 한다)
  onUserGesture(e) {
    this.init();
    if (e && (e.type === 'touchstart' || (e.type === 'pointerdown' && e.pointerType !== 'mouse'))) return;
    if (!this.gestured) { this.gestured = true; window.dispatchEvent(new Event('bps-sound-ready')); }
    this._playPending();
    if (this.elementMode) this._unlockFxPool();   // 효과음용 <audio> 를 터치 안에서 깨워 둔다
    const ctx = this.ctx;
    const now = Date.now();
    // 'running' 이라는데 시계가 멈춰 있으면(아이패드에서 가끔) 죽은 것 → 아래에서 새로 만든다
    const C = this.clock, stuck = !!ctx && ctx.state === 'running' && !!C && C.ctx === ctx && now - C.at > 600 && ctx.currentTime === C.t;
    if (ctx && (!C || C.ctx !== ctx || now - C.at > 600)) this.clock = { ctx, at: now, t: ctx.currentTime };
    if (!ctx || (ctx.state === 'running' && !stuck && !this.suspect)) { this.wakeTry = null; return; }
    if (stuck || this.suspect) this.wakeTry = { ctx, at: 0 };
    if (!this.wakeTry || this.wakeTry.ctx !== ctx) { this.wakeTry = { ctx, at: now }; return; }   // init() 이 방금 resume() 을 불렀다
    if (now - this.wakeTry.at < 600) return;
    this._renewCtx();
  }
  _renewCtx() {
    const old = this.ctx, AudioCtx = window.AudioContext || window.webkitAudioContext; this.suspect = false;
    try { if (old) old.close().catch(() => { }); } catch (e) { }
    try { this.ctx = new AudioCtx(); } catch (e) { this.ctx = null; this.wakeTry = null; return; }
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => { });
    this.wakeTry = { ctx: this.ctx, at: Date.now() };
    if (this.ambUrl) this.startAmbience(this.ambUrl, this.ambVol);   // 새로 만든 AudioContext 에서 배경 소리를 다시 잇는다
  }
  // 🖤 아이패드는 메모리가 모자라면 그래픽을 껐다 켠다(화면이 잠깐 검어짐). 소리도 같은 곳에서 나가기 때문에 AudioContext 가
  //    'running' 인 채로 벙어리가 된다 → 다음에 손을 뗄 때 새로 만든다. 시계까지 멈췄으면 기다리지 않고 바로 만든다
  graphicsLost() {
    const ctx = this.ctx; if (!ctx) return; this.suspect = true; this.isAudioUnlocked = false; this.fxPoolUnlocked = false;
    const t = ctx.currentTime; setTimeout(() => { if (this.ctx === ctx && this.suspect && (ctx.state !== 'running' || ctx.currentTime === t)) this._renewCtx(); }, 700);
  }
  // 🩺 1초마다 소리 장치가 살아 있는지 본다: 멈췄거나(시계가 안 감) 음성이 나오는 중인데 출력이 계속 비어 있으면 새로 만든다.
  //    새로 만들어도 손가락이 닿아야 켜지는 기기에서는 '화면을 누르면 소리가 나요' 안내를 띄운다 (bps-sound-lost → App 의 needTap)
  watch() {
    const ctx = this.ctx, now = Date.now(), W = this.pulse; this.pulse = null;
    if (!ctx || !this.gestured || this.elementMode || this.micOpen || document.hidden) return;
    this.pulse = { ctx, at: now, t: ctx.currentTime };
    if (ctx.state === 'running') {
      if (this.lost) { this.lost = 0; window.dispatchEvent(new Event('bps-sound-ready')); }
      const same = W && W.ctx === ctx && now - W.at > 700 && now - W.at < 4000, stopped = same && ctx.currentTime === W.t;
      if (stopped) { this.stops = (this.stops || 0) + 1; if (this.stops > 1) { this.stops = 0; this._renewCtx(); } return; }
      this.stops = 0;
      if (!this.currentVoiceSource || !this._tap || this._outCtx !== ctx) { this._zero = 0; return; }
      const d = this._tapData = this._tapData || new Float32Array(2048); this._tap.getFloatTimeDomainData(d); let live = false, broken = false; for (const v of d) { if (v !== v) broken = true; else if (v !== 0) live = true; }
      this._zero = live && !broken ? 0 : this._zero + 1; if (broken || this._zero > 3) { this._zero = 0; this._renewCtx(); }
      return;
    }
    ctx.resume().catch(() => { }); this.lost = (this.lost || 0) + 1; if (this.lost === 2) window.dispatchEvent(new Event('bps-sound-lost'));
  }
  // 🐶 짧은 울음소리를 다른 소리와 같은 길(Web Audio)로 튼다. 아이패드에서는 <audio> 를 따로 틀면 그것이 끝날 때 나머지 소리까지 멎는 일이 있어서
  //    (반려동물을 데려오면 소리가 꺼지던 문제), 3D 놀이의 동물 소리는 이걸로. 못 풀면 예전 방식
  async playCry(item) {
    if (this.muted) return; if (this.elementMode) { this.playItemSound(item); return; }
    const n = this.cryNo = (this.cryNo || 0) + 1, buf = await this.getVoiceBuffer(item.soundUrl || `/sounds/${item.id}.mp3`, 6000); if (n !== this.cryNo || this.muted) return;
    if (!buf) { this.playItemSound(item); return; }
    try { if (this.cry) this.cry.stop(); } catch (e) { }
    try { const ctx = this.ctx, s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf; g.gain.value = 0.7; s.connect(g); g.connect(this.out()); s.start(); this.cry = s; } catch (e) { }
  }
  // 🔔 첫 터치 전에는 브라우저가 소리를 막는다. 그때 막힌 안내 음성을 버리지 않고 두었다가 처음 만졌을 때 들려준다 (그 사이 새 음성이 나오면 그만둠)
  _playPending() {
    const p = this.pending; if (!p) return; this.pending = null; let n = 0;
    const go = () => { if (this.voicePlayToken !== p.token || this.sceneEpoch !== p.epoch) return; if (this.elementMode || (this.ctx && this.ctx.state === 'running')) this.playVoiceClip(p.url, p.fallbackFn); else if (++n < 15) setTimeout(go, 100); else this.pending = p; };
    setTimeout(go, 120);
  }

  // 📱 iOS Safari AudioContext가 suspended 상태일 때 resume 완료 후 반환 (깨어나지 않아도 0.4초 넘게 기다리지 않음)
  async ensureAudioContext() {
    this.init();
    if (this.ctx && this.ctx.state !== 'running') {
      try {
        await Promise.race([this.ctx.resume(), new Promise(r => setTimeout(r, 400))]);
      } catch (e) { }
    }
    return this.ctx;
  }

  // 앱 진입 시 모든 동물 울음소리를 백그라운드에서 사전 프리로드 및 메모리 캐싱 (딜레이 0초 달성)
  preloadItemSounds(items) {
    items.forEach(item => {
      const url = item.soundUrl;
      if (url && !this.audioCache.has(url)) {
        try {
          const audio = new Audio(url);
          audio.preload = 'auto';
          audio.load();
          this.audioCache.set(url, audio);
        } catch (e) { }
      }
    });
  }

  // 실제 동물 녹음 MP3 파일 재생 (지연 없는 0초 반응)
  playItemSound(item) {
    if (this.muted) return;
    this.init();

    try {
      if (this.currentAudio) {
        this.currentAudio.pause();
        this.currentAudio.currentTime = 0;
      }

      const id = item.id;
      const idCap = id.charAt(0).toUpperCase() + id.slice(1);
      const idUpper = id.toUpperCase();

      const candidates = item.soundUrl
        ? [item.soundUrl, `/sounds/${id}.mp3`, `/sounds/${idCap}.mp3`, `/sounds/${idUpper}.mp3`]
        : [`/sounds/${id}.mp3`, `/sounds/${idCap}.mp3`, `/sounds/${idUpper}.mp3`, `/songs/${id}.mp3`].filter(Boolean);

      const tryNext = (index) => {
        if (index >= candidates.length) return;
        const src = candidates[index];
        let audio;

        if (this.audioCache.has(src)) {
          audio = this.audioCache.get(src).cloneNode(true);
        } else {
          audio = new Audio(src);
        }

        audio.volume = 1;
        this.track(audio);
        audio.currentTime = 0;
        audio.play().then(() => {
          this.currentAudio = audio;
        }).catch(() => {
          tryNext(index + 1);
        });
      };
      tryNext(0);
    } catch (e) { }
  }

  // 🎙️ 현재 재생 중인 음성 사운드 즉시 정지
  stopVoice() {
    this.voicePlayToken++;
    if (this.currentVoiceSource) {
      try {
        this.currentVoiceSource.onended = null;
        this.currentVoiceSource.stop();
      } catch (e) { }
      this.currentVoiceSource = null;
    }
    if (this.elementVoiceOn && this.sharedVoiceAudio) {
      this.elementVoiceOn = false;
      try { this.sharedVoiceAudio.onended = this.sharedVoiceAudio.onerror = null; this.sharedVoiceAudio.pause(); } catch (e) { }
    }
    cancelNativeSpeech();
  }

  // Web Audio 가 멈춰 있을 때(아이패드에서 전화 놀이 뒤 등) 음성 MP3 를 <audio> 로 대신 튼다. 못 틀면 false
  _playUrlViaElement(url, token, onEnded = null) {
    const a = this.sharedVoiceAudio;
    if (!a || this.voicePlayToken !== token) return Promise.resolve(false);
    return new Promise((resolve) => {
      try {
        this.elementVoiceOn = true;
        a.onended = () => { if (this.voicePlayToken === token) { this.elementVoiceOn = false; if (onEnded) onEnded(); } };
        a.onerror = () => resolve(false);
        a.volume = 1;
        a.muted = this.muted;
        a.src = url;
        const p = a.play();
        if (p && typeof p.then === 'function') p.then(() => resolve(true), () => { this.elementVoiceOn = false; resolve(false); });
        else resolve(true);
      } catch (e) { this.elementVoiceOn = false; resolve(false); }
    });
  }

  // 🎬 화면 전환/모달 닫기: 음성 정지 + 이전 화면에서 later()로 예약한 음성/진행 타이머 무효화
  interruptVoice() {
    this.sceneEpoch++;
    this.stopVoice();
  }

  // 현재 화면이 유지될 때만 실행되는 setTimeout (화면을 떠나면 자동 취소)
  later(fn, ms) {
    const epoch = this.sceneEpoch;
    return setTimeout(() => {
      if (this.sceneEpoch === epoch) fn();
    }, ms);
  }

  // 🎙️ Safari / iOS WebKit 호환 decodeAudioData 헬퍼 (Promise + Callback + 1.5s 타임아웃 안전가드)
  async decodeAudio(arrayBuffer, maxMs = 1500) {
    await this.ensureAudioContext();
    if (!this.ctx) return null;
    // 풀기는 재생용 AudioContext 상태와 상관없는 OfflineAudioContext 로 (재생용이 멈춰 있어도 풀 수 있게)
    const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!this.decodeCtx && OAC) { try { this.decodeCtx = new OAC(1, 1, this.ctx.sampleRate || 44100); } catch (e) { this.decodeCtx = null; } }
    const decoder = this.decodeCtx || this.ctx;
    return new Promise((resolve) => {
      let isSettled = false;
      // 📱 iOS Safari AudioContext suspended 상태 시 decodeAudioData 무한 프리징 방지용 안전 타이머
      const timer = setTimeout(() => {
        if (!isSettled) {
          isSettled = true;
          resolve(null);
        }
      }, maxMs);

      const onSuccess = (decoded) => {
        if (!isSettled) {
          isSettled = true;
          clearTimeout(timer);
          resolve(decoded);
        }
      };
      const onError = () => {
        if (!isSettled) {
          isSettled = true;
          clearTimeout(timer);
          resolve(null);
        }
      };

      try {
        // Safari는 원본 ArrayBuffer를 detach할 수 있으므로 slice(0) 사본 전달
        const copy = arrayBuffer.slice(0);
        const res = decoder.decodeAudioData(copy, onSuccess, onError);
        if (res && typeof res.then === 'function') {
          res.then(onSuccess).catch(onError);
        }
      } catch (err) {
        onError();
      }
    });
  }

  // 풀어 둔 음성은 1초에 0.2~0.4MB 라 끝없이 모으면 아이패드 메모리가 모자란다: 24MB 를 넘으면 오래된 것부터 버린다 (다시 쓸 때 저장된 파일에서 금방 푼다)
  _trimVoices() {
    const size = (b) => b.length * b.numberOfChannels * 4, seen = new Set(this.voiceBufferCache.values()); let sum = 0; seen.forEach(b => { sum += size(b); });
    for (const b of seen) { if (sum <= 24e6 || seen.size < 2) break; seen.delete(b); sum -= size(b); this.voiceBufferCache.forEach((v, k) => { if (v === b) this.voiceBufferCache.delete(k); }); }
  }

  // 🎙️ Web Audio API 버퍼 캐싱 및 디코딩 (아이패드 딜레이 0초 보장)
  async getVoiceBuffer(url, maxMs = 1500) {
    if (this.voiceBufferCache.has(url)) {
      return this.voiceBufferCache.get(url);
    }
    const fullUrl = (typeof window !== 'undefined' && url.startsWith('/') && !url.startsWith('//'))
      ? (window.location.origin + url)
      : url;
    if (this.voiceBufferCache.has(fullUrl)) {
      return this.voiceBufferCache.get(fullUrl);
    }
    await this.ensureAudioContext();
    if (!this.ctx) return null;
    try {
      let resp = null;
      // 서버에서 만든 이름 음성은 기기 저장소(Cache Storage)에 남겨 두고 다음부터 거기서 꺼낸다
      // (저장소가 응답하지 않는 기기에서도 음성이 막히지 않게 잠깐만 기다린다)
      const quick = (p) => Promise.race([p.catch(() => null), new Promise(r => setTimeout(() => r(null), 800))]);
      const store = isRemoteVoice(fullUrl) && typeof caches !== 'undefined' ? await quick(caches.open(REMOTE_VOICE_CACHE)) : null;
      if (store) resp = await quick(store.match(fullUrl));
      if (!resp) {
        resp = await fetch(fullUrl, { cache: this.badFiles && this.badFiles.has(fullUrl) ? 'reload' : 'force-cache' });   // 지난번에 못 푼 파일은 저장된 것 말고 새로 받는다
        if (!resp.ok) return null;
        if (store) store.put(fullUrl, resp.clone()).catch(() => { });
      }
      const arrayBuffer = await resp.arrayBuffer();
      const audioBuffer = await this.decodeAudio(arrayBuffer, maxMs);
      if (audioBuffer) {
        this.voiceBufferCache.set(url, audioBuffer);
        this.voiceBufferCache.set(fullUrl, audioBuffer);
        this._trimVoices();
        return audioBuffer;
      }
      (this.badFiles = this.badFiles || new Set()).add(fullUrl);
      return null;
    } catch (e) {
      return null;
    }
  }

  // 🔊 elementMode(아이폰·아이패드에서 마이크를 쓴 뒤)의 안내 음성: Web Audio → <audio> 스트림 우회는 화상통화처럼 작게 들려서,
  //    풀어 둔 음성을 마스터 출력만큼 키운(tanh 로 부드럽게 제한) WAV 파일로 만들어 보통 <audio> 로 튼다
  _wavUrl(d, rate, shape = x => Math.max(-1, Math.min(1, x))) {
    const n = d.length;
    const out = new ArrayBuffer(44 + n * 2), v = new DataView(out);
    const str = (off, t) => { for (let i = 0; i < t.length; i++) v.setUint8(off + i, t.charCodeAt(i)); };
    str(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); str(8, 'WAVE'); str(12, 'fmt '); v.setUint32(16, 16, true);
    v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
    str(36, 'data'); v.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.round(shape(d[i]) * 0x7fff), true);
    return URL.createObjectURL(new Blob([out], { type: 'audio/wav' }));
  }
  async _loudVoiceUrl(url) {
    if (!this.loudUrls) this.loudUrls = new Map();
    if (this.loudUrls.has(url)) return this.loudUrls.get(url);
    const buf = this.voiceBufferCache.get(url) || await this.getVoiceBuffer(url).catch(() => null);
    if (!buf) return null;
    const blobUrl = this._wavUrl(buf.getChannelData(0), buf.sampleRate, x => Math.tanh(x * MASTER_GAIN));
    if (this.loudUrls.size >= 40) {   // 메모리를 너무 쓰지 않게 오래된 것부터 지운다 (WAV 는 MP3 보다 크다)
      const [oldKey, oldUrl] = this.loudUrls.entries().next().value;
      this.loudUrls.delete(oldKey); URL.revokeObjectURL(oldUrl);
    }
    this.loudUrls.set(url, blobUrl);
    return blobUrl;
  }
  // elementMode 에서 음성 하나 틀기: 크게 만든 WAV → 원래 MP3 → 브라우저 TTS 순서로
  async _playVoiceElementMode(url, token, onEnded, fallbackFn) {
    const loud = await Promise.race([this._loudVoiceUrl(url).catch(() => null), new Promise(r => setTimeout(() => r(null), isRemoteVoice(url) ? 5000 : 2500))]);
    if (this.voicePlayToken !== token) return;
    if (loud && await this._playUrlViaElement(loud, token, onEnded)) return;
    if (this.voicePlayToken !== token) return;
    if (await this._playUrlViaElement(url, token, onEnded)) return;
    if (fallbackFn && this.voicePlayToken === token) fallbackFn();
  }

  // 🎙️ 남성 아나운서 음성 MP3 재생 (Web Audio 버퍼)
  // 항상 한 번에 하나만 재생: 새 음성은 이전 음성을 끊고 시작하므로 쌓여서 반복되는 일이 없다.
  // 버퍼를 못 받거나 오디오가 잠겨 있으면 fallbackFn(브라우저 TTS)으로 대체한다.
  async playVoiceClip(url, fallbackFn = null) {
    this.stopVoice();
    const token = this.voicePlayToken;
    this.init();
    if (this.elementMode) { await this._playVoiceElementMode(url, token, null, fallbackFn); return; }

    const withTimeout = (p, ms) => Promise.race([p, new Promise(r => setTimeout(() => r(null), ms))]);
    // 📱 iOS에서 resume/decode가 멈춰 있어도 일정 시간 안에 결론을 낸다
    // 서버에서 처음 만드는 이름 음성은 조금 더 기다린다
    let buf = this.voiceBufferCache.get(url) || await withTimeout(this.getVoiceBuffer(url).catch(() => null), isRemoteVoice(url) ? 5000 : 2000);
    if (this.voicePlayToken !== token) return;
    // 3D 를 만드느라 바빠서 늦은 것뿐이면(반려동물을 데려올 때) 더 기다린다. 여기서 <audio> 로 넘어가면 아이패드에서 나머지 소리까지 멎을 수 있다
    if (!buf && this.ctx && this.ctx.state === 'running' && !(typeof navigator !== 'undefined' && navigator.onLine === false)) {
      buf = await withTimeout(this.getVoiceBuffer(url, 6000).catch(() => null), 6000);
      if (this.voicePlayToken !== token) return;
    }
    if (buf && this.ctx && this.ctx.state !== 'running') {
      await withTimeout(this.ctx.resume().catch(() => { }), 300);
      if (this.voicePlayToken !== token) return;
    }

    if (buf && this.ctx && this.ctx.state === 'running') {
      this._playBufferDirect(buf, token);
    } else if (await this._playUrlViaElement(url, token)) {
      // Web Audio 가 멈춰 있어도 <audio> 로 들려줌
    } else if (!this.gestured) {   // 아직 화면을 한 번도 안 만짐: 처음 만졌을 때 들려준다
      if (this.voicePlayToken === token) this.pending = { url, token, epoch: this.sceneEpoch, fallbackFn };
    } else if (fallbackFn && this.voicePlayToken === token) {
      fallbackFn();
    }
  }

  // 🌙 그림책: 음성 하나를 재생하고, 다 읽으면 onEnded 를 부른다 (다음 쪽으로 넘기기용)
  async playClipThen(url, onEnded, fallbackFn = null, timeoutMs = 4000, gain = 1) {
    this.stopVoice();
    const token = this.voicePlayToken;
    this.init();
    if (this.elementMode) { await this._playVoiceElementMode(url, token, onEnded, fallbackFn); return; }
    const withTimeout = (p, ms) => Promise.race([p, new Promise(r => setTimeout(() => r(null), ms))]);
    const buf = this.voiceBufferCache.get(url) || await withTimeout(this.getVoiceBuffer(url).catch(() => null), timeoutMs);
    if (this.voicePlayToken !== token) return;
    if (buf && this.ctx && this.ctx.state !== 'running') {
      await withTimeout(this.ctx.resume().catch(() => { }), 300);
      if (this.voicePlayToken !== token) return;
    }
    if (buf && this.ctx && this.ctx.state === 'running') this._playBufferDirect(buf, token, onEnded, gain);
    else if (await this._playUrlViaElement(url, token, onEnded)) { /* <audio> 로 대신 */ }
    else if (fallbackFn && this.voicePlayToken === token) fallbackFn();
  }

  // 🎙️ 다음에 나올 음성 미리 받아두기 (아이패드에서 지연 없이 바로 재생)
  preloadVoice(text) {
    const spoken = formatSpokenKoreanText(text);
    const url = voiceClipUrl(spoken) || remoteVoiceUrl(spoken);
    if (url && !this.voiceBufferCache.has(url)) this.getVoiceBuffer(url).catch(() => { });
  }

  // Web Audio 버퍼 직접 재생 헬퍼 (비동기 타이머/setTimeout에서도 아이패드에서 100% 재생됨)
  _playBufferDirect(buffer, token, onEnded = null, gain = 1.0) {
    if (!this.ctx || this.voicePlayToken !== token) return;
    try {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => { });
      }
      const source = this.ctx.createBufferSource();
      const gainNode = this.ctx.createGain();
      gainNode.gain.value = gain;
      source.buffer = buffer;
      source.connect(gainNode);
      gainNode.connect(this.out());

      source.onended = () => {
        if (this.voicePlayToken === token) {
          this.currentVoiceSource = null;
          if (onEnded) onEnded();
        }
      };

      this.currentVoiceSource = source;
      source.start(0);
    } catch (e) { }
  }

  stopAllSounds() {
    if (this.currentAudio) {
      try {
        this.currentAudio.pause();
        this.currentAudio.currentTime = 0;
      } catch (e) { }
      this.currentAudio = null;
    }
    this.interruptVoice();
  }

  // 🔊 elementMode(아이폰·아이패드에서 마이크를 쓴 뒤)의 효과음: 같은 소리를 OfflineAudioContext 로 짧은 WAV 로 만들어
  //    미리 터치로 깨워 둔 <audio> 로 튼다 (Web Audio 를 스피커로 직접 내면 소리가 안 나고, 스트림으로 우회하면 통화 음량이 되어 작아서)
  _renderPlay(key, dur, build) {
    if (!this.fxUrls) this.fxUrls = new Map();
    const play = (url) => {
      const pool = this.fxPool || [];
      const a = pool.length ? pool[(this.fxNext = ((this.fxNext || 0) + 1) % pool.length)] : new Audio();
      try { a.src = url; a.volume = 1; a.muted = this.muted; a.play().catch(() => { }); } catch (e) { }
    };
    if (this.fxUrls.has(key)) { play(this.fxUrls.get(key)); return; }
    const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!OAC) return;
    try {
      const rate = 44100, ctx = new OAC(1, Math.ceil(dur * rate), rate);
      build(ctx, this._master(ctx, ctx.destination), 0.005);
      const done = (buf) => {
        const url = this._wavUrl(buf.getChannelData(0), rate);
        if (this.fxUrls.size >= 60) { const [k, u] = this.fxUrls.entries().next().value; this.fxUrls.delete(k); URL.revokeObjectURL(u); }
        this.fxUrls.set(key, url);
        play(url);
      };
      const p = ctx.startRendering();
      if (p && p.then) p.then(done).catch(() => { });
      else ctx.oncomplete = (e) => done(e.renderedBuffer);
    } catch (e) { }
  }
  // 효과음용 <audio> 여러 개를 터치 안에서 깨워 둔다 (아이폰은 터치로 한 번 튼 <audio> 만 나중에 마음대로 틀 수 있다)
  _unlockFxPool() {
    if (!this.fxPool) this.fxPool = [0, 1, 2, 3, 4, 5].map(() => { const a = new Audio(); a.setAttribute('playsinline', ''); return a; });
    if (!this.ambEl) { this.ambEl = new Audio(); this.ambEl.setAttribute('playsinline', ''); this.ambEl.loop = true; }
    if (this.fxPoolUnlocked) return;
    try { if (!this.ambUrl) { this.ambEl.src = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA'; const q = this.ambEl.play(); if (q && q.then) q.then(() => { if (!this.ambUrl) this.ambEl.pause(); }).catch(() => { }); } } catch (e) { }
    const silent = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
    let ok = 0;
    this.fxPool.forEach(a => {
      try { a.src = silent; const p = a.play(); if (p && p.then) p.then(() => { if (++ok === this.fxPool.length) this.fxPoolUnlocked = true; }).catch(() => { }); } catch (e) { }
    });
  }

  _buildFreq(ctx, out, now, freq, type, duration, gainVal) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playFreq(freq, type = 'sine', duration = 0.25, gainVal = 0.4) {
    if (this.muted) return;
    if (this.elementMode) {
      const f = Math.round(freq / 10) * 10;   // 비슷한 소리는 같은 파일로 (만든 파일 재사용)
      this._renderPlay(`f${f}|${type}|${duration}|${gainVal}`, duration + 0.06, (ctx, out, now) => this._buildFreq(ctx, out, now, f, type, duration, gainVal));
      return;
    }
    this.init();
    if (!this.ctx) return;
    try {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => { });
      }
      this._buildFreq(this.ctx, this.out(), (this.ctx.currentTime || 0) + 0.005, freq, type, duration, gainVal);
    } catch (e) { }
  }

  // 🔔 맑고 청명한 실로폰/글로켄슈필 사운드 (펀더멘털 사인파 + 말렛 타격 배음 + 고음 은방울 배음)
  async playXylophone(freq = 523.25, volume = 0.7) {
    if (this.muted) return;
    if (this.elementMode) {
      this._renderPlay(`x${freq}|${volume}`, 1.3, (ctx, out, now) => this._buildXylophone(ctx, out, now, freq, volume));
      return;
    }
    await this.ensureAudioContext();
    if (!this.ctx) return;
    try {
      this._buildXylophone(this.ctx, this.out(), (this.ctx.currentTime || 0) + 0.005, freq, volume);
    } catch (e) { }
  }

  _buildXylophone(ctx, out, now, freq, volume) {
    {
      // 1. 기본음 (맑고 영롱한 실로폰 울림)
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(freq, now);
      gain1.gain.setValueAtTime(0.001, now);
      gain1.gain.linearRampToValueAtTime(volume * 0.75, now + 0.006);
      gain1.gain.exponentialRampToValueAtTime(0.0001, now + 1.2);
      osc1.connect(gain1);
      gain1.connect(out);
      osc1.start(now);
      osc1.stop(now + 1.25);

      // 2. 말렛 타격 배음 (실로폰 채로 건반을 통 쳤을 때 나는 맑은 목재/금속 타격감)
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(freq * 2, now);
      gain2.gain.setValueAtTime(0.001, now);
      gain2.gain.linearRampToValueAtTime(volume * 0.45, now + 0.003);
      gain2.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
      osc2.connect(gain2);
      gain2.connect(out);
      osc2.start(now);
      osc2.stop(now + 0.32);

      // 3. 반짝이는 은방울 배음 (3배 고음 배음)
      const osc3 = ctx.createOscillator();
      const gain3 = ctx.createGain();
      osc3.type = 'sine';
      osc3.frequency.setValueAtTime(freq * 3, now);
      gain3.gain.setValueAtTime(0.001, now);
      gain3.gain.linearRampToValueAtTime(volume * 0.25, now + 0.002);
      gain3.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
      osc3.connect(gain3);
      gain3.connect(out);
      osc3.start(now);
      osc3.stop(now + 0.2);
    }
  }

  // 🔪 짧은 잡음 효과음 (요리 놀이의 통통 썰기·지글지글·쓱쓱): 대역 필터를 거친 화이트 노이즈
  playNoise(duration = 0.12, gainVal = 0.4, filterFreq = 1200, q = 0.8) {
    if (this.muted) return;
    const build = (ctx, out, now) => this._buildNoise(ctx, out, now, duration, gainVal, filterFreq, q);
    if (this.elementMode) { this._renderPlay(`n${duration}|${gainVal}|${filterFreq}|${q}`, duration + 0.06, build); return; }
    this.init();
    if (!this.ctx) return;
    try {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => { });
      build(this.ctx, this.out(), (this.ctx.currentTime || 0) + 0.005);
    } catch (e) { }
  }
  _buildNoise(ctx, out, now, duration, gainVal, filterFreq, q) {
    const n = Math.ceil(ctx.sampleRate * duration), buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(); src.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = filterFreq; f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gainVal, now); g.gain.exponentialRampToValueAtTime(0.001, now + duration);
    src.connect(f); f.connect(g); g.connect(out);
    src.start(now); src.stop(now + duration + 0.02);
  }

  // 🎧 녹음한 효과음 파일 하나 틀기 (분무기·귀뚜라미 …)
  async playClip(url, vol = 1) {
    if (this.muted) return;
    const buf = await this.getVoiceBuffer(url, 6000); if (!buf || this.muted) return;
    const build = (ctx, out, now) => { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf; g.gain.value = vol; s.connect(g); g.connect(out); s.start(now); };
    if (this.elementMode) { this._renderPlay(`c${url}|${vol}`, buf.duration, build); return; }
    if (this.ctx) try { build(this.ctx, this.out(), this.ctx.currentTime + 0.005); } catch (e) { }
  }

  // 🌿 배경 소리(사육장의 풀벌레 소리): 끝과 처음을 겹쳐 이음새 없이 되풀이한다. stopAmbience 를 부를 때까지 이어지고, 소리 끄기·다른 앱으로 나가기를 따른다
  async startAmbience(url, vol = 1) {
    this.stopAmbience(); this.ambUrl = url; this.ambVol = vol;
    // 3D 를 그리느라 바쁜 아이패드는 긴 녹음을 푸는 데 오래 걸린다 → 넉넉히 기다리고, 그래도 안 되면 몇 번 더 해 본다
    let buf = null; for (let i = 0; i < 4 && !buf; i++) { if (i) await new Promise(r => setTimeout(r, 1500)); if (this.ambUrl !== url) return; buf = await this.getVoiceBuffer(url, 15000); }
    if (!buf || this.ambUrl !== url || !this.ctx) return;
    const rate = buf.sampleRate, x = Math.floor(rate * 1.5), n = buf.length - x, s = buf.getChannelData(0), loop = this.ctx.createBuffer(1, n, rate), d = loop.getChannelData(0);
    for (let i = 0; i < n; i++) { const k = Math.min(1, i / x); d[i] = k < 1 ? s[i] * Math.sin(k * Math.PI / 2) + s[n + i] * Math.cos(k * Math.PI / 2) : s[i]; }
    if (this.elementMode) {
      if (!this.ambEl) this._unlockFxPool();
      if (this.ambWav) URL.revokeObjectURL(this.ambWav);
      this.ambWav = this._wavUrl(d, rate, v => Math.tanh(v * vol * MASTER_GAIN)); this.ambEl.src = this.ambWav; this.syncAmbience(); return;
    }
    const src = this.ctx.createBufferSource(), g = this.ctx.createGain(); src.buffer = loop; src.loop = true; g.gain.value = vol; src.connect(g); g.connect(this.out()); src.start(); this.amb = { src, g, ctx: this.ctx }; this.syncAmbience();
  }
  syncAmbience() {
    const seen = !(typeof document !== 'undefined' && document.hidden), on = !!this.ambUrl && !this.muted && seen;
    if (this.amb) this.amb.g.gain.value = seen ? this.ambVol : 0;   // 음소거는 출력 문(_gate)이 막는다
    else if (this.elementMode && this.ambEl && this.ambWav) try { if (on) this.ambEl.play().catch(() => { }); else this.ambEl.pause(); } catch (e) { }
  }
  stopAmbience() {
    this.ambUrl = null; const a = this.amb; this.amb = null;
    if (a) try { const t = a.ctx.currentTime; a.g.gain.cancelScheduledValues(t); a.g.gain.setTargetAtTime(0, t, 0.12); a.src.stop(t + 0.7); } catch (e) { }
    if (this.ambEl) try { this.ambEl.pause(); } catch (e) { }
  }

  playPopSound() {
    this.playFreq(800, 'sine', 0.08, 0.5);
    setTimeout(() => this.playFreq(1200, 'sine', 0.06, 0.4), 40);
  }

  playFanfare() {
    if (this.muted) return;
    const notes = [523.25, 659.25, 783.99, 1046.50];
    notes.forEach((freq, idx) => {
      setTimeout(() => this.playXylophone(freq), idx * 110);
    });
    try {
      confetti({ particleCount: 75, spread: 80, origin: { y: 0.6 } });
    } catch (e) { }
  }



  playYum() {
    this.playFreq(587.33, 'triangle', 0.2, 0.5);
    setTimeout(() => this.playFreq(880, 'triangle', 0.2, 0.5), 120);
  }

  playBubble() {
    if (this.muted) return;
    const notes = [440, 587, 880, 1174];
    notes.forEach((freq, idx) => {
      setTimeout(() => {
        this.playFreq(freq + Math.random() * 60, 'sine', 0.08, 0.45);
      }, idx * 45);
    });
  }

  playSnap() {
    if (this.muted) return;
    this.playFreq(784, 'triangle', 0.09, 0.65);
    setTimeout(() => this.playFreq(1046.5, 'sine', 0.12, 0.55), 50);
  }
}

const audioEngine = new BabySoundEngine();

// 📱 iOS Safari / 아이패드 첫 사용자 제스처 시 Web Audio API 즉시 언락
if (typeof window !== 'undefined') {
  const unlockAudioContext = () => {
    audioEngine.init();
    if ('speechSynthesis' in window) {
      try {
        window.speechSynthesis.resume();
      } catch (e) { }
    }
    ['touchstart', 'touchend', 'pointerdown', 'click'].forEach(evt => {
      window.removeEventListener(evt, unlockAudioContext, true);
    });
  };
  ['touchstart', 'touchend', 'pointerdown', 'click'].forEach(evt => {
    window.addEventListener(evt, unlockAudioContext, { capture: true, once: true });
  });
  // iOS 기기 음성(이름 인사 등 MP3 없는 문장): 손가락을 뗄 때(touchend/click) 한 번 말해 둬야 그 뒤로 소리가 난다.
  // touchstart/pointerdown 은 iOS 가 '사용자 동작'으로 치지 않아 여기서는 잠금이 풀리지 않는다
  if ('speechSynthesis' in window) {
    const warmSpeech = () => {
      try {
        const warm = new SpeechSynthesisUtterance(' ');
        warm.volume = 0;
        window.speechSynthesis.speak(warm);
      } catch (e) { }
      ['touchend', 'click'].forEach(evt => window.removeEventListener(evt, warmSpeech, true));
    };
    ['touchend', 'click'].forEach(evt => window.addEventListener(evt, warmSpeech, true));
  }
}

// =============================================================================
// 28종 동물 – 실사 사진 + 실제 동물 울음소리 MP3 (녹음 없는 동물은 음성 안내)
// Pexels: 파일명에 동물명이 포함된 공인 사진  |  Mixkit: 브라우저 네트워크로 직접 검증한 실제 녹음 MP3
// =============================================================================
const REAL_ANIMALS = [
  {
    id: 'dog', name: '강아지', soundText: '멍멍! 왈왈!', icon: '🐶',
    img: 'https://images.pexels.com/photos/1108099/pexels-photo-1108099.jpeg?auto=compress&cs=tinysrgb&w=600',
    soundUrl: 'https://assets.mixkit.co/active_storage/sfx/1/1-preview.mp3',
    color: '#f97316', bg: '#ffedd5', fitPos: 'center 30%'
  },

  {
    id: 'cat', name: '고양이', soundText: '야옹~ 야옹~', icon: '🐱',
    img: 'https://images.pexels.com/photos/45201/kitty-cat-kitten-pet-45201.jpeg?auto=compress&cs=tinysrgb&w=600',
    soundUrl: 'https://assets.mixkit.co/active_storage/sfx/93/93-preview.mp3',
    color: '#ec4899', bg: '#fce7f3', fitPos: 'center 20%'
  },

  {
    id: 'lion', name: '사자', soundText: '어흥! 어흥!', icon: '🦁',
    img: 'https://images.pexels.com/photos/247502/pexels-photo-247502.jpeg?auto=compress&cs=tinysrgb&w=600',
    soundUrl: 'https://assets.mixkit.co/active_storage/sfx/6/6-preview.mp3',
    color: '#d97706', bg: '#fef3c7', fitPos: 'center 30%'
  },

  {
    id: 'cow', name: '소', soundText: '음머어~!', icon: '🐮',
    img: 'https://images.pexels.com/photos/422218/pexels-photo-422218.jpeg?auto=compress&cs=tinysrgb&w=600',
    soundUrl: 'https://assets.mixkit.co/active_storage/sfx/1751/1751-preview.mp3',
    color: '#16a34a', bg: '#dcfce7', fitPos: 'center 30%'
  },

  {
    id: 'duck', name: '오리', soundText: '꽥꽥! 꽥꽥!', icon: '🦆',
    img: duckImg,
    soundUrl: 'https://assets.mixkit.co/active_storage/sfx/20/20-preview.mp3',
    color: '#0284c7', bg: '#e0f2fe', fitPos: 'center 30%'
  },

  {
    id: 'monkey', name: '원숭이', soundText: '우끼끼! 우끼끼!', icon: '🐵',
    img: 'https://images.pexels.com/photos/1207875/pexels-photo-1207875.jpeg?auto=compress&cs=tinysrgb&w=600',
    soundUrl: '/sounds/monkey.mp3',
    color: '#854d0e', bg: '#fef3c7', fitPos: 'center 20%'
  },

  {
    id: 'horse', name: '말', soundText: '히힝~! 다닥다닥!', icon: '🐴',
    img: 'https://images.pexels.com/photos/635499/pexels-photo-635499.jpeg?auto=compress&cs=tinysrgb&w=600',
    soundUrl: 'https://assets.mixkit.co/active_storage/sfx/76/76-preview.mp3',
    color: '#78350f', bg: '#fef3c7', fitPos: 'center 25%'
  },

  {
    id: 'chicken', name: '닭', soundText: '꼬꼬댁! 꼭끼오!', icon: '🐔',
    img: 'https://images.pexels.com/photos/1769279/pexels-photo-1769279.jpeg?auto=compress&cs=tinysrgb&w=600',
    soundUrl: 'https://assets.mixkit.co/active_storage/sfx/2462/2462-preview.mp3',
    color: '#dc2626', bg: '#fee2e2', fitPos: 'center 20%'
  },

  {
    id: 'panda', name: '판다', soundText: '우물우물~ 판다!', icon: '🐼',
    img: 'https://images.pexels.com/photos/3608263/pexels-photo-3608263.jpeg?auto=compress&cs=tinysrgb&w=600',
    soundUrl: '/sounds/panda.mp3',
    color: '#0f172a', bg: '#f1f5f9', fitPos: 'center 20%'
  },

  {
    id: 'elephant', name: '코끼리', soundText: '뿌우우~!', icon: '🐘',
    img: 'https://images.pexels.com/photos/66898/elephant-cub-tsavo-kenya-66898.jpeg?auto=compress&cs=tinysrgb&w=600',
    soundUrl: '/sounds/elephant.mp3',
    color: '#0284c7', bg: '#e0f2fe', fitPos: 'center 30%'
  },

  {
    id: 'tiger', name: '호랑이', soundText: '크아앙! 어흥!', icon: '🐯',
    img: 'https://images.pexels.com/photos/792381/pexels-photo-792381.jpeg?auto=compress&cs=tinysrgb&w=600',
    soundUrl: '/sounds/tiger.mp3',
    color: '#ea580c', bg: '#ffedd5', fitPos: 'center 20%'
  },

  {
    id: 'pig', name: '돼지', soundText: '꿀꿀! 꿀꿀!', icon: '🐷',
    img: 'https://images.pexels.com/photos/1300361/pexels-photo-1300361.jpeg?auto=compress&cs=tinysrgb&w=600',
    soundUrl: 'https://assets.mixkit.co/active_storage/sfx/3/3-preview.mp3',
    color: '#f43f5e', bg: '#ffe4e6', fitPos: 'center 20%'
  },

  {
    id: 'rabbit', name: '토끼', soundText: '깡충 깡충!', icon: '🐰',
    img: 'https://images.pexels.com/photos/326012/pexels-photo-326012.jpeg?auto=compress&cs=tinysrgb&w=600',
    soundUrl: '/sounds/rabbit.mp3',
    color: '#a855f7', bg: '#f3e8ff', fitPos: 'center 20%'
  },

  {
    id: 'sheep', name: '양', soundText: '음메~ 음메~', icon: '🐑',
    img: 'https://images.pexels.com/photos/288621/pexels-photo-288621.jpeg?auto=compress&cs=tinysrgb&w=600',
    soundUrl: '/sounds/sheep.mp3',
    color: '#64748b', bg: '#f8fafc', fitPos: 'center 30%'
  },

  {
    id: 'frog', name: '개구리', soundText: '개굴개굴! 펄쩍!', icon: '🐸',
    img: 'https://images.pexels.com/photos/70083/frog-macro-amphibian-green-70083.jpeg?auto=compress&cs=tinysrgb&w=600',
    soundUrl: 'https://assets.mixkit.co/active_storage/sfx/1241/1241-preview.mp3',
    color: '#15803d', bg: '#dcfce7', fitPos: 'center 20%'
  },

  {
    id: 'penguin', name: '펭귄', soundText: '뒤뚱뒤뚱~!', icon: '🐧',
    img: 'https://images.pexels.com/photos/86405/penguin-funny-blue-water-86405.jpeg?auto=compress&cs=tinysrgb&w=600',
    soundUrl: '/sounds/penguin.mp3',
    color: '#0f172a', bg: '#f1f5f9', fitPos: 'center 20%'
  },

  {
    id: 'fox', name: '여우', soundText: '컹컹! 여우!', icon: '🦊',
    img: 'https://images.pexels.com/photos/247399/pexels-photo-247399.jpeg?auto=compress&cs=tinysrgb&w=600',
    soundUrl: '/sounds/fox.mp3',
    color: '#ea580c', bg: '#ffedd5', fitPos: 'center 20%'
  },

  {
    id: 'bear', name: '곰', soundText: '크엉~ 곰!', icon: '🐻',
    img: 'https://images.pexels.com/photos/158109/kodiak-brown-bear-adult-portrait-wildlife-158109.jpeg?auto=compress&cs=tinysrgb&w=600',
    soundUrl: '/sounds/bear.mp3',
    color: '#78350f', bg: '#fef3c7', fitPos: 'center 20%'
  },

  {
    id: 'owl', name: '부엉이', soundText: '부엉부엉~', icon: '🦉',
    img: 'https://images.pexels.com/photos/1904354/pexels-photo-1904354.jpeg?auto=compress&cs=tinysrgb&w=600',
    soundUrl: '/sounds/owl.mp3',
    color: '#581c87', bg: '#f3e8ff', fitPos: 'center 30%'
  },

  {
    id: 'dolphin', name: '돌고래', soundText: '끼익끼익! 첨벙!', icon: '🐬',
    img: 'https://images.pexels.com/photos/64219/dolphin-marine-mammals-water-sea-64219.jpeg?auto=compress&cs=tinysrgb&w=600',
    soundUrl: '/sounds/dolphin.mp3',
    color: '#0284c7', bg: '#e0f2fe', fitPos: 'center 20%'
  },

  // ── 울음소리 녹음이 없는 동물: soundUrl 없이 soundText 를 남성 아나운서 음성으로 읽어준다 ──
  // 사진: Wikimedia Commons (출처·라이선스는 IMAGE_CREDITS.md)
  {
    id: 'giraffe', name: '기린', soundText: '쭈욱~ 목이 길어요!', icon: '🦒',
    img: '/animals/giraffe.jpg',
    color: '#d97706', bg: '#fef3c7', fitPos: 'center 25%'
  },

  {
    id: 'zebra', name: '얼룩말', soundText: '따각따각! 줄무늬 옷!', icon: '🦓',
    img: '/animals/zebra.jpg',
    color: '#334155', bg: '#f1f5f9', fitPos: 'center 45%'
  },

  {
    id: 'hippo', name: '하마', soundText: '하~암! 입이 아주 커요!', icon: '🦛',
    img: '/animals/hippo.jpg',
    color: '#7c3aed', bg: '#ede9fe', fitPos: 'center 50%'
  },

  {
    id: 'crocodile', name: '악어', soundText: '쩍쩍! 이빨이 뾰족뾰족!', icon: '🐊',
    img: '/animals/crocodile.jpg',
    color: '#15803d', bg: '#dcfce7', fitPos: 'center 50%'
  },

  {
    id: 'chipmunk', name: '다람쥐', soundText: '오물오물~ 도토리 냠냠!', icon: '🐿️',
    img: '/animals/chipmunk.jpg',
    color: '#b45309', bg: '#ffedd5', fitPos: 'center 35%'
  },

  {
    id: 'hedgehog', name: '고슴도치', soundText: '뾰족뾰족! 가시가 따끔따끔!', icon: '🦔',
    img: '/animals/hedgehog.jpg',
    color: '#78716c', bg: '#f5f5f4', fitPos: 'center 50%'
  },

  {
    id: 'turtle', name: '거북이', soundText: '엉금엉금~ 느릿느릿 걸어요!', icon: '🐢',
    img: '/animals/turtle.jpg',
    color: '#16a34a', bg: '#f0fdf4', fitPos: 'center 50%'
  },

  {
    id: 'dinosaur', name: '공룡', soundText: '크아앙! 쿵쿵쿵!', icon: '🦖',
    img: '/animals/dinosaur.jpg',
    color: '#059669', bg: '#d1fae5', fitPos: 'center 30%'
  }
];

// =============================================================================
// 🍎 싱싱 과일 & 채소 데이터셋 (고화질 실사 이미지 100% 로컬 연동)
// =============================================================================
const REAL_FRUITS = [
  // ── 과일 ──
  {
    id: 'apple', name: '사과', icon: '🍎', category: '과일',
    img: appleImg,
    color: '#ef4444', bg: '#fee2e2', fitPos: 'center center'
  },
  {
    id: 'banana', name: '바나나', icon: '🍌', category: '과일',
    img: bananaImg,
    color: '#d97706', bg: '#fef3c7', fitPos: 'center center'
  },
  {
    id: 'grape', name: '포도', icon: '🍇', category: '과일',
    img: grapeImg,
    color: '#7e22ce', bg: '#f3e8ff', fitPos: 'center center'
  },
  {
    id: 'watermelon', name: '수박', icon: '🍉', category: '과일',
    img: watermelonImg,
    color: '#15803d', bg: '#dcfce7', fitPos: 'center center'
  },
  {
    id: 'strawberry', name: '딸기', icon: '🍓', category: '과일',
    img: strawberryImg,
    color: '#e11d48', bg: '#ffe4e6', fitPos: 'center center'
  },
  {
    id: 'tangerine', name: '귤', icon: '🍊', category: '과일',
    img: tangerineImg,
    color: '#ea580c', bg: '#ffedd5', fitPos: 'center center'
  },
  {
    id: 'peach', name: '복숭아', icon: '🍑', category: '과일',
    img: peachImg,
    color: '#f43f5e', bg: '#ffe4e6', fitPos: 'center center'
  },
  {
    id: 'pineapple', name: '파인애플', icon: '🍍', category: '과일',
    img: pineappleImg,
    color: '#b45309', bg: '#fef3c7', fitPos: 'center center', objectFit: 'contain'
  },
  {
    id: 'melon', name: '멜론', icon: '🍈', category: '과일',
    img: melonImg,
    color: '#16a34a', bg: '#dcfce7', fitPos: 'center center'
  },
  {
    id: 'cherry', name: '체리', icon: '🍒', category: '과일',
    img: cherryImg,
    color: '#be123c', bg: '#ffe4e6', fitPos: 'center center'
  },
  {
    id: 'blueberry', name: '블루베리', icon: '🫐', category: '과일',
    img: blueberryImg,
    color: '#4338ca', bg: '#e0e7ff', fitPos: 'center center'
  },
  {
    id: 'pear', name: '배', icon: '🍐', category: '과일',
    img: pearImg,
    color: '#a16207', bg: '#fef9c3', fitPos: 'center center'
  },
  {
    id: 'kiwi', name: '키위', icon: '🥝', category: '과일',
    img: kiwiImg,
    color: '#65a30d', bg: '#ecfccb', fitPos: 'center center'
  },
  {
    id: 'lemon', name: '레몬', icon: '🍋', category: '과일',
    img: lemonImg,
    color: '#ca8a04', bg: '#fef9c3', fitPos: 'center center'
  },
  {
    id: 'mango', name: '망고', icon: '🥭', category: '과일',
    img: mangoImg,
    color: '#ea580c', bg: '#ffedd5', fitPos: 'center center'
  },
  {
    id: 'persimmon', name: '감', icon: '🟠', category: '과일',
    img: persimmonImg,
    color: '#ea580c', bg: '#ffedd5', fitPos: 'center center'
  },
  {
    id: 'plum', name: '자두', icon: '🟣', category: '과일',
    img: plumImg,
    color: '#be123c', bg: '#ffe4e6', fitPos: 'center center'
  },
  // ── 채소 ──
  {
    id: 'carrot', name: '당근', icon: '🥕', category: '채소',
    img: carrotImg,
    color: '#f97316', bg: '#ffedd5', fitPos: 'center center'
  },
  {
    id: 'broccoli', name: '브로콜리', icon: '🥦', category: '채소',
    img: broccoliImg,
    color: '#15803d', bg: '#dcfce7', fitPos: 'center center'
  },
  {
    id: 'corn', name: '옥수수', icon: '🌽', category: '채소',
    img: cornImg,
    color: '#ca8a04', bg: '#fef9c3', fitPos: 'center center'
  },
  {
    id: 'sweet_potato', name: '고구마', icon: '🍠', category: '채소',
    img: sweetPotatoImg,
    color: '#9333ea', bg: '#f3e8ff', fitPos: 'center center'
  },
  {
    id: 'potato', name: '감자', icon: '🥔', category: '채소',
    img: potatoImg,
    color: '#a16207', bg: '#fef3c7', fitPos: 'center center'
  },
  {
    id: 'tomato', name: '토마토', icon: '🍅', category: '채소',
    img: tomatoImg,
    color: '#dc2626', bg: '#fee2e2', fitPos: 'center center'
  },
  {
    id: 'cucumber', name: '오이', icon: '🥒', category: '채소',
    img: cucumberImg,
    color: '#16a34a', bg: '#dcfce7', fitPos: 'center center'
  },
  {
    id: 'eggplant', name: '가지', icon: '🍆', category: '채소',
    img: eggplantImg,
    color: '#7e22ce', bg: '#f3e8ff', fitPos: 'center center'
  }
];

// =============================================================================
// 21종 씽씽 탈것 – 렉서스 ES 350e 블랙 포함 검증된 실사 사진
// =============================================================================
const REAL_VEHICLES = [
  {
    id: 'car', name: '자동차', soundText: '부릉부릉! 빵빵!', icon: '🚗',
    img: '/vehicles/lexus_es350e_black.png',
    color: '#0284c7', bg: '#f0f9ff', fitPos: 'center 50%',
    category: 'vehicle', detail: '품격 있고 멋진 렉서스 ES 350e 블랙 세단'
  },
  {
    id: 'fire_truck', name: '소방차', soundText: '애앵애앵! 불 끄러 출동!', icon: '🚒',
    img: '/vehicles/fire_truck.jpg',
    color: '#ef4444', bg: '#fef2f2', fitPos: 'center 50%',
    category: 'vehicle', detail: '용감하게 불을 끄는 빨간 소방차'
  },
  {
    id: 'police_car', name: '경찰차', soundText: '삐뽀삐뽀! 출동해요!', icon: '🚓',
    img: '/vehicles/police_car.jpg',
    color: '#3b82f6', bg: '#eff6ff', fitPos: 'center 50%',
    category: 'vehicle', detail: '마을을 안전하게 지키는 멋진 경찰차'
  },
  {
    id: 'ambulance', name: '구급차', soundText: '삐용삐용! 병원으로 가요!', icon: '🚑',
    img: '/vehicles/ambulance.jpg',
    color: '#10b981', bg: '#ecfdf5', fitPos: 'center 50%',
    category: 'vehicle', detail: '아픈 사람을 병원으로 데려다주는 구급차'
  },
  {
    id: 'bus', name: '버스', soundText: '붕붕~ 정류장에 멈춰요!', icon: '🚌',
    img: '/vehicles/bus.jpg',
    color: '#f59e0b', bg: '#fffbeb', fitPos: 'center 50%',
    category: 'vehicle', detail: '친구들과 함께 타는 커다란 노란 버스'
  },
  {
    id: 'train', name: '기차', soundText: '칙칙폭폭! 땡땡땡!', icon: '🚂',
    img: '/vehicles/train.jpg',
    color: '#8b5cf6', bg: '#f5f3ff', fitPos: 'center 50%',
    category: 'vehicle', detail: '철길 위를 신나게 달리는 칙칙폭폭 기차'
  },
  {
    id: 'airplane', name: '비행기', soundText: '슝~ 하늘 높이 날아요!', icon: '✈️',
    img: '/vehicles/airplane.jpg',
    color: '#06b6d4', bg: '#ecfeff', fitPos: 'center 50%',
    category: 'vehicle', detail: '구름 위 푸른 하늘을 나는 비행기'
  },
  {
    id: 'helicopter', name: '헬리콥터', soundText: '두두두두! 날아가요!', icon: '🚁',
    img: '/vehicles/helicopter.jpg',
    color: '#14b8a6', bg: '#f0fdfa', fitPos: 'center 50%',
    category: 'vehicle', detail: '프로펠러를 빙글빙글 돌려 하늘로 뜨는 헬리콥터'
  },
  {
    id: 'ship', name: '배', soundText: '뿌우우웅~ 바다를 건너요!', icon: '🚢',
    img: '/vehicles/ship.jpg',
    color: '#2563eb', bg: '#eff6ff', fitPos: 'center 50%',
    category: 'vehicle', detail: '넓고 푸른 바다를 건너는 커다란 배'
  },
  {
    id: 'excavator', name: '포크레인', soundText: '으라차차! 흙을 파요!', icon: '🚜',
    img: '/vehicles/excavator.jpg',
    color: '#d97706', bg: '#fffbeb', fitPos: 'center 50%',
    category: 'vehicle', detail: '힘차게 땅을 파고 흙을 옮기는 중장비 포크레인'
  },
  {
    id: 'truck', name: '트럭', soundText: '부릉! 무거운 짐을 실어요!', icon: '🚚',
    img: '/vehicles/truck.jpg',
    color: '#475569', bg: '#f8fafc', fitPos: 'center 50%',
    category: 'vehicle', detail: '짐을 가득 싣고 달리는 씩씩한 트럭'
  },
  {
    id: 'motorcycle', name: '오토바이', soundText: '부아앙~! 빠르게 달려요!', icon: '🏍️',
    img: '/vehicles/motorcycle.jpg',
    color: '#dc2626', bg: '#fef2f2', fitPos: 'center 50%',
    category: 'vehicle', detail: '바람을 가르며 빠르게 달리는 멋진 오토바이'
  },
  {
    id: 'bicycle', name: '자전거', soundText: '따르릉따르릉! 비켜나세요!', icon: '🚲',
    img: '/vehicles/bicycle.jpg',
    color: '#84cc16', bg: '#f7fee7', fitPos: 'center 50%',
    category: 'vehicle', detail: '페달을 밟아 씽씽 달리는 두 바퀴 자전거'
  },
  {
    id: 'tractor', name: '트랙터', soundText: '덜덜덜~ 밭을 갈아요!', icon: '🚜',
    img: '/vehicles/tractor.jpg',
    color: '#65a30d', bg: '#f7fee7', fitPos: 'center 50%',
    category: 'vehicle', detail: '시골 들판에서 열심히 일하는 트랙터'
  },
  {
    id: 'rocket', name: '우주선', soundText: '카운트다운! 슝~ 우주로!', icon: '🚀',
    img: '/vehicles/rocket.jpg',
    color: '#7c3aed', bg: '#faf5ff', fitPos: 'center 50%',
    category: 'vehicle', detail: '반짝이는 별들을 만나러 우주로 날아가는 로켓'
  },
  // 사진: Wikimedia Commons (출처·라이선스는 IMAGE_CREDITS.md)
  {
    id: 'garbage_truck', name: '청소차', soundText: '부릉부릉! 쓰레기를 치워요!', icon: '🚛',
    img: '/vehicles/garbage_truck.jpg',
    color: '#0284c7', bg: '#e0f2fe', fitPos: 'center 50%',
    category: 'vehicle', detail: '동네를 깨끗하게 만들어 주는 고마운 청소차'
  },
  {
    id: 'mixer_truck', name: '레미콘', soundText: '빙글빙글! 시멘트를 섞어요!', icon: '🏗️',
    img: '/vehicles/mixer_truck.jpg',
    color: '#dc2626', bg: '#fef2f2', fitPos: 'center 50%',
    category: 'vehicle', detail: '커다란 통을 빙글빙글 돌리는 레미콘 트럭'
  },
  {
    id: 'tow_truck', name: '견인차', soundText: '영차영차! 고장 난 차를 끌어요!', icon: '🛻',
    img: '/vehicles/tow_truck.jpg',
    color: '#334155', bg: '#f1f5f9', fitPos: 'center 50%',
    category: 'vehicle', detail: '고장 난 자동차를 도와주는 든든한 견인차'
  },
  {
    id: 'subway', name: '지하철', soundText: '덜컹덜컹! 땅속을 달려요!', icon: '🚇',
    img: '/vehicles/subway.jpg',
    color: '#16a34a', bg: '#f0fdf4', fitPos: 'center 50%',
    category: 'vehicle', detail: '땅속 터널을 씽씽 달리는 지하철'
  },
  {
    id: 'hot_air_balloon', name: '열기구', soundText: '두둥실~ 하늘 높이 날아요!', icon: '🎈',
    img: '/vehicles/hot_air_balloon.jpg',
    color: '#e11d48', bg: '#fff1f2', fitPos: 'center 35%',
    category: 'vehicle', detail: '커다란 풍선을 타고 하늘을 나는 열기구'
  },
  {
    id: 'submarine', name: '잠수함', soundText: '보글보글! 바닷속으로 쏙!', icon: '🌊',
    img: '/vehicles/submarine.jpg',
    color: '#1e3a8a', bg: '#eff6ff', fitPos: 'center 50%',
    category: 'vehicle', detail: '깊은 바닷속을 헤엄치는 잠수함'
  }
];

// 배열 무작위 셔플 헬퍼
const shuffleArray = (arr) => [...arr].sort(() => 0.5 - Math.random());

// 곰돌이 먹이기용: REAL_FRUITS에서 자동 파생 (실사 이미지, fitPos, objectFit 포함)
const ALL_FOOD_ITEMS = REAL_FRUITS.map(f => ({
  id: f.id, name: f.name, icon: f.icon, color: f.color, bg: f.bg,
  img: f.img, fitPos: f.fitPos, objectFit: f.objectFit
}));

// 정답 포함 5개 랜덤 선택지 생성 헬퍼
function pickBearChoices(targetFood) {
  const others = ALL_FOOD_ITEMS.filter(f => f.id !== targetFood.id);
  const shuffled = shuffleArray(others).slice(0, 4);
  return shuffleArray([targetFood, ...shuffled]);
}

// 🎵 Vite 동적 파일 스캐너: public/music/ 폴더 안의 모든 MP3 파일을 자동으로 감지하여 100% 실시간 리스트화!
// 맨 위 '🚗 우리 동네' 버튼 보이기 (지금은 숨김)
const SHOW_TOWN_BUTTON = false;
const SHOW_LOTTO_BUTTON = false;   // 🎰 로또 뽑기는 숨김 (true 로 하면 다시 보임)

const musicModules = import.meta.glob('/public/music/*.mp3', { query: '?url', eager: true });

const LOCAL_NURSERY_SONGS = Object.keys(musicModules).map((filePath, i) => {
  const fileName = filePath.split('/').pop();
  const decodedFileName = decodeURIComponent(fileName);
  // 앞 번호와 뒤에 붙은 '(영문 제목)' 은 뺀다: '07 바나나차차 (Baby ver.) (...)' → '바나나차차'
  const rawTitle = decodedFileName.replace(/\.mp3$/i, '').replace(/^\d+\s*/, '').replace(/\s*\(.*$/, '');
  return {
    id: `song_${i}_${fileName}`,
    fileName: decodedFileName,
    title: rawTitle,
    url: `/music/${encodeURIComponent(fileName)}`
  };
}).sort((a, b) => a.fileName.localeCompare(b.fileName, 'ko', { numeric: true }));

const RAINBOW_PAINTS = [
  { name: '빨간색 🔴', color: '#ef4444', freq: 523.25 },
  { name: '주황색 🍊', color: '#f97316', freq: 587.33 },
  { name: '노란색 💛', color: '#eab308', freq: 659.25 },
  { name: '초록색 🍏', color: '#10b981', freq: 698.46 },
  { name: '파란색 💙', color: '#3b82f6', freq: 783.99 },
  { name: '남색 🌌', color: '#6366f1', freq: 880.00 },
  { name: '보라색 🔮', color: '#a855f7', freq: 987.77 }
];

// ✏️ 따라쓰기 템플릿 데이터 (숫자 0~9 SVG 가이드)
const TRACING_TEMPLATES = [
  {
    id: 'num0', label: '0', category: '숫자',
    paths: ['M 50 15 C 25 15 25 35 25 50 C 25 65 25 85 50 85 C 75 85 75 65 75 50 C 75 35 75 15 50 15 Z'], viewBox: '0 0 100 100'
  },
  {
    id: 'num1', label: '1', category: '숫자',
    paths: ['M 38 32 L 52 18 L 52 82 M 34 82 L 70 82'], viewBox: '0 0 100 100'
  },
  {
    id: 'num2', label: '2', category: '숫자',
    paths: ['M 25 32 Q 25 12 50 12 Q 75 12 75 32 Q 75 52 50 58 L 25 85 L 75 85'], viewBox: '0 0 100 100'
  },
  {
    id: 'num3', label: '3', category: '숫자',
    paths: ['M 25 15 L 72 15 L 46 46 Q 75 46 75 68 Q 75 90 45 90 Q 25 90 25 78'], viewBox: '0 0 100 100'
  },
  {
    id: 'num4', label: '4', category: '숫자',
    paths: ['M 62 85 L 62 12 L 20 62 L 78 62'], viewBox: '0 0 100 100'
  },
  {
    id: 'num5', label: '5', category: '숫자',
    paths: ['M 70 15 L 32 15 L 28 48 Q 50 36 72 48 Q 80 64 65 82 Q 48 92 25 80'], viewBox: '0 0 100 100'
  },
  {
    id: 'num6', label: '6', category: '숫자',
    paths: ['M 66 22 Q 35 15 28 48 Q 24 64 36 82 Q 52 90 68 82 Q 76 68 74 54 Q 70 42 50 42 Q 34 42 28 54'], viewBox: '0 0 100 100'
  },
  {
    id: 'num7', label: '7', category: '숫자',
    paths: ['M 25 18 L 75 18 L 42 85'], viewBox: '0 0 100 100'
  },
  {
    id: 'num8', label: '8', category: '숫자',
    paths: ['M 50 50 Q 28 50 28 32 Q 28 15 50 15 Q 72 15 72 32 Q 72 50 50 50 Q 28 50 28 68 Q 28 85 50 85 Q 72 85 72 68 Q 72 50 50 50'], viewBox: '0 0 100 100'
  },
  {
    id: 'num9', label: '9', category: '숫자',
    paths: ['M 72 48 Q 72 32 62 20 Q 48 12 34 22 Q 24 34 28 48 Q 36 60 52 60 Q 72 60 72 40 Z M 72 48 L 72 68 Q 70 84 48 88'], viewBox: '0 0 100 100'
  },
];

// 🎨 퐁퐁 스탬프 아이템 목록
const STAMP_ITEMS = [
  { id: 'paw', icon: '🐾', name: '발자국', freq: 650 },
  { id: 'star', icon: '⭐', name: '반짝별', freq: 880 },
  { id: 'heart', icon: '💖', name: '하트', freq: 780 },
  { id: 'rainbow', icon: '🌈', name: '무지개', freq: 980 },
  { id: 'flower', icon: '🌸', name: '예쁜꽃', freq: 700 },
  { id: 'smile', icon: '😊', name: '스마일', freq: 820 },
  { id: 'duck', icon: '🐥', name: '삐약이', freq: 920 },
  { id: 'butterfly', icon: '🦋', name: '나비', freq: 850 },
  { id: 'apple', icon: '🍎', name: '사과', freq: 600 },
  { id: 'strawberry', icon: '🍓', name: '딸기', freq: 740 }
];

// 🦁 동물 친구들 과일 먹이기용 10종 동물 데이터 (실사 썸네일 + 칭호 + 고유 색상)
const FEEDABLE_ANIMALS = [
  {
    id: 'rabbit', name: '토끼', title: '🐰 깡총깡총 토끼', icon: '🐰',
    color: '#ec4899', bg: '#fce7f3', baseColor: '#FFFFFF', darkColor: '#CBD5E1', snoutColor: '#FFE4E6',
    photo: 'https://images.pexels.com/photos/326012/pexels-photo-326012.jpeg?auto=compress&cs=tinysrgb&w=300'
  },
  {
    id: 'frog', name: '개구리', title: '🐸 개굴개굴 개구리', icon: '🐸',
    color: '#16a34a', bg: '#dcfce7', baseColor: '#4ADE80', darkColor: '#15803D', snoutColor: '#BBF7D0',
    photo: 'https://images.pexels.com/photos/70083/frog-macro-amphibian-green-70083.jpeg?auto=compress&cs=tinysrgb&w=300'
  },
  {
    id: 'cat', name: '고양이', title: '🐱 야옹야옹 고양이', icon: '🐱',
    color: '#ea580c', bg: '#ffedd5', baseColor: '#FB923C', darkColor: '#C2410C', snoutColor: '#FFF7ED',
    photo: 'https://images.pexels.com/photos/45201/kitty-cat-kitten-pet-45201.jpeg?auto=compress&cs=tinysrgb&w=300'
  },
  {
    id: 'monkey', name: '원숭이', title: '🐵 우끼끼 원숭이', icon: '🐵',
    color: '#854d0e', bg: '#fef9c3', baseColor: '#A16207', darkColor: '#713F12', snoutColor: '#FDE68A',
    photo: 'https://images.pexels.com/photos/1207875/pexels-photo-1207875.jpeg?auto=compress&cs=tinysrgb&w=300'
  },
  {
    id: 'dog', name: '강아지', title: '🐶 멍멍이 강아지', icon: '🐶',
    color: '#d97706', bg: '#fef3c7', baseColor: '#F59E0B', darkColor: '#B45309', snoutColor: '#FEF3C7',
    photo: 'https://images.pexels.com/photos/1108099/pexels-photo-1108099.jpeg?auto=compress&cs=tinysrgb&w=300'
  },
  {
    id: 'lion', name: '사자', title: '🦁 어흥 멋진 사자', icon: '🦁',
    color: '#b45309', bg: '#fef3c7', baseColor: '#FBBF24', darkColor: '#92400E', snoutColor: '#FEF3C7',
    photo: 'https://images.pexels.com/photos/247502/pexels-photo-247502.jpeg?auto=compress&cs=tinysrgb&w=300'
  },
  {
    id: 'elephant', name: '코끼리', title: '🐘 뿌우 긴코 코끼리', icon: '🐘',
    color: '#0284c7', bg: '#e0f2fe', baseColor: '#93C5FD', darkColor: '#1D4ED8', snoutColor: '#DBEAFE',
    photo: 'https://images.pexels.com/photos/1054655/pexels-photo-1054655.jpeg?auto=compress&cs=tinysrgb&w=300'
  },
  {
    id: 'panda', name: '판다', title: '🐼 냠냠 아기 판다', icon: '🐼',
    color: '#334155', bg: '#f1f5f9', baseColor: '#FFFFFF', darkColor: '#0F172A', snoutColor: '#F1F5F9',
    photo: 'https://images.pexels.com/photos/3608298/pexels-photo-3608298.jpeg?auto=compress&cs=tinysrgb&w=300'
  },
  {
    id: 'pig', name: '돼지', title: '🐷 꿀꿀 분홍 돼지', icon: '🐷',
    color: '#f43f5e', bg: '#ffe4e6', baseColor: '#FDA4AF', darkColor: '#E11D48', snoutColor: '#FFE4E6',
    photo: 'https://images.pexels.com/photos/1300375/pexels-photo-1300375.jpeg?auto=compress&cs=tinysrgb&w=300'
  },
  {
    id: 'bear', name: '곰돌이', title: '🐻 꿀먹는 곰돌이', icon: '🐻',
    color: '#92400e', bg: '#fef3c7', baseColor: '#C8952E', darkColor: '#854D0E', snoutColor: '#E8C87A',
    photo: 'https://images.pexels.com/photos/158109/kodiak-brown-bear-alaska-wildlife-158109.jpeg?auto=compress&cs=tinysrgb&w=300'
  }
];

// 3마리 랜덤 동물 + 1마리 목표 요청 동물 + 음식 1개 + 선택지 5개 라운드 생성 헬퍼
function pickFeedRound() {
  const shuffledAnimals = [...FEEDABLE_ANIMALS].sort(() => 0.5 - Math.random());
  const threeAnimals = shuffledAnimals.slice(0, 3);
  const target = threeAnimals[Math.floor(Math.random() * threeAnimals.length)];
  const food = ALL_FOOD_ITEMS[Math.floor(Math.random() * ALL_FOOD_ITEMS.length)];
  const choices = pickBearChoices(food);
  return { threeAnimals, target, food, choices };
}

// 라운드에서 나올 수 있는 음성(요청 · 칭찬 · 거절)을 미리 받아두기 (아이패드 즉시 재생)
function preloadFeedRoundVoices(round) {
  if (!round?.target || !round?.food) return;
  const { target, food } = round;
  audioEngine.preloadVoice(VOICE.feedWish(target, food));
  for (let i = 0; i < FEED_PRAISE_COUNT; i++) audioEngine.preloadVoice(VOICE.feedPraise(food, i));
  audioEngine.preloadVoice(VOICE.feedWrongFood(target, food));
  audioEngine.preloadVoice(VOICE.feedWrongAnimal(target, food));
}

// =============================================================================
// 🐾 SVG 애니메이션 다채로운 동물 캐릭터 컴포넌트 (10종 고유 실루엣 극대화 모델)
// =============================================================================
function AnimatedAnimalCharacter({ animal, mood = 'hungry', isOver = false, rejectedFoodIcon = null, rejectedFoodImg = null, isTarget = false }) {
  const [chewOpen, setChewOpen] = React.useState(false);

  React.useEffect(() => {
    if (mood === 'eating') {
      const interval = setInterval(() => setChewOpen(prev => !prev), 180);
      return () => clearInterval(interval);
    }
    setChewOpen(false);
  }, [mood]);

  const dm = isOver && mood === 'hungry' ? 'mouth-open' : mood;

  const bodyClass = dm === 'happy' ? 'bear-bounce'
    : dm === 'eating' ? 'bear-munch'
      : dm === 'reject' ? 'bear-reject'
        : 'bear-idle';

  // 공통 반짝이 및 거절 이펙트 헬퍼
  const renderFX = () => (
    <>
      {dm === 'happy' && (
        <>
          <div className="bear-sparkle" style={{ position: 'absolute', top: '0', left: '8px', fontSize: '1.4rem' }}>✨</div>
          <div className="bear-sparkle" style={{ position: 'absolute', top: '10px', right: '2px', fontSize: '1.2rem', animationDelay: '0.15s' }}>⭐</div>
          <div className="bear-sparkle" style={{ position: 'absolute', bottom: '40px', left: '0', fontSize: '1.3rem', animationDelay: '0.35s' }}>💖</div>
          <div className="bear-sparkle" style={{ position: 'absolute', top: '-5px', right: '28px', fontSize: '1.1rem', animationDelay: '0.5s' }}>🌟</div>
        </>
      )}
      {dm === 'reject' && (rejectedFoodImg || rejectedFoodIcon) && (
        <div className="bear-fruit-reject" style={{
          position: 'absolute', top: '38%', left: '50%',
          transform: 'translate(-50%, -50%)',
          pointerEvents: 'none', zIndex: 10
        }}>
          {rejectedFoodImg ? (
            <div style={{
              width: '48px', height: '48px', borderRadius: '50%', overflow: 'hidden',
              border: '3px solid #ef4444', boxShadow: '0 6px 16px rgba(239,68,68,0.4)',
              background: '#ffffff'
            }}>
              <img src={rejectedFoodImg} alt="거절된 음식을 나타내는 사진" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            </div>
          ) : (
            <span style={{ fontSize: '2.2rem' }}>{rejectedFoodIcon}</span>
          )}
        </div>
      )}
    </>
  );

  // ═════════════════════════════════════════════════════════════════════════════
  // 🐰 1. 토끼 (Rabbit) – 솟구치는 긴 귀, 루비빛 눈망울, 하얀 앞니(뻐드렁니), 솜털 가슴
  // ═════════════════════════════════════════════════════════════════════════════
  if (animal?.id === 'rabbit') {
    const rabWhite = '#FFFFFF';
    const rabPink = '#F472B6';
    const pawL = dm === 'happy' ? { cx: 58, cy: 125 } : dm === 'reject' ? { cx: 75, cy: 155 } : { cx: 78, cy: 190 };
    const pawR = dm === 'happy' ? { cx: 142, cy: 125 } : dm === 'reject' ? { cx: 125, cy: 155 } : { cx: 122, cy: 190 };

    return (
      <div className={bodyClass} style={{ position: 'relative', width: '100%', maxWidth: '170px', height: '200px', margin: '0 auto' }}>
        <svg viewBox="0 0 200 245" width="100%" height="100%" style={{ overflow: 'visible' }}>
          {/* 복슬복슬 솜꼬리 */}
          <circle cx="154" cy="190" r="18" fill={rabWhite} stroke="#CBD5E1" strokeWidth="2.5" />

          {/* 몸통 (타원 써클 대신 솜털 가슴깃) */}
          <path d="M 52 145 C 44 175, 48 215, 68 222 C 88 226, 112 226, 132 222 C 152 215, 156 175, 148 145 Z" fill={rabWhite} stroke="#CBD5E1" strokeWidth="2.5" />
          {/* 토끼 가슴 털 무늬 */}
          <path d="M 85 155 Q 100 170 115 155 Q 100 185 85 155 Z" fill="#FFE4E6" />

          {/* 🌟 머리 위로 길게 솟은 쫑긋한 토끼 긴 귀 2개 */}
          <g>
            <path d="M 50 82 C 28 22, 40 -25, 68 -22 C 92 -20, 88 40, 78 82 Z" fill={rabWhite} stroke="#CBD5E1" strokeWidth="2.5" />
            <path d="M 56 72 C 40 22, 50 -12, 68 -10 C 84 -10, 80 40, 72 72 Z" fill={rabPink} />

            <path d="M 150 82 C 172 22, 160 -25, 132 -22 C 108 -20, 112 40, 122 82 Z" fill={rabWhite} stroke="#CBD5E1" strokeWidth="2.5" />
            <path d="M 144 72 C 160 22, 150 -12, 132 -10 C 116 -10, 120 40, 128 72 Z" fill={rabPink} />
          </g>

          {/* 토끼 머리 (아래 볼살이 통통한 서양배 형태) */}
          <path d="M 60 70 C 50 100, 42 128, 70 138 C 88 142, 112 142, 130 138 C 158 128, 150 100, 140 70 C 130 50, 70 50, 60 70 Z" fill={rabWhite} stroke="#CBD5E1" strokeWidth="2.5" />

          {/* 눈 표정 (루비빛 맑고 큰 토끼 눈망울) */}
          {dm === 'happy' ? (
            <>
              <g transform="translate(68, 80) scale(1.1)"><path d="M 0 5 C 0 -1 5 -4.5 8 0.5 C 11 -4.5 16 -1 16 5 C 16 11 8 17 8 17 C 8 17 0 11 0 5 Z" fill="#EF4444" className="bear-heart-pulse" /></g>
              <g transform="translate(116, 80) scale(1.1)"><path d="M 0 5 C 0 -1 5 -4.5 8 0.5 C 11 -4.5 16 -1 16 5 C 16 11 8 17 8 17 C 8 17 0 11 0 5 Z" fill="#EF4444" className="bear-heart-pulse" /></g>
            </>
          ) : dm === 'reject' ? (
            <>
              <path d="M 68 86 L 86 96 M 68 96 L 86 86 M 114 86 L 132 96 M 114 96 L 132 86" stroke="#334155" strokeWidth="3.5" strokeLinecap="round" />
            </>
          ) : dm === 'eating' ? (
            <>
              <path d="M 66 90 Q 78 80 90 90 M 110 90 Q 122 80 134 90" stroke="#E11D48" strokeWidth="4" strokeLinecap="round" fill="none" />
            </>
          ) : (
            <>
              <ellipse cx="78" cy="88" rx="8" ry="9" fill="#E11D48" /><circle cx="75" cy="85" r="3.5" fill="#FFFFFF" /><circle cx="81" cy="91" r="1.5" fill="#FFFFFF" />
              <ellipse cx="122" cy="88" rx="8" ry="9" fill="#E11D48" /><circle cx="119" cy="85" r="3.5" fill="#FFFFFF" /><circle cx="125" cy="91" r="1.5" fill="#FFFFFF" />
            </>
          )}

          {/* 핑크 작은 코 & Y자 인중 */}
          <polygon points="94,101 106,101 100,107" fill={rabPink} />
          <path d="M 100 107 L 100 113 M 92 113 Q 100 115 108 113" stroke="#64748B" strokeWidth="2" strokeLinecap="round" fill="none" />

          {/* 🌟 톡 튀어나온 큼직한 토끼 앞니 2개 */}
          <g>
            <rect x="92.5" y="113" width="7" height="11" rx="2" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.6" />
            <rect x="100.5" y="113" width="7" height="11" rx="2" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.6" />
          </g>

          {/* 입 (먹을 때 열림) */}
          {dm === 'mouth-open' ? (
            <ellipse cx="100" cy="128" rx="13" ry="12" fill="#E11D48" stroke="#334155" strokeWidth="2" className="bear-mouth-open-anim" />
          ) : dm === 'eating' ? (
            <ellipse cx="100" cy="128" rx="10" ry={chewOpen ? 9 : 2} fill="#E11D48" stroke="#334155" strokeWidth="2" style={{ transition: 'ry 0.12s ease' }} />
          ) : null}

          {/* 토끼 수염 */}
          <g stroke="#94A3B8" strokeWidth="2" strokeLinecap="round">
            <line x1="38" y1="106" x2="72" y2="110" /><line x1="38" y1="118" x2="72" y2="116" />
            <line x1="162" y1="106" x2="128" y2="110" /><line x1="162" y1="118" x2="128" y2="116" />
          </g>

          {/* 솜방망이 앞발 */}
          <ellipse cx={pawL.cx} cy={pawL.cy} rx="16" ry="13" fill={rabWhite} stroke="#CBD5E1" strokeWidth="2.5" />
          <ellipse cx={pawR.cx} cy={pawR.cy} rx="16" ry="13" fill={rabWhite} stroke="#CBD5E1" strokeWidth="2.5" />
        </svg>
        {renderFX()}
      </div>
    );
  }

  // ═════════════════════════════════════════════════════════════════════════════
  // 🐸 2. 개구리 (Frog) – 솟구친 거대한 안구 돔, 넙적한 얼굴, 콧구멍 2개, 가로 찢어진 입
  // ═════════════════════════════════════════════════════════════════════════════
  if (animal?.id === 'frog') {
    const frogBase = '#22C55E';
    const frogDark = '#15803D';
    const frogBelly = '#FEF08A';
    const frogMouth = '#064E3B';
    const handLeft = dm === 'happy' ? { x: 34, y: 110 } : dm === 'reject' ? { x: 55, y: 155 } : { x: 38, y: 185 };
    const handRight = dm === 'happy' ? { x: 166, y: 110 } : dm === 'reject' ? { x: 145, y: 155 } : { x: 162, y: 185 };

    return (
      <div className={bodyClass} style={{ position: 'relative', width: '100%', maxWidth: '170px', height: '200px', margin: '0 auto' }}>
        <svg viewBox="0 0 200 245" width="100%" height="100%" style={{ overflow: 'visible' }}>
          {/* 개구리 뒷다리 */}
          <ellipse cx="38" cy="195" rx="30" ry="18" fill={frogBase} stroke={frogDark} strokeWidth="2.5" transform="rotate(-20 38 195)" />
          <ellipse cx="162" cy="195" rx="30" ry="18" fill={frogBase} stroke={frogDark} strokeWidth="2.5" transform="rotate(20 162 195)" />

          {/* 넙적하고 통통한 청개구리 몸통 & 가로형 연노랑 배 */}
          <ellipse cx="100" cy="178" rx="58" ry="46" fill={frogBase} stroke={frogDark} strokeWidth="2.5" />
          <ellipse cx="100" cy="182" rx="42" ry="28" fill={frogBelly} opacity="0.95" />

          {/* 빨판 앞발 */}
          <g>
            <line x1="65" y1="165" x2={handLeft.x} y2={handLeft.y} stroke={frogDark} strokeWidth="7" strokeLinecap="round" />
            <circle cx={handLeft.x - 7} cy={handLeft.y - 6} r="7" fill={frogBase} stroke={frogDark} strokeWidth="2" />
            <circle cx={handLeft.x} cy={handLeft.y - 10} r="7" fill={frogBase} stroke={frogDark} strokeWidth="2" />
            <circle cx={handLeft.x + 7} cy={handLeft.y - 6} r="7" fill={frogBase} stroke={frogDark} strokeWidth="2" />

            <line x1="135" y1="165" x2={handRight.x} y2={handRight.y} stroke={frogDark} strokeWidth="7" strokeLinecap="round" />
            <circle cx={handRight.x - 7} cy={handRight.y - 6} r="7" fill={frogBase} stroke={frogDark} strokeWidth="2" />
            <circle cx={handRight.x} cy={handRight.y - 10} r="7" fill={frogBase} stroke={frogDark} strokeWidth="2" />
            <circle cx={handRight.x + 7} cy={handRight.y - 6} r="7" fill={frogBase} stroke={frogDark} strokeWidth="2" />
          </g>

          {/* 🌟 머리 위로 완벽하게 솟아오른 2개의 대형 왕눈이 돔 */}
          <circle cx="54" cy="48" r="32" fill={frogBase} stroke={frogDark} strokeWidth="3" />
          <circle cx="146" cy="48" r="32" fill={frogBase} stroke={frogDark} strokeWidth="3" />

          {/* 넙적한 머리 본체 (주둥이 써클 전혀 없음!) */}
          <ellipse cx="100" cy="100" rx="72" ry="46" fill={frogBase} stroke={frogDark} strokeWidth="3" />

          {/* 왕눈이 안구 표정 */}
          {dm === 'happy' ? (
            <>
              <g transform="translate(46, 38) scale(1.2)"><path d="M 0 5 C 0 -1 5 -4.5 8 0.5 C 11 -4.5 16 -1 16 5 C 16 11 8 17 8 17 C 8 17 0 11 0 5 Z" fill="#EF4444" className="bear-heart-pulse" /></g>
              <g transform="translate(138, 38) scale(1.2)"><path d="M 0 5 C 0 -1 5 -4.5 8 0.5 C 11 -4.5 16 -1 16 5 C 16 11 8 17 8 17 C 8 17 0 11 0 5 Z" fill="#EF4444" className="bear-heart-pulse" /></g>
            </>
          ) : dm === 'reject' ? (
            <>
              <path d="M 42 40 L 66 56 M 42 56 L 66 40 M 134 40 L 158 56 M 134 56 L 158 40" stroke="#064E3B" strokeWidth="4" strokeLinecap="round" />
            </>
          ) : dm === 'eating' ? (
            <>
              <path d="M 40 50 Q 54 36 68 50 M 132 50 Q 146 36 160 50" stroke="#064E3B" strokeWidth="4.5" strokeLinecap="round" fill="none" />
            </>
          ) : (
            <>
              <circle cx="54" cy="48" r="23" fill="#FFFFFF" /><circle cx="56" cy="48" r="13" fill="#0F172A" /><circle cx="52" cy="44" r="5" fill="#FFFFFF" />
              <circle cx="146" cy="48" r="23" fill="#FFFFFF" /><circle cx="144" cy="48" r="13" fill="#0F172A" /><circle cx="140" cy="44" r="5" fill="#FFFFFF" />
            </>
          )}

          {/* 콧구멍 2개 (돌출 코 없음) */}
          <circle cx="94" cy="86" r="3" fill={frogMouth} />
          <circle cx="106" cy="86" r="3" fill={frogMouth} />

          {/* 🌟 가로로 얼굴 전체로 쫙 찢어진 시원한 개구리 입 */}
          {dm === 'mouth-open' ? (
            <ellipse cx="100" cy="112" rx="40" ry="22" fill="#E11D48" stroke={frogDark} strokeWidth="3" className="bear-mouth-open-anim" />
          ) : dm === 'eating' ? (
            <ellipse cx="100" cy="112" rx="32" ry={chewOpen ? 16 : 4} fill="#E11D48" stroke={frogDark} strokeWidth="3" style={{ transition: 'ry 0.12s ease' }} />
          ) : dm === 'reject' ? (
            <path d="M 56 118 Q 100 96 144 118" stroke={frogMouth} strokeWidth="4.5" strokeLinecap="round" fill="none" />
          ) : (
            <path d="M 52 104 Q 100 128 148 104" stroke={frogMouth} strokeWidth="4" strokeLinecap="round" fill="none" />
          )}

          {/* 핑크 볼 울음주머니 */}
          <circle cx="44" cy="112" r="15" fill="#FB7185" opacity={dm === 'happy' ? 0.85 : 0.5} />
          <circle cx="156" cy="112" r="15" fill="#FB7185" opacity={dm === 'happy' ? 0.85 : 0.5} />
        </svg>
        {renderFX()}
      </div>
    );
  }

  // ═════════════════════════════════════════════════════════════════════════════
  // 🐱 3. 고양이 (Cat) – 뾰족 귀, M자 이마, 아몬드 눈, 역삼각 코, ω자 인중, 6줄 수염
  // ═════════════════════════════════════════════════════════════════════════════
  if (animal?.id === 'cat') {
    const catBase = '#FB923C';
    const catDark = '#EA580C';
    const catWhite = '#FFF7ED';
    const catPink = '#F472B6';
    const pawLeft = dm === 'happy' ? { cx: 48, cy: 120 } : dm === 'reject' ? { cx: 72, cy: 155 } : { cx: 78, cy: 196 };
    const pawRight = dm === 'happy' ? { cx: 152, cy: 120 } : dm === 'reject' ? { cx: 128, cy: 155 } : { cx: 122, cy: 196 };

    return (
      <div className={bodyClass} style={{ position: 'relative', width: '100%', maxWidth: '170px', height: '200px', margin: '0 auto' }}>
        <svg viewBox="0 0 200 245" width="100%" height="100%" style={{ overflow: 'visible' }}>
          {/* 긴 고양이 꼬리 */}
          <path d={dm === 'happy' ? "M 135 195 C 175 190, 195 145, 185 105 C 182 95, 168 98, 172 110 C 180 138, 162 175, 130 182" : "M 135 195 C 170 195, 188 175, 180 140 C 177 130, 163 133, 167 145 C 172 165, 158 185, 130 185"}
            fill={catBase} stroke={catDark} strokeWidth="3" />

          {/* 몸통 & V자 가슴 털깃 */}
          <path d="M 62 145 C 50 170, 52 205, 68 215 C 85 220, 115 220, 132 215 C 148 205, 150 170, 138 145 C 125 130, 75 130, 62 145 Z" fill={catBase} stroke={catDark} strokeWidth="2.5" />
          <path d="M 80 145 L 100 190 L 120 145 Z" fill={catWhite} />

          {/* 🌟 뾰족한 고양이 귀 2개 */}
          <g>
            <path d="M 44 88 L 34 16 C 42 15, 64 34, 78 55 Z" fill={catBase} stroke={catDark} strokeWidth="3" strokeLinejoin="round" />
            <path d="M 46 80 L 40 26 C 46 25, 62 40, 72 58 Z" fill={catPink} />

            <path d="M 156 88 L 166 16 C 158 15, 136 34, 122 55 Z" fill={catBase} stroke={catDark} strokeWidth="3" strokeLinejoin="round" />
            <path d="M 154 80 L 160 26 C 154 25, 138 40, 128 58 Z" fill={catPink} />
          </g>

          {/* 머리 */}
          <path d="M 48 82 C 38 102, 48 128, 75 134 C 90 137, 110 137, 125 134 C 152 128, 162 102, 152 82 C 142 60, 58 60, 48 82 Z" fill={catBase} stroke={catDark} strokeWidth="2.5" />

          {/* 이마 M자 태비 마크 */}
          <path d="M 90 54 L 95 68 L 100 56 L 105 68 L 110 54" stroke={catDark} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />

          {/* 🌟 고양이 전용 ω자 입술 패치 2개 (원형 써클 아님!) */}
          <ellipse cx="91" cy="113" rx="11" ry="9" fill={catWhite} />
          <ellipse cx="109" cy="113" rx="11" ry="9" fill={catWhite} />

          {/* 굵은 수염 6줄 */}
          <g stroke="#78350F" strokeWidth="2.8" strokeLinecap="round">
            <line x1="28" y1="104" x2="72" y2="108" /><line x1="26" y1="115" x2="70" y2="114" /><line x1="30" y1="126" x2="72" y2="120" />
            <line x1="172" y1="104" x2="128" y2="108" /><line x1="174" y1="115" x2="130" y2="114" /><line x1="170" y1="126" x2="128" y2="120" />
          </g>

          {/* 눈 표정 (아몬드형 에메랄드 캣츠아이) */}
          {dm === 'happy' ? (
            <>
              <g transform="translate(70, 80) scale(1.1)"><path d="M 0 5 C 0 -1 5 -4.5 8 0.5 C 11 -4.5 16 -1 16 5 C 16 11 8 17 8 17 C 8 17 0 11 0 5 Z" fill="#EC4899" className="bear-heart-pulse" /></g>
              <g transform="translate(114, 80) scale(1.1)"><path d="M 0 5 C 0 -1 5 -4.5 8 0.5 C 11 -4.5 16 -1 16 5 C 16 11 8 17 8 17 C 8 17 0 11 0 5 Z" fill="#EC4899" className="bear-heart-pulse" /></g>
            </>
          ) : dm === 'reject' ? (
            <>
              <path d="M 68 84 L 86 94 M 68 94 L 86 84 M 114 84 L 132 94 M 114 94 L 132 84" stroke="#431407" strokeWidth="3.5" strokeLinecap="round" />
            </>
          ) : dm === 'eating' ? (
            <>
              <path d="M 66 90 Q 78 80 90 90 M 110 90 Q 122 80 134 90" stroke="#431407" strokeWidth="3.5" strokeLinecap="round" fill="none" />
            </>
          ) : (
            <>
              {/* 아몬드 눈 */}
              <ellipse cx="78" cy="88" rx="10" ry="11" fill="#059669" /><ellipse cx="78" cy="88" rx="4" ry="10" fill="#064E3B" /><circle cx="75" cy="84" r="3.5" fill="#FFFFFF" />
              <ellipse cx="122" cy="88" rx="10" ry="11" fill="#059669" /><ellipse cx="122" cy="88" rx="4" ry="10" fill="#064E3B" /><circle cx="119" cy="84" r="3.5" fill="#FFFFFF" />
            </>
          )}

          {/* 핑크 코 & ω자 입 */}
          <polygon points="93,103 107,103 100,110" fill={catPink} />
          {dm === 'mouth-open' ? (
            <path d="M 88 111 Q 94 112 100 110 Q 106 112 112 111 C 112 126, 88 126, 88 111 Z" fill="#E11D48" stroke="#78350F" strokeWidth="2.2" className="bear-mouth-open-anim" />
          ) : dm === 'eating' ? (
            <ellipse cx="100" cy="116" rx="9" ry={chewOpen ? 10 : 3} fill="#E11D48" stroke="#78350F" strokeWidth="2" style={{ transition: 'ry 0.12s ease' }} />
          ) : dm === 'reject' ? (
            <path d="M 90 116 Q 100 110 110 116" stroke="#78350F" strokeWidth="2.5" strokeLinecap="round" fill="none" />
          ) : (
            <path d="M 88 110 Q 94 116 100 111 Q 106 116 112 110" stroke="#78350F" strokeWidth="2.5" strokeLinecap="round" fill="none" />
          )}

          <ellipse cx={pawLeft.cx} cy={pawLeft.cy} rx="16" ry="12" fill={catWhite} stroke={catDark} strokeWidth="2" />
          <ellipse cx={pawRight.cx} cy={pawRight.cy} rx="16" ry="12" fill={catWhite} stroke={catDark} strokeWidth="2" />
        </svg>
        {renderFX()}
      </div>
    );
  }

  // ═════════════════════════════════════════════════════════════════════════════
  // 🐵 4. 원숭이 (Monkey) – 툭 튀어나온 대형 귀 2개, 하트형 살구색 얼굴 마스크
  // ═════════════════════════════════════════════════════════════════════════════
  if (animal?.id === 'monkey') {
    const monkBase = '#854D0E';
    const monkDark = '#713F12';
    const monkFace = '#FDE68A';
    const armL = dm === 'happy' ? "M 52 155 Q 15 105 30 75" : dm === 'reject' ? "M 52 155 Q 60 135 85 145" : "M 52 155 Q 26 170 32 195";
    const armR = dm === 'happy' ? "M 148 155 Q 185 105 170 75" : dm === 'reject' ? "M 148 155 Q 140 135 115 145" : "M 148 155 Q 174 170 168 195";

    return (
      <div className={bodyClass} style={{ position: 'relative', width: '100%', maxWidth: '170px', height: '200px', margin: '0 auto' }}>
        <svg viewBox="0 0 200 245" width="100%" height="100%" style={{ overflow: 'visible' }}>
          {/* 위로 둥글게 말린 긴 원숭이 꼬리 */}
          <path d={dm === 'happy' ? "M 140 190 C 185 190, 205 130, 185 95 C 170 70, 145 90, 160 115 C 175 135, 165 175, 130 180" : "M 140 190 C 180 190, 195 155, 175 130 C 160 110, 145 125, 155 145 C 165 165, 155 185, 130 185"}
            fill="none" stroke={monkBase} strokeWidth="12" strokeLinecap="round" />

          {/* 팔 */}
          <path d={armL} stroke={monkBase} strokeWidth="15" strokeLinecap="round" fill="none" />
          <path d={armR} stroke={monkBase} strokeWidth="15" strokeLinecap="round" fill="none" />

          {/* 몸통 */}
          <ellipse cx="100" cy="178" rx="52" ry="46" fill={monkBase} stroke={monkDark} strokeWidth="2.5" />
          <ellipse cx="100" cy="182" rx="30" ry="26" fill={monkFace} />

          {/* 🌟 머리 양옆으로 툭 튀어나온 큼직한 원숭이 귀 2개 */}
          <g>
            <circle cx="32" cy="85" r="28" fill={monkBase} stroke={monkDark} strokeWidth="2.5" />
            <circle cx="32" cy="85" r="17" fill={monkFace} />
            <circle cx="168" cy="85" r="28" fill={monkBase} stroke={monkDark} strokeWidth="2.5" />
            <circle cx="168" cy="85" r="17" fill={monkFace} />
          </g>

          {/* 머리 본체 */}
          <circle cx="100" cy="86" r="54" fill={monkBase} stroke={monkDark} strokeWidth="2.5" />

          {/* 🌟 하트 모양 살구색 얼굴 마스크 (곰돌이 둥근 써클 완벽 탈피!) */}
          <path d="M 68 70 C 60 52, 85 48, 100 68 C 115 48, 140 52, 132 70 C 145 92, 136 128, 100 134 C 64 128, 55 92, 68 70 Z" fill={monkFace} stroke={monkDark} strokeWidth="1.5" />

          {/* 눈 표정 */}
          {dm === 'happy' ? (
            <>
              <g transform="translate(68, 68) scale(1)"><path d="M 0 5 C 0 -1 5 -4.5 8 0.5 C 11 -4.5 16 -1 16 5 C 16 11 8 17 8 17 C 8 17 0 11 0 5 Z" fill="#EF4444" className="bear-heart-pulse" /></g>
              <g transform="translate(116, 68) scale(1)"><path d="M 0 5 C 0 -1 5 -4.5 8 0.5 C 11 -4.5 16 -1 16 5 C 16 11 8 17 8 17 C 8 17 0 11 0 5 Z" fill="#EF4444" className="bear-heart-pulse" /></g>
            </>
          ) : dm === 'reject' ? (
            <>
              <path d="M 70 72 L 88 82 M 70 82 L 88 72 M 112 72 L 130 82 M 112 82 L 130 72" stroke="#451A03" strokeWidth="3.5" strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx="80" cy="76" r="6" fill="#451A03" /><circle cx="82" cy="74" r="2.2" fill="#FFFFFF" />
              <circle cx="120" cy="76" r="6" fill="#451A03" /><circle cx="122" cy="74" r="2.2" fill="#FFFFFF" />
            </>
          )}

          {/* 원숭이 납작 콧구멍 2개 */}
          <circle cx="94" cy="94" r="2.5" fill="#78350F" />
          <circle cx="106" cy="94" r="2.5" fill="#78350F" />

          {/* 원숭이 입 */}
          {dm === 'mouth-open' ? (
            <ellipse cx="100" cy="114" rx="18" ry="15" fill="#DC2626" stroke="#451A03" strokeWidth="2" className="bear-mouth-open-anim" />
          ) : dm === 'eating' ? (
            <ellipse cx="100" cy="114" rx="14" ry={chewOpen ? 13 : 3} fill="#DC2626" stroke="#451A03" strokeWidth="2" style={{ transition: 'ry 0.12s ease' }} />
          ) : dm === 'reject' ? (
            <path d="M 86 116 Q 100 106 114 116" stroke="#451A03" strokeWidth="2.8" strokeLinecap="round" fill="none" />
          ) : (
            <path d="M 80 108 Q 100 122 120 108" stroke="#451A03" strokeWidth="3" strokeLinecap="round" fill="none" />
          )}
        </svg>
        {renderFX()}
      </div>
    );
  }

  // ═════════════════════════════════════════════════════════════════════════════
  // 🐶 5. 강아지 (Dog) – 롱 플로피 이어, 얼룩 패치 눈, 메롱 혓바닥, 방울 목걸이
  // ═════════════════════════════════════════════════════════════════════════════
  if (animal?.id === 'dog') {
    const dogBase = '#F59E0B';
    const dogDark = '#B45309';
    const dogSnout = '#FEF3C7';
    const earRotL = dm === 'happy' ? -30 : 15;
    const earRotR = dm === 'happy' ? 30 : -15;

    return (
      <div className={bodyClass} style={{ position: 'relative', width: '100%', maxWidth: '170px', height: '200px', margin: '0 auto' }}>
        <svg viewBox="0 0 200 245" width="100%" height="100%" style={{ overflow: 'visible' }}>
          {/* 강아지 꼬리 */}
          <path d={dm === 'happy' ? "M 135 190 Q 185 180 180 130" : "M 135 190 Q 170 185 165 155"} stroke={dogBase} strokeWidth="12" strokeLinecap="round" fill="none" />

          {/* 몸통 */}
          <ellipse cx="100" cy="178" rx="54" ry="48" fill={dogBase} stroke={dogDark} strokeWidth="2" />
          <ellipse cx="100" cy="182" rx="30" ry="26" fill={dogSnout} />

          {/* 빨간 목걸이 & 노란 방울 */}
          <rect x="72" y="142" width="56" height="10" rx="5" fill="#EF4444" />
          <circle cx="100" cy="152" r="7" fill="#FBBF24" stroke="#D97706" strokeWidth="2" />

          {/* 🌟 롱 플로피 이어 */}
          <ellipse cx="38" cy="74" rx="18" ry="38" fill={dogDark} transform={`rotate(${earRotL} 38 74)`} />
          <ellipse cx="162" cy="74" rx="18" ry="38" fill={dogDark} transform={`rotate(${earRotR} 162 74)`} />

          {/* 머리 */}
          <circle cx="100" cy="88" r="52" fill={dogBase} stroke={dogDark} strokeWidth="2" />

          {/* 🌟 한쪽 눈 큼직한 얼룩 패치 */}
          <ellipse cx="76" cy="80" rx="20" ry="18" fill={dogDark} opacity="0.45" transform="rotate(-10 76 80)" />

          {/* 🌟 돌출된 강아지 머즐 패치 */}
          <ellipse cx="100" cy="102" rx="32" ry="22" fill={dogSnout} />

          {/* 눈 표정 (순한 강아지 눈) */}
          {dm === 'happy' ? (
            <>
              <g transform="translate(70, 75) scale(1)"><path d="M 0 5 C 0 -1 5 -4.5 8 0.5 C 11 -4.5 16 -1 16 5 C 16 11 8 17 8 17 C 8 17 0 11 0 5 Z" fill="#EF4444" className="bear-heart-pulse" /></g>
              <g transform="translate(114, 75) scale(1)"><path d="M 0 5 C 0 -1 5 -4.5 8 0.5 C 11 -4.5 16 -1 16 5 C 16 11 8 17 8 17 C 8 17 0 11 0 5 Z" fill="#EF4444" className="bear-heart-pulse" /></g>
            </>
          ) : dm === 'reject' ? (
            <>
              <path d="M 68 76 L 86 86 M 68 86 L 86 76 M 114 76 L 132 86 M 114 86 L 132 76" stroke="#451A03" strokeWidth="3.5" strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx="78" cy="80" r="7" fill="#1C1917" /><circle cx="76" cy="77" r="3" fill="#FFFFFF" />
              <circle cx="122" cy="80" r="7" fill="#1C1917" /><circle cx="120" cy="77" r="3" fill="#FFFFFF" />
            </>
          )}

          {/* 촉촉한 큰 까만 코 */}
          <ellipse cx="100" cy="94" rx="12" ry="8.5" fill="#1C1917" />
          <ellipse cx="97" cy="92" rx="3.5" ry="2" fill="#78716C" opacity="0.6" />

          {/* 🌟 빼꼼 나온 강아지 혓바닥 & 입 */}
          {dm === 'mouth-open' ? (
            <ellipse cx="100" cy="114" rx="15" ry="14" fill="#DC2626" stroke="#1C1917" strokeWidth="2" className="bear-mouth-open-anim" />
          ) : dm === 'eating' ? (
            <ellipse cx="100" cy="114" rx="12" ry={chewOpen ? 12 : 3} fill="#DC2626" stroke="#1C1917" strokeWidth="2" style={{ transition: 'ry 0.12s ease' }} />
          ) : dm === 'reject' ? (
            <path d="M 88 112 Q 100 104 112 112" stroke="#1C1917" strokeWidth="2.5" strokeLinecap="round" fill="none" />
          ) : (
            <>
              <path d="M 86 104 Q 93 110 100 106 Q 107 110 114 104" stroke="#1C1917" strokeWidth="2.5" strokeLinecap="round" fill="none" />
              <path d="M 95 107 C 95 124, 105 124, 105 107 Z" fill="#F43F5E" stroke="#E11D48" strokeWidth="1" />
            </>
          )}

          {/* 앞발 */}
          <ellipse cx="74" cy="195" rx="16" ry="12" fill={dogSnout} stroke={dogDark} strokeWidth="2" />
          <ellipse cx="126" cy="195" rx="16" ry="12" fill={dogSnout} stroke={dogDark} strokeWidth="2" />
        </svg>
        {renderFX()}
      </div>
    );
  }

  // ═════════════════════════════════════════════════════════════════════════════
  // 🦁 6. 사자 (Lion) – 360도 거대한 불꽃 갈기털, 맹수 코와 턱선
  // ═════════════════════════════════════════════════════════════════════════════
  if (animal?.id === 'lion') {
    const lionBase = '#FBBF24';
    const lionMane = '#B45309';
    const lionManeDark = '#92400E';
    const lionSnout = '#FEF3C7';

    return (
      <div className={bodyClass} style={{ position: 'relative', width: '100%', maxWidth: '170px', height: '200px', margin: '0 auto' }}>
        <svg viewBox="0 0 200 245" width="100%" height="100%" style={{ overflow: 'visible' }}>
          {/* 붓 꼬리 */}
          <path d="M 135 190 Q 185 180 180 140" stroke={lionBase} strokeWidth="11" strokeLinecap="round" fill="none" />
          <ellipse cx="180" cy="135" rx="14" ry="18" fill={lionMane} />

          {/* 몸통 */}
          <ellipse cx="100" cy="180" rx="55" ry="48" fill={lionBase} stroke={lionManeDark} strokeWidth="2.5" />
          <ellipse cx="100" cy="184" rx="32" ry="26" fill={lionSnout} />

          {/* 🌟 360도 거대한 불꽃 모양 사자 갈기털 */}
          <circle cx="100" cy="88" r="72" fill={lionMane} stroke={lionManeDark} strokeWidth="3.5" />
          {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map(deg => (
            <circle key={deg} cx={100 + 66 * Math.cos(deg * Math.PI / 180)} cy={88 + 66 * Math.sin(deg * Math.PI / 180)} r="15" fill={lionMane} />
          ))}

          {/* 둥근 귀 */}
          <circle cx="54" cy="44" r="17" fill={lionBase} stroke={lionManeDark} strokeWidth="2.5" />
          <circle cx="54" cy="44" r="9" fill={lionMane} />
          <circle cx="146" cy="44" r="17" fill={lionBase} stroke={lionManeDark} strokeWidth="2.5" />
          <circle cx="146" cy="44" r="9" fill={lionMane} />

          {/* 맹수 얼굴 본체 */}
          <circle cx="100" cy="88" r="48" fill={lionBase} stroke={lionManeDark} strokeWidth="2.5" />
          <ellipse cx="100" cy="100" rx="28" ry="18" fill={lionSnout} />

          {/* 눈 표정 */}
          {dm === 'happy' ? (
            <>
              <g transform="translate(72, 74) scale(1)"><path d="M 0 5 C 0 -1 5 -4.5 8 0.5 C 11 -4.5 16 -1 16 5 C 16 11 8 17 8 17 C 8 17 0 11 0 5 Z" fill="#EF4444" className="bear-heart-pulse" /></g>
              <g transform="translate(112, 74) scale(1)"><path d="M 0 5 C 0 -1 5 -4.5 8 0.5 C 11 -4.5 16 -1 16 5 C 16 11 8 17 8 17 C 8 17 0 11 0 5 Z" fill="#EF4444" className="bear-heart-pulse" /></g>
            </>
          ) : dm === 'reject' ? (
            <>
              <path d="M 70 76 L 88 86 M 70 86 L 88 76 M 112 76 L 130 86 M 112 86 L 130 76" stroke="#451A03" strokeWidth="3.5" strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx="82" cy="78" r="7" fill="#1C1917" /><circle cx="80" cy="75" r="2.8" fill="#FFFFFF" />
              <circle cx="118" cy="78" r="7" fill="#1C1917" /><circle cx="116" cy="75" r="2.8" fill="#FFFFFF" />
            </>
          )}

          {/* 큼직한 각진 맹수 코 & 입 */}
          <polygon points="90,92 110,92 100,102" fill="#78350F" />
          {dm === 'mouth-open' ? (
            <ellipse cx="100" cy="114" rx="16" ry="14" fill="#DC2626" stroke="#451A03" strokeWidth="2" className="bear-mouth-open-anim" />
          ) : dm === 'eating' ? (
            <ellipse cx="100" cy="114" rx="13" ry={chewOpen ? 12 : 3} fill="#DC2626" stroke="#451A03" strokeWidth="2" style={{ transition: 'ry 0.12s ease' }} />
          ) : dm === 'reject' ? (
            <path d="M 88 112 Q 100 104 112 112" stroke="#451A03" strokeWidth="2.5" strokeLinecap="round" fill="none" />
          ) : (
            <path d="M 84 106 Q 92 112 100 108 Q 108 112 116 106" stroke="#451A03" strokeWidth="2.8" strokeLinecap="round" fill="none" />
          )}

          {/* 사자 수염 */}
          <g stroke="#78350F" strokeWidth="2.2" strokeLinecap="round">
            <line x1="52" y1="98" x2="78" y2="102" /><line x1="52" y1="108" x2="78" y2="108" />
            <line x1="148" y1="98" x2="122" y2="102" /><line x1="148" y1="108" x2="122" y2="108" />
          </g>

          <ellipse cx="72" cy="196" rx="18" ry="12" fill={lionBase} stroke={lionManeDark} strokeWidth="2" />
          <ellipse cx="128" cy="196" rx="18" ry="12" fill={lionBase} stroke={lionManeDark} strokeWidth="2" />
        </svg>
        {renderFX()}
      </div>
    );
  }

  // ═════════════════════════════════════════════════════════════════════════════
  // 🐘 7. 코끼리 (Elephant) – 거대한 부채꼴 왕귀, S자 긴 코, 하얀 상아 (주둥이 써클 제거)
  // ═════════════════════════════════════════════════════════════════════════════
  if (animal?.id === 'elephant') {
    const eleBase = '#93C5FD';
    const eleDark = '#1D4ED8';
    const eleInner = '#DBEAFE';
    const trunkD = dm === 'happy' || dm === 'eating'
      ? "M 100 96 Q 88 130 115 142 Q 132 145 138 122"
      : dm === 'mouth-open'
        ? "M 100 96 Q 85 122 128 126"
        : "M 100 96 Q 92 135 108 152 Q 118 158 126 142";

    return (
      <div className={bodyClass} style={{ position: 'relative', width: '100%', maxWidth: '170px', height: '200px', margin: '0 auto' }}>
        <svg viewBox="0 0 200 245" width="100%" height="100%" style={{ overflow: 'visible' }}>
          {/* 🌟 양옆으로 거대한 부채꼴 왕귀 2개 */}
          <ellipse cx="30" cy="85" rx="38" ry="44" fill={eleBase} stroke={eleDark} strokeWidth="3" />
          <ellipse cx="32" cy="85" rx="22" ry="28" fill={eleInner} />
          <ellipse cx="170" cy="85" rx="38" ry="44" fill={eleBase} stroke={eleDark} strokeWidth="3" />
          <ellipse cx="168" cy="85" rx="22" ry="28" fill={eleInner} />

          {/* 몸통 */}
          <ellipse cx="100" cy="180" rx="58" ry="50" fill={eleBase} stroke={eleDark} strokeWidth="3" />
          <ellipse cx="100" cy="185" rx="34" ry="28" fill={eleInner} opacity="0.8" />

          {/* 머리 (주둥이 써클 완전 제거) */}
          <circle cx="100" cy="88" r="50" fill={eleBase} stroke={eleDark} strokeWidth="3" />

          {/* 🌟 하얀 앙증맞은 상아 2개 (Tusks) */}
          <path d="M 82 105 Q 68 122 64 112 Q 74 98 82 105 Z" fill="#FFFFFF" stroke={eleDark} strokeWidth="1.8" />
          <path d="M 118 105 Q 132 122 136 112 Q 126 98 118 105 Z" fill="#FFFFFF" stroke={eleDark} strokeWidth="1.8" />

          {/* 눈 표정 */}
          {dm === 'happy' ? (
            <>
              <g transform="translate(70, 72) scale(1)"><path d="M 0 5 C 0 -1 5 -4.5 8 0.5 C 11 -4.5 16 -1 16 5 C 16 11 8 17 8 17 C 8 17 0 11 0 5 Z" fill="#EF4444" className="bear-heart-pulse" /></g>
              <g transform="translate(114, 72) scale(1)"><path d="M 0 5 C 0 -1 5 -4.5 8 0.5 C 11 -4.5 16 -1 16 5 C 16 11 8 17 8 17 C 8 17 0 11 0 5 Z" fill="#EF4444" className="bear-heart-pulse" /></g>
            </>
          ) : dm === 'reject' ? (
            <>
              <path d="M 68 76 L 86 86 M 68 86 L 86 76 M 114 76 L 132 86 M 114 86 L 132 76" stroke="#1E3A8A" strokeWidth="3.5" strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx="80" cy="78" r="6.5" fill="#1E3A8A" /><circle cx="78" cy="75" r="2.5" fill="#FFFFFF" />
              <circle cx="120" cy="78" r="6.5" fill="#1E3A8A" /><circle cx="118" cy="75" r="2.5" fill="#FFFFFF" />
            </>
          )}

          {/* 🌟 길게 뻗은 코끼리 코 (Trunk) */}
          <path d={trunkD} stroke={eleBase} strokeWidth="22" strokeLinecap="round" fill="none" />
          <path d={trunkD} stroke={eleDark} strokeWidth="3" strokeLinecap="round" fill="none" />
          <path d="M 94 112 Q 100 116 106 112" stroke={eleDark} strokeWidth="2" strokeLinecap="round" fill="none" />

          {/* 기둥 다리 */}
          <rect x="58" y="185" width="28" height="24" rx="8" fill={eleBase} stroke={eleDark} strokeWidth="2.5" />
          <rect x="114" y="185" width="28" height="24" rx="8" fill={eleBase} stroke={eleDark} strokeWidth="2.5" />
        </svg>
        {renderFX()}
      </div>
    );
  }

  // ═════════════════════════════════════════════════════════════════════════════
  // 🐼 8. 판다 (Panda) – 흑백 투톤 & 칠흑 같은 콩깍지 눈 패치 (주둥이 써클 제거)
  // ═════════════════════════════════════════════════════════════════════════════
  if (animal?.id === 'panda') {
    const panWhite = '#FFFFFF';
    const panBlack = '#0F172A';
    const armL = dm === 'happy' ? "M 52 155 Q 15 105 30 75" : dm === 'reject' ? "M 52 155 Q 60 135 85 145" : "M 52 155 Q 26 170 32 195";
    const armR = dm === 'happy' ? "M 148 155 Q 185 105 170 75" : dm === 'reject' ? "M 148 155 Q 140 135 115 145" : "M 148 155 Q 174 170 168 195";

    return (
      <div className={bodyClass} style={{ position: 'relative', width: '100%', maxWidth: '170px', height: '200px', margin: '0 auto' }}>
        <svg viewBox="0 0 200 245" width="100%" height="100%" style={{ overflow: 'visible' }}>
          {/* 검은 어깨 팔 */}
          <path d={armL} stroke={panBlack} strokeWidth="18" strokeLinecap="round" fill="none" />
          <path d={armR} stroke={panBlack} strokeWidth="18" strokeLinecap="round" fill="none" />

          {/* 하얀 몸통 */}
          <ellipse cx="100" cy="180" rx="56" ry="50" fill={panWhite} stroke="#CBD5E1" strokeWidth="2.5" />
          <ellipse cx="100" cy="150" rx="46" ry="16" fill={panBlack} opacity="0.95" />

          {/* 🌟 까맣고 동글동글한 판다 귀 2개 */}
          <circle cx="54" cy="45" r="24" fill={panBlack} />
          <circle cx="146" cy="45" r="24" fill={panBlack} />

          {/* 하얀 머리 */}
          <circle cx="100" cy="90" r="54" fill={panWhite} stroke="#CBD5E1" strokeWidth="2.5" />

          {/* 🌟 판다의 상징: 검은색 타원형 콩깍지 눈 패치 2개 */}
          <ellipse cx="74" cy="80" rx="18" ry="14" fill={panBlack} transform="rotate(-15 74 80)" />
          <ellipse cx="126" cy="80" rx="18" ry="14" fill={panBlack} transform="rotate(15 126 80)" />

          {/* 눈 표정 */}
          {dm === 'happy' ? (
            <>
              <g transform="translate(66, 72) scale(1)"><path d="M 0 5 C 0 -1 5 -4.5 8 0.5 C 11 -4.5 16 -1 16 5 C 16 11 8 17 8 17 C 8 17 0 11 0 5 Z" fill="#EF4444" className="bear-heart-pulse" /></g>
              <g transform="translate(118, 72) scale(1)"><path d="M 0 5 C 0 -1 5 -4.5 8 0.5 C 11 -4.5 16 -1 16 5 C 16 11 8 17 8 17 C 8 17 0 11 0 5 Z" fill="#EF4444" className="bear-heart-pulse" /></g>
            </>
          ) : dm === 'reject' ? (
            <>
              <path d="M 66 76 L 82 84 M 66 84 L 82 76 M 118 76 L 134 84 M 118 84 L 134 76" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx="74" cy="80" r="5" fill="#FFFFFF" /><circle cx="74" cy="80" r="2.2" fill="#0F172A" />
              <circle cx="126" cy="80" r="5" fill="#FFFFFF" /><circle cx="126" cy="80" r="2.2" fill="#0F172A" />
            </>
          )}

          {/* 둥근 코 & 입 */}
          <ellipse cx="100" cy="98" rx="9" ry="7" fill={panBlack} />
          {dm === 'mouth-open' ? (
            <ellipse cx="100" cy="114" rx="15" ry="14" fill="#DC2626" stroke={panBlack} strokeWidth="2" className="bear-mouth-open-anim" />
          ) : dm === 'eating' ? (
            <ellipse cx="100" cy="114" rx="12" ry={chewOpen ? 12 : 3} fill="#DC2626" stroke={panBlack} strokeWidth="2" style={{ transition: 'ry 0.12s ease' }} />
          ) : dm === 'reject' ? (
            <path d="M 88 114 Q 100 106 112 114" stroke={panBlack} strokeWidth="2.5" strokeLinecap="round" fill="none" />
          ) : (
            <path d="M 88 108 Q 94 114 100 110 Q 106 114 112 108" stroke={panBlack} strokeWidth="2.5" strokeLinecap="round" fill="none" />
          )}

          <circle cx="58" cy="104" r="11" fill="#FDA4AF" opacity="0.65" />
          <circle cx="142" cy="104" r="11" fill="#FDA4AF" opacity="0.65" />
        </svg>
        {renderFX()}
      </div>
    );
  }

  // ═════════════════════════════════════════════════════════════════════════════
  // 🐷 9. 돼지 (Pig) – 거대한 분홍 돼지코(콧구멍 2개), 접힌 핑크 세모 귀 (원형 써클 탈피!)
  // ═════════════════════════════════════════════════════════════════════════════
  if (animal?.id === 'pig') {
    const pigPink = '#FDA4AF';
    const pigDark = '#E11D48';
    const pigSnout = '#FB7185';
    const armL = dm === 'happy' ? "M 52 155 Q 15 105 30 75" : dm === 'reject' ? "M 52 155 Q 60 135 85 145" : "M 52 155 Q 26 170 32 195";
    const armR = dm === 'happy' ? "M 148 155 Q 185 105 170 75" : dm === 'reject' ? "M 148 155 Q 140 135 115 145" : "M 148 155 Q 174 170 168 195";

    return (
      <div className={bodyClass} style={{ position: 'relative', width: '100%', maxWidth: '170px', height: '200px', margin: '0 auto' }}>
        <svg viewBox="0 0 200 245" width="100%" height="100%" style={{ overflow: 'visible' }}>
          {/* 스프링 모양 꼬리 */}
          <path d={dm === 'happy' ? "M 140 190 Q 170 175 165 155 Q 160 135 175 140" : "M 140 190 Q 165 180 160 165 Q 155 150 170 155"}
            stroke={pigDark} strokeWidth="6" strokeLinecap="round" fill="none" />

          {/* 팔 */}
          <path d={armL} stroke={pigDark} strokeWidth="15" strokeLinecap="round" fill="none" />
          <path d={armR} stroke={pigDark} strokeWidth="15" strokeLinecap="round" fill="none" />

          {/* 포동포동 몸통 */}
          <ellipse cx="100" cy="178" rx="58" ry="50" fill={pigPink} stroke={pigDark} strokeWidth="3" />
          <ellipse cx="100" cy="182" rx="34" ry="28" fill="#FFF1F2" />

          {/* 🌟 접힌 핑크 세모 귀 2개 */}
          <polygon points="42,70 60,22 84,55" fill={pigDark} />
          <polygon points="46,65 60,30 78,54" fill="#FFE4E6" />
          <polygon points="158,70 140,22 116,55" fill={pigDark} />
          <polygon points="154,65 140,30 122,54" fill="#FFE4E6" />

          {/* 머리 */}
          <circle cx="100" cy="88" r="54" fill={pigPink} stroke={pigDark} strokeWidth="3" />

          {/* 눈 표정 (눈웃음치는 돼지 눈) */}
          {dm === 'happy' ? (
            <>
              <g transform="translate(70, 68) scale(1)"><path d="M 0 5 C 0 -1 5 -4.5 8 0.5 C 11 -4.5 16 -1 16 5 C 16 11 8 17 8 17 C 8 17 0 11 0 5 Z" fill="#EF4444" className="bear-heart-pulse" /></g>
              <g transform="translate(114, 68) scale(1)"><path d="M 0 5 C 0 -1 5 -4.5 8 0.5 C 11 -4.5 16 -1 16 5 C 16 11 8 17 8 17 C 8 17 0 11 0 5 Z" fill="#EF4444" className="bear-heart-pulse" /></g>
            </>
          ) : dm === 'reject' ? (
            <>
              <path d="M 68 72 L 86 82 M 68 82 L 86 72 M 114 72 L 132 82 M 114 82 L 132 72" stroke="#881337" strokeWidth="3.5" strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx="78" cy="74" r="6.5" fill="#881337" /><circle cx="76" cy="71" r="2.5" fill="#FFFFFF" />
              <circle cx="122" cy="74" r="6.5" fill="#881337" /><circle cx="120" cy="71" r="2.5" fill="#FFFFFF" />
            </>
          )}

          {/* 🌟 얼굴 정중앙을 차지하는 큼직한 타원형 돼지코 (누가 봐도 돼지!) */}
          <ellipse cx="100" cy="98" rx="26" ry="18" fill={pigSnout} stroke={pigDark} strokeWidth="3" />
          <ellipse cx="91" cy="98" rx="5.5" ry="7" fill="#881337" />
          <ellipse cx="109" cy="98" rx="5.5" ry="7" fill="#881337" />

          {/* 입 */}
          {dm === 'mouth-open' ? (
            <ellipse cx="100" cy="122" rx="16" ry="14" fill="#DC2626" stroke="#881337" strokeWidth="2" className="bear-mouth-open-anim" />
          ) : dm === 'eating' ? (
            <ellipse cx="100" cy="122" rx="13" ry={chewOpen ? 12 : 3} fill="#DC2626" stroke="#881337" strokeWidth="2" style={{ transition: 'ry 0.12s ease' }} />
          ) : dm === 'reject' ? (
            <path d="M 88 122 Q 100 114 112 122" stroke="#881337" strokeWidth="2.8" strokeLinecap="round" fill="none" />
          ) : (
            <path d="M 86 118 Q 100 128 114 118" stroke="#881337" strokeWidth="2.8" strokeLinecap="round" fill="none" />
          )}

          <circle cx="58" cy="98" r="11" fill="#F43F5E" opacity="0.55" />
          <circle cx="142" cy="98" r="11" fill="#F43F5E" opacity="0.55" />
        </svg>
        {renderFX()}
      </div>
    );
  }

  // ═════════════════════════════════════════════════════════════════════════════
  // 🐻 10. 곰돌이 (Bear) – 포근한 꿀단지 브라운 & 동글동글 곰 귀
  // ═════════════════════════════════════════════════════════════════════════════
  const bearBase = '#C8952E';
  const bearDark = '#854D0E';
  const bearSnout = '#E8C87A';
  const armL = dm === 'happy' ? "M 48 160 Q 12 118 22 88" : dm === 'reject' ? "M 48 160 Q 50 140 80 148" : "M 48 160 Q 28 175 22 198";
  const armR = dm === 'happy' ? "M 152 160 Q 188 118 178 88" : dm === 'reject' ? "M 152 160 Q 150 140 120 148" : "M 152 160 Q 172 175 178 198";

  return (
    <div className={bodyClass} style={{ position: 'relative', width: '100%', maxWidth: '170px', height: '200px', margin: '0 auto' }}>
      <svg viewBox="0 0 200 245" width="100%" height="100%" style={{ overflow: 'visible' }}>
        <path d={armL} stroke={bearDark} strokeWidth="16" strokeLinecap="round" fill="none" style={{ transition: 'all 0.45s cubic-bezier(0.34,1.56,0.64,1)' }} />
        <path d={armR} stroke={bearDark} strokeWidth="16" strokeLinecap="round" fill="none" style={{ transition: 'all 0.45s cubic-bezier(0.34,1.56,0.64,1)' }} />
        <ellipse cx="100" cy="178" rx="56" ry="50" fill={bearBase} stroke={bearDark} strokeWidth="2.5" />
        <ellipse cx="100" cy="182" rx="32" ry="28" fill={bearSnout} opacity="0.9" />

        {/* 둥근 곰 귀 */}
        <circle cx="54" cy="42" r="22" fill={bearDark} />
        <circle cx="146" cy="42" r="22" fill={bearDark} />
        <circle cx="54" cy="42" r="12" fill="#FFCAD4" />
        <circle cx="146" cy="42" r="12" fill="#FFCAD4" />

        <circle cx="100" cy="88" r="54" fill={bearBase} stroke={bearDark} strokeWidth="2.5" />
        <ellipse cx="100" cy="98" rx="34" ry="28" fill={bearSnout} />

        {dm === 'happy' ? (
          <>
            <g transform="translate(72, 70) scale(1)"><path d="M 0 5 C 0 -1 5 -4.5 8 0.5 C 11 -4.5 16 -1 16 5 C 16 11 8 17 8 17 C 8 17 0 11 0 5 Z" fill="#ef4444" className="bear-heart-pulse" /></g>
            <g transform="translate(112, 70) scale(1)"><path d="M 0 5 C 0 -1 5 -4.5 8 0.5 C 11 -4.5 16 -1 16 5 C 16 11 8 17 8 17 C 8 17 0 11 0 5 Z" fill="#ef4444" className="bear-heart-pulse" /></g>
          </>
        ) : dm === 'reject' ? (
          <>
            <path d="M 73 74 L 89 82 M 73 82 L 89 74 M 111 74 L 127 82 M 111 82 L 127 74" stroke="#3E2723" strokeWidth="3.5" strokeLinecap="round" fill="none" />
          </>
        ) : (
          <>
            <circle cx="80" cy="76" r="6.5" fill="#3E2723" /><circle cx="82" cy="74" r="2.5" fill="white" />
            <circle cx="120" cy="76" r="6.5" fill="#3E2723" /><circle cx="122" cy="74" r="2.5" fill="white" />
          </>
        )}

        <ellipse cx="100" cy="94" rx="8" ry="6" fill="#3E2723" />
        {dm === 'mouth-open' ? (
          <ellipse cx="100" cy="112" rx="14" ry="15" fill="#D32F2F" stroke="#3E2723" strokeWidth="2" className="bear-mouth-open-anim" />
        ) : dm === 'eating' ? (
          <ellipse cx="100" cy="110" rx="12" ry={chewOpen ? 14 : 4} fill="#D32F2F" stroke="#3E2723" strokeWidth="2" style={{ transition: 'ry 0.12s ease' }} />
        ) : dm === 'reject' ? (
          <path d="M 86 110 Q 100 102 114 110" stroke="#3E2723" strokeWidth="2.5" strokeLinecap="round" fill="none" />
        ) : (
          <path d="M 88 104 Q 100 115 112 104" stroke="#3E2723" strokeWidth="2.8" strokeLinecap="round" fill="none" />
        )}

        <circle cx="60" cy="96" r="11" fill="#FF9999" opacity="0.6" />
        <circle cx="140" cy="96" r="11" fill="#FF9999" opacity="0.6" />
      </svg>
      {renderFX()}
    </div>
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// 🔊 한국어 음성 안내 (남성 아나운서 MP3 우선 + 브라우저 TTS 대체)
// ═════════════════════════════════════════════════════════════════════════════

// 브라우저 보이스 캐시 및 비동기 이벤트 리스너 등록 (아이패드 Safari 보이스 늦은 로딩 대응)
let cachedVoices = [];
function updateVoicesCache() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    const list = window.speechSynthesis.getVoices();
    if (list && list.length > 0) {
      cachedVoices = list;
    }
  }
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  updateVoicesCache();
  if ('onvoiceschanged' in window.speechSynthesis) {
    window.speechSynthesis.onvoiceschanged = updateVoicesCache;
  }
}

// 보이스 객체 획득 및 성별/기기 환경 분석
export function getKoreanVoiceInfo() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return { voice: null, isMale: false };
  let voices = cachedVoices.length > 0 ? cachedVoices : window.speechSynthesis.getVoices();
  if (voices && voices.length > 0) cachedVoices = voices;
  if (!voices || voices.length === 0) return { voice: null, isMale: false };

  const koreanVoices = voices.filter(v => v.lang === 'ko-KR' || v.lang.startsWith('ko') || v.lang.includes('ko'));
  if (koreanVoices.length === 0) return { voice: null, isMale: false };

  const scoredVoices = koreanVoices.map(voice => {
    const name = voice.name.toLowerCase();
    const uri = (voice.voiceURI || '').toLowerCase();
    let score = 0;
    let isMale = false;

    // 🏆 다정하고 나긋나긋한 남성 목소리 최우선 1순위 (PC InJoon Natural, 봉진, 국민, Apple Siri Male 등)
    if (name.includes('injoon') || name.includes('인준')) { score += 1000; isMale = true; }
    else if (name.includes('bongjin') || name.includes('봉진')) { score += 850; isMale = true; }
    else if (name.includes('gookmin') || name.includes('국민')) { score += 750; isMale = true; }
    else if (name.includes('male') || uri.includes('male') || name.includes('남성') || name.includes('남자')) { score += 650; isMale = true; }
    else if (name.includes('siri') && (name.includes('1') || name.includes('voice 1') || name.includes('음성 1') || name.includes('남'))) { score += 600; isMale = true; }
    else if (name.includes('sinji') || name.includes('신지')) { score += 400; isMale = true; }

    if (name.includes('natural')) score += 100;
    if (name.includes('online')) score += 90;
    if (name.includes('neural')) score += 90;
    if (name.includes('premium') || name.includes('enhanced')) score += 80;

    // ❌ 여성 목소리는 점수 감점 (남성 음성이 없을 때만 최종 선택되도록 함)
    const isFemale = name.includes('sunhi') || name.includes('선희') ||
      name.includes('yuna') || name.includes('유나') ||
      name.includes('heami') || name.includes('혜미') ||
      name.includes('seoyeon') || name.includes('서연') ||
      name.includes('gaeun') || name.includes('가은') ||
      name.includes('female') || uri.includes('female') ||
      name.includes('여성') || name.includes('여자') ||
      (name.includes('siri') && (name.includes('2') || name.includes('voice 2') || name.includes('음성 2')));

    if (isFemale) {
      score -= 500;
      isMale = false;
    }

    if (name.includes('desktop')) score -= 100;
    if (name.includes('sapi5')) score -= 100;

    return { voice, score, isMale };
  });

  scoredVoices.sort((a, b) => b.score - a.score);
  const best = scoredVoices[0];
  return { voice: best.voice, isMale: !!best.isMale };
}

// 📱 iOS Safari WebKit GC(가비지 컬렉터)로 인한 발화 중단 방지용 전역 배열
if (typeof window !== 'undefined') {
  window._activeUtterances = window._activeUtterances || [];
}

let nativeSpeechTimer = null;

// 브라우저 TTS 대기열 비우기 (예전 문장이 쌓여 여러 번 반복되는 현상 방지)
function cancelNativeSpeech() {
  if (nativeSpeechTimer) {
    clearTimeout(nativeSpeechTimer);
    nativeSpeechTimer = null;
  }
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    const synth = window.speechSynthesis;
    if (synth.speaking || synth.pending) synth.cancel();
  } catch (e) { }
}

// 브라우저 기본 TTS (MP3가 없는 문장 / MP3 재생 실패 시 대체용)
function speakNativeKorean(spokenText, { pitch = 1.0, rate = 0.95 } = {}) {
  if (audioEngine.muted) return;
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    const utterance = new SpeechSynthesisUtterance(spokenText);
    utterance.lang = 'ko-KR';

    const isIOS = typeof navigator !== 'undefined' && (
      /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
    );
    // 📱 iOS Safari에서는 특정 voice 객체(미다운로드 Siri 등) 지정 시 발화가 드롭되므로 기본 한국어 음성 사용
    const { voice: bestVoice } = getKoreanVoiceInfo();
    if (!isIOS && bestVoice) utterance.voice = bestVoice;
    // 피치를 억지로 낮추면 기계음처럼 들리므로 자연스러운 범위로만 조절
    utterance.pitch = Math.max(0.9, Math.min(1.1, pitch));
    utterance.rate = Math.max(0.85, Math.min(1.0, rate));

    const cleanup = () => {
      const idx = window._activeUtterances.indexOf(utterance);
      if (idx > -1) window._activeUtterances.splice(idx, 1);
    };
    utterance.onend = cleanup;
    utterance.onerror = cleanup;
    window._activeUtterances.push(utterance);

    // 말하고 있는 게 없으면 바로 발화한다 (터치 이벤트 안에서 말해야 iOS 가 막지 않는다)
    const synth = window.speechSynthesis;
    if (!nativeSpeechTimer && !synth.speaking && !synth.pending) {
      try { synth.resume(); synth.speak(utterance); } catch (e) { }
      return;
    }
    // cancel() 직후 바로 speak() 하면 iOS에서 발화가 누락되므로 짧게 띄운 뒤 한 문장만 발화
    cancelNativeSpeech();
    nativeSpeechTimer = setTimeout(() => {
      nativeSpeechTimer = null;
      try {
        window.speechSynthesis.resume();
        window.speechSynthesis.speak(utterance);
      } catch (e) { }
    }, 80);
  } catch (err) {
    console.warn('TTS playback error:', err);
  }
}

// 🎙️ 음성 안내: 남성 아나운서 MP3가 있으면 MP3로, 없으면 브라우저 TTS로 읽는다.
// 이전 음성은 항상 끊고 새 음성 하나만 재생한다.
export function speakNaturalKorean(text, ttsOptions = {}) {
  if (typeof window === 'undefined') return;
  const spokenText = formatSpokenKoreanText(text);
  if (!spokenText) return;
  const url = voiceClipUrl(spokenText) || remoteVoiceUrl(spokenText);
  if (url) {
    audioEngine.playVoiceClip(url, () => speakNativeKorean(spokenText, ttsOptions));
  } else {
    audioEngine.stopVoice();
    if (!audioEngine.muted) speakNativeKorean(spokenText, ttsOptions);
  }
}

// ═════════════════════════════════════════════════════════════════════════════
// 🌊 신비 바다 생물 실제 형태 SVG 벡터 아트워크 (8종 실체 디자인)
// ═════════════════════════════════════════════════════════════════════════════
function OceanCreatureSVG({ id, isTarget, isFound, isActive }) {
  // 1. 🐟 니모 열대어
  if (id === 'fish') {
    return (
      <svg viewBox="0 0 130 95" width="100%" height="100%" style={{ filter: 'drop-shadow(0 8px 16px rgba(0,0,0,0.35))', overflow: 'visible' }}>
        {/* 등지느러미 */}
        <path d="M 45 26 Q 65 8 90 28 Q 70 20 45 26 Z" fill="#fb923c" stroke="#ea580c" strokeWidth="2.5" />
        {/* 배지느러미 */}
        <path d="M 50 68 Q 68 86 85 70 Q 70 74 50 68 Z" fill="#fb923c" stroke="#ea580c" strokeWidth="2.5" />
        {/* 꼬리지느러미 */}
        <path d="M 28 48 L 4 22 Q 18 48 4 74 Z" fill="#f97316" stroke="#ea580c" strokeWidth="3" />
        <path d="M 22 48 L 8 30 Q 18 48 8 66 Z" fill="#fb923c" opacity="0.8" />

        {/* 몸통 (주황색 유선형) */}
        <ellipse cx="68" cy="48" rx="42" ry="26" fill="#f97316" stroke="#ea580c" strokeWidth="3.5" />
        <ellipse cx="68" cy="44" rx="38" ry="20" fill="url(#fishGrad)" opacity="0.4" />

        {/* 흰색/검은 줄무늬 1 */}
        <path d="M 52 23 Q 46 48 52 73" stroke="#1e293b" strokeWidth="9" strokeLinecap="round" fill="none" />
        <path d="M 52 23 Q 46 48 52 73" stroke="#ffffff" strokeWidth="6" strokeLinecap="round" fill="none" />

        {/* 흰색/검은 줄무늬 2 */}
        <path d="M 78 24 Q 72 48 78 72" stroke="#1e293b" strokeWidth="8" strokeLinecap="round" fill="none" />
        <path d="M 78 24 Q 72 48 78 72" stroke="#ffffff" strokeWidth="5.5" strokeLinecap="round" fill="none" />

        {/* 가슴지느러미 */}
        <ellipse cx="62" cy="54" rx="12" ry="8" fill="#fbbf24" stroke="#d97706" strokeWidth="2" transform="rotate(-15 62 54)" />

        {/* 초롱초롱 눈 */}
        <circle cx="94" cy="42" r="8.5" fill="#ffffff" stroke="#ea580c" strokeWidth="2" />
        <circle cx="96" cy="42" r="5" fill="#0f172a" />
        <circle cx="98" cy="40" r="2" fill="#ffffff" />
        <circle cx="94" cy="44" r="1" fill="#ffffff" />

        {/* 볼터치 & 입술 */}
        <circle cx="88" cy="54" r="5" fill="#f43f5e" opacity="0.75" />
        <path d="M 106 48 Q 112 50 106 54" stroke="#ea580c" strokeWidth="3" strokeLinecap="round" fill="none" />

        <defs>
          <linearGradient id="fishGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ffedd5" />
            <stop offset="100%" stopColor="#f97316" />
          </linearGradient>
        </defs>
      </svg>
    );
  }

  // 2. 🐙 말랑 뽀글 문어
  if (id === 'octopus') {
    return (
      <svg viewBox="0 0 130 120" width="100%" height="100%" style={{ filter: 'drop-shadow(0 8px 16px rgba(0,0,0,0.35))', overflow: 'visible' }}>
        {/* 8개의 물결치는 문어 다리 */}
        <g stroke="#db2777" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M 28 80 Q 14 96 16 112" />
          <path d="M 40 86 Q 30 106 38 116" />
          <path d="M 52 88 Q 50 110 58 118" />
          <path d="M 65 88 Q 65 110 65 118" />
          <path d="M 78 88 Q 80 110 72 118" />
          <path d="M 90 86 Q 100 106 92 116" />
          <path d="M 102 80 Q 116 96 114 112" />
        </g>
        <g stroke="#f472b6" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M 28 80 Q 14 96 16 112" />
          <path d="M 40 86 Q 30 106 38 116" />
          <path d="M 52 88 Q 50 110 58 118" />
          <path d="M 65 88 Q 65 110 65 118" />
          <path d="M 78 88 Q 80 110 72 118" />
          <path d="M 90 86 Q 100 106 92 116" />
          <path d="M 102 80 Q 116 96 114 112" />
        </g>
        {/* 동글동글 빨판 */}
        <circle cx="16" cy="108" r="3" fill="#fef08a" />
        <circle cx="36" cy="112" r="3" fill="#fef08a" />
        <circle cx="56" cy="114" r="3" fill="#fef08a" />
        <circle cx="74" cy="114" r="3" fill="#fef08a" />
        <circle cx="94" cy="112" r="3" fill="#fef08a" />
        <circle cx="114" cy="108" r="3" fill="#fef08a" />

        {/* 돔형 문어 머리 */}
        <ellipse cx="65" cy="50" rx="42" ry="38" fill="#ec4899" stroke="#db2777" strokeWidth="4" />
        <ellipse cx="65" cy="44" rx="36" ry="30" fill="url(#octoGrad)" opacity="0.5" />

        {/* 머리 위 물방울 리본/하이라이트 */}
        <ellipse cx="50" cy="24" rx="8" ry="4" fill="#ffffff" opacity="0.6" transform="rotate(-20 50 24)" />

        {/* 초롱초롱 눈망울 */}
        <circle cx="48" cy="50" r="8" fill="#ffffff" />
        <circle cx="50" cy="50" r="5" fill="#1e1b4b" />
        <circle cx="52" cy="48" r="2" fill="#ffffff" />
        <circle cx="48" cy="52" r="1" fill="#ffffff" />

        <circle cx="82" cy="50" r="8" fill="#ffffff" />
        <circle cx="80" cy="50" r="5" fill="#1e1b4b" />
        <circle cx="82" cy="48" r="2" fill="#ffffff" />
        <circle cx="78" cy="52" r="1" fill="#ffffff" />

        {/* 볼터치 & 입 */}
        <circle cx="38" cy="60" r="6" fill="#f43f5e" opacity="0.8" />
        <circle cx="92" cy="60" r="6" fill="#f43f5e" opacity="0.8" />
        <ellipse cx="65" cy="64" rx="7" ry="5" fill="#831843" />
        <ellipse cx="65" cy="62" rx="4" ry="2" fill="#fda4af" />

        <defs>
          <linearGradient id="octoGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#fdf2f8" />
            <stop offset="100%" stopColor="#ec4899" />
          </linearGradient>
        </defs>
      </svg>
    );
  }

  // 3. 🦀 꽃게
  if (id === 'crab') {
    return (
      <svg viewBox="0 0 135 105" width="100%" height="100%" style={{ filter: 'drop-shadow(0 8px 16px rgba(0,0,0,0.35))', overflow: 'visible' }}>
        {/* 6개 걷는다리 */}
        <g stroke="#b91c1c" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M 38 65 Q 18 70 12 88" />
          <path d="M 42 74 Q 24 85 20 100" />
          <path d="M 48 82 Q 34 96 32 106" />

          <path d="M 97 65 Q 117 70 123 88" />
          <path d="M 93 74 Q 111 85 115 100" />
          <path d="M 87 82 Q 101 96 103 106" />
        </g>
        <g stroke="#ef4444" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M 38 65 Q 18 70 12 88" />
          <path d="M 42 74 Q 24 85 20 100" />
          <path d="M 48 82 Q 34 96 32 106" />

          <path d="M 97 65 Q 117 70 123 88" />
          <path d="M 93 74 Q 111 85 115 100" />
          <path d="M 87 82 Q 101 96 103 106" />
        </g>

        {/* 좌우 커다란 집게발 */}
        {/* 왼쪽 집게 */}
        <path d="M 35 55 Q 18 36 24 20" stroke="#b91c1c" strokeWidth="7" strokeLinecap="round" fill="none" />
        <ellipse cx="22" cy="18" rx="14" ry="11" fill="#ef4444" stroke="#b91c1c" strokeWidth="3" transform="rotate(-30 22 18)" />
        <path d="M 12 12 Q 22 2 30 14" stroke="#b91c1c" strokeWidth="4" fill="none" strokeLinecap="round" />

        {/* 오른쪽 집게 */}
        <path d="M 100 55 Q 117 36 111 20" stroke="#b91c1c" strokeWidth="7" strokeLinecap="round" fill="none" />
        <ellipse cx="113" cy="18" rx="14" ry="11" fill="#ef4444" stroke="#b91c1c" strokeWidth="3" transform="rotate(30 113 18)" />
        <path d="M 123 12 Q 113 2 105 14" stroke="#b91c1c" strokeWidth="4" fill="none" strokeLinecap="round" />

        {/* 꽃게 둥근 등껍질 */}
        <ellipse cx="67" cy="68" rx="38" ry="26" fill="#ef4444" stroke="#b91c1c" strokeWidth="4" />
        <ellipse cx="67" cy="62" rx="32" ry="18" fill="url(#crabGrad)" opacity="0.4" />

        {/* 위로 솟은 두 눈자루 */}
        <line x1="52" y1="50" x2="48" y2="34" stroke="#b91c1c" strokeWidth="5" strokeLinecap="round" />
        <line x1="82" y1="50" x2="86" y2="34" stroke="#b91c1c" strokeWidth="5" strokeLinecap="round" />
        <circle cx="48" cy="32" r="9" fill="#ffffff" stroke="#b91c1c" strokeWidth="2.5" />
        <circle cx="50" cy="32" r="5" fill="#0f172a" /><circle cx="52" cy="30" r="2" fill="#ffffff" />
        <circle cx="86" cy="32" r="9" fill="#ffffff" stroke="#b91c1c" strokeWidth="2.5" />
        <circle cx="84" cy="32" r="5" fill="#0f172a" /><circle cx="86" cy="30" r="2" fill="#ffffff" />

        {/* 볼터치 & 방긋 입 */}
        <circle cx="46" cy="72" r="5.5" fill="#fb7185" opacity="0.8" />
        <circle cx="88" cy="72" r="5.5" fill="#fb7185" opacity="0.8" />
        <path d="M 58 72 Q 67 82 76 72" stroke="#7f1d1d" strokeWidth="3.5" strokeLinecap="round" fill="none" />

        <defs>
          <linearGradient id="crabGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#fef2f2" />
            <stop offset="100%" stopColor="#ef4444" />
          </linearGradient>
        </defs>
      </svg>
    );
  }

  // 4. 🐢 바다거북
  if (id === 'turtle') {
    return (
      <svg viewBox="0 0 135 105" width="100%" height="100%" style={{ filter: 'drop-shadow(0 8px 16px rgba(0,0,0,0.35))', overflow: 'visible' }}>
        {/* 뒷지느러미 2개 & 꼬리 */}
        <ellipse cx="32" cy="74" rx="14" ry="7" fill="#10b981" stroke="#047857" strokeWidth="2.5" transform="rotate(-35 32 74)" />
        <ellipse cx="32" cy="36" rx="14" ry="7" fill="#10b981" stroke="#047857" strokeWidth="2.5" transform="rotate(35 32 36)" />
        <path d="M 22 55 L 8 55" stroke="#047857" strokeWidth="4" strokeLinecap="round" />

        {/* 앞쪽 커다란 노 젓는 지느러미 2개 */}
        <path d="M 70 38 Q 95 12 118 16 Q 100 38 76 44 Z" fill="#10b981" stroke="#047857" strokeWidth="3" />
        <path d="M 70 72 Q 95 98 118 94 Q 100 72 76 66 Z" fill="#10b981" stroke="#047857" strokeWidth="3" />

        {/* 둥근 거북이 머리 */}
        <ellipse cx="108" cy="55" rx="16" ry="13" fill="#10b981" stroke="#047857" strokeWidth="3" />
        <circle cx="114" cy="50" r="4.5" fill="#ffffff" />
        <circle cx="115" cy="50" r="2.8" fill="#0f172a" /><circle cx="116" cy="49" r="1.2" fill="#ffffff" />
        <circle cx="110" cy="58" r="3.5" fill="#f43f5e" opacity="0.65" />
        <path d="M 118 56 Q 123 58 119 61" stroke="#047857" strokeWidth="2" strokeLinecap="round" fill="none" />

        {/* 에메랄드 육각 등껍질 */}
        <ellipse cx="58" cy="55" rx="38" ry="28" fill="#059669" stroke="#047857" strokeWidth="4" />
        <ellipse cx="58" cy="52" rx="32" ry="22" fill="#10b981" />

        {/* 등껍질 육각형 패턴 디테일 */}
        <polygon points="58,40 68,46 68,58 58,64 48,58 48,46" fill="#047857" opacity="0.75" />
        <line x1="58" y1="40" x2="58" y2="28" stroke="#047857" strokeWidth="2.5" />
        <line x1="68" y1="46" x2="82" y2="38" stroke="#047857" strokeWidth="2.5" />
        <line x1="68" y1="58" x2="82" y2="68" stroke="#047857" strokeWidth="2.5" />
        <line x1="58" y1="64" x2="58" y2="78" stroke="#047857" strokeWidth="2.5" />
        <line x1="48" y1="58" x2="34" y2="68" stroke="#047857" strokeWidth="2.5" />
        <line x1="48" y1="46" x2="34" y2="38" stroke="#047857" strokeWidth="2.5" />
      </svg>
    );
  }

  // 5. 🐳 파랑고래
  if (id === 'whale') {
    return (
      <svg viewBox="0 0 150 110" width="100%" height="100%" style={{ filter: 'drop-shadow(0 8px 16px rgba(0,0,0,0.35))', overflow: 'visible' }}>
        {/* 등 위 뿜어내는 시원한 3단 물줄기 분수 */}
        <g stroke="#38bdf8" strokeWidth="4" strokeLinecap="round" fill="none">
          <path d="M 65 30 Q 60 10 45 6" />
          <path d="M 67 28 Q 67 4 67 2" />
          <path d="M 70 30 Q 75 10 90 6" />
        </g>
        <circle cx="43" cy="6" r="3.5" fill="#bae6fd" />
        <circle cx="67" cy="2" r="4" fill="#bae6fd" />
        <circle cx="92" cy="6" r="3.5" fill="#bae6fd" />

        {/* 고래 꼬리지느러미 */}
        <path d="M 28 62 L 4 42 Q 18 62 4 82 Z" fill="#0284c7" stroke="#0369a1" strokeWidth="3" />

        {/* 둥글고 푸근한 고래 몸통 */}
        <path d="M 24 62 Q 24 32 75 32 Q 128 32 135 62 Q 135 88 80 88 Q 38 88 24 62 Z" fill="#0284c7" stroke="#0369a1" strokeWidth="4" />

        {/* 고래 하얀 배 & 복부 스트라이프 */}
        <path d="M 45 74 Q 80 92 125 72 Q 120 86 80 86 Q 52 86 45 74 Z" fill="#e0f2fe" />
        <path d="M 60 76 Q 80 84 100 80" stroke="#0284c7" strokeWidth="2" strokeLinecap="round" fill="none" />
        <path d="M 68 80 Q 82 86 94 84" stroke="#0284c7" strokeWidth="2" strokeLinecap="round" fill="none" />

        {/* 가슴지느러미 */}
        <ellipse cx="78" cy="70" rx="16" ry="9" fill="#0369a1" stroke="#0284c7" strokeWidth="2" transform="rotate(20 78 70)" />

        {/* 크고 귀여운 눈 & 볼터치 */}
        <circle cx="110" cy="54" r="8" fill="#ffffff" />
        <circle cx="112" cy="54" r="5" fill="#0f172a" /><circle cx="114" cy="52" r="2" fill="#ffffff" />
        <circle cx="102" cy="64" r="6" fill="#f43f5e" opacity="0.75" />

        {/* 미소 */}
        <path d="M 118 62 Q 128 68 132 60" stroke="#082f49" strokeWidth="3" strokeLinecap="round" fill="none" />
      </svg>
    );
  }

  // 6. 🦈 아기상어
  if (id === 'shark') {
    return (
      <svg viewBox="0 0 145 100" width="100%" height="100%" style={{ filter: 'drop-shadow(0 8px 16px rgba(0,0,0,0.35))', overflow: 'visible' }}>
        {/* 상어 등지느러미 */}
        <path d="M 60 38 L 74 10 Q 78 30 92 36 Z" fill="#2563eb" stroke="#1d4ed8" strokeWidth="3" />

        {/* 상어 꼬리지느러미 */}
        <path d="M 28 52 L 4 24 Q 20 52 4 80 Z" fill="#2563eb" stroke="#1d4ed8" strokeWidth="3.5" />

        {/* 상어 몸체 (유선형 날렵함) */}
        <path d="M 24 52 Q 35 32 80 32 Q 130 32 140 52 Q 125 78 75 76 Q 38 76 24 52 Z" fill="#3b82f6" stroke="#1d4ed8" strokeWidth="3.5" />

        {/* 하얀 배 */}
        <path d="M 38 60 Q 75 80 128 60 Q 115 74 75 74 Q 48 74 38 60 Z" fill="#eff6ff" />

        {/* 가슴지느러미 */}
        <path d="M 72 58 L 60 84 Q 78 78 86 64 Z" fill="#1d4ed8" stroke="#1e40af" strokeWidth="2" />

        {/* 아가미 3줄 */}
        <g stroke="#1e40af" strokeWidth="2.5" strokeLinecap="round">
          <line x1="84" y1="46" x2="82" y2="56" />
          <line x1="89" y1="46" x2="87" y2="56" />
          <line x1="94" y1="46" x2="92" y2="56" />
        </g>

        {/* 눈망울 */}
        <circle cx="116" cy="46" r="7.5" fill="#ffffff" stroke="#1d4ed8" strokeWidth="2" />
        <circle cx="118" cy="46" r="4.5" fill="#0f172a" /><circle cx="120" cy="44" r="1.8" fill="#ffffff" />
        <circle cx="108" cy="56" r="5" fill="#f43f5e" opacity="0.75" />

        {/* 귀여운 상어 이빨 미소 */}
        <path d="M 120 56 Q 132 64 135 54" stroke="#1e3a8a" strokeWidth="2.5" fill="#ffffff" strokeLinecap="round" />
        <polygon points="124,57 127,61 130,57" fill="#ffffff" stroke="#1e3a8a" strokeWidth="1" />
      </svg>
    );
  }

  // 7. 🦑 화살오징어
  if (id === 'squid') {
    return (
      <svg viewBox="0 0 115 125" width="100%" height="100%" style={{ filter: 'drop-shadow(0 8px 16px rgba(0,0,0,0.35))', overflow: 'visible' }}>
        {/* 삼각 귀 (지느러미) */}
        <polygon points="57,6 20,42 94,42" fill="#e11d48" stroke="#be123c" strokeWidth="3" />
        <polygon points="57,12 30,40 84,40" fill="#fb7185" />

        {/* 오징어 매끄러운 외투막 몸통 */}
        <ellipse cx="57" cy="56" rx="28" ry="32" fill="#fb7185" stroke="#be123c" strokeWidth="3.5" />

        {/* 10개 촉수 다리 (가운데 긴 사냥 촉수 2개) */}
        <g stroke="#be123c" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M 38 84 Q 28 102 32 116" />
          <path d="M 46 86 Q 42 106 44 122" />
          <path d="M 54 88 Q 50 112 52 124" />
          <path d="M 60 88 Q 64 112 62 124" />
          <path d="M 68 86 Q 72 106 70 122" />
          <path d="M 76 84 Q 86 102 82 116" />
        </g>
        <g stroke="#fda4af" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M 38 84 Q 28 102 32 116" />
          <path d="M 46 86 Q 42 106 44 122" />
          <path d="M 54 88 Q 50 112 52 124" />
          <path d="M 60 88 Q 64 112 62 124" />
          <path d="M 68 86 Q 72 106 70 122" />
          <path d="M 76 84 Q 86 102 82 116" />
        </g>

        {/* 눈망울 */}
        <circle cx="44" cy="68" r="8" fill="#ffffff" />
        <circle cx="46" cy="68" r="4.8" fill="#0f172a" /><circle cx="48" cy="66" r="2" fill="#ffffff" />
        <circle cx="70" cy="68" r="8" fill="#ffffff" />
        <circle cx="68" cy="68" r="4.8" fill="#0f172a" /><circle cx="70" cy="66" r="2" fill="#ffffff" />

        {/* 볼터치 & 입 */}
        <circle cx="36" cy="74" r="5" fill="#f43f5e" opacity="0.8" />
        <circle cx="78" cy="74" r="5" fill="#f43f5e" opacity="0.8" />
        <ellipse cx="57" cy="76" rx="4" ry="3" fill="#881337" />
      </svg>
    );
  }

  // 9. 🪼 말랑 해파리
  if (id === 'jellyfish') {
    return (
      <svg viewBox="0 0 110 125" width="100%" height="100%" style={{ filter: 'drop-shadow(0 8px 16px rgba(0,0,0,0.35))', overflow: 'visible' }}>
        {/* 하늘하늘 촉수 */}
        <g stroke="#c084fc" strokeWidth="5" strokeLinecap="round" fill="none">
          <path d="M 30 62 Q 22 80 32 94 Q 40 106 30 120" />
          <path d="M 46 66 Q 40 84 48 98 Q 54 110 46 122" />
          <path d="M 64 66 Q 70 84 62 98 Q 56 110 64 122" />
          <path d="M 80 62 Q 88 80 78 94 Q 70 106 80 120" />
        </g>
        <g stroke="#f0abfc" strokeWidth="3" strokeLinecap="round" fill="none">
          <path d="M 38 64 Q 34 78 40 88" />
          <path d="M 72 64 Q 76 78 70 88" />
        </g>

        {/* 동그란 우산 몸통 */}
        <path d="M 14 62 Q 14 12 55 12 Q 96 12 96 62 Q 88 70 80 62 Q 72 70 64 64 Q 55 72 46 64 Q 38 70 30 62 Q 22 70 14 62 Z" fill="#e9d5ff" stroke="#a855f7" strokeWidth="3.5" strokeLinejoin="round" />
        <path d="M 26 40 Q 30 22 50 18" stroke="#ffffff" strokeWidth="5" strokeLinecap="round" fill="none" opacity="0.8" />
        <circle cx="74" cy="26" r="4" fill="#ffffff" opacity="0.7" />

        {/* 초롱초롱 눈 & 볼터치 & 미소 */}
        <circle cx="42" cy="42" r="5" fill="#0f172a" /><circle cx="43.5" cy="40.5" r="1.8" fill="#ffffff" />
        <circle cx="68" cy="42" r="5" fill="#0f172a" /><circle cx="69.5" cy="40.5" r="1.8" fill="#ffffff" />
        <circle cx="34" cy="51" r="4.5" fill="#f43f5e" opacity="0.6" />
        <circle cx="76" cy="51" r="4.5" fill="#f43f5e" opacity="0.6" />
        <path d="M 49 50 Q 55 56 61 50" stroke="#7e22ce" strokeWidth="2.5" strokeLinecap="round" fill="none" />
      </svg>
    );
  }

  // 10. ⭐ 반짝 불가사리
  if (id === 'starfish') {
    return (
      <svg viewBox="0 0 120 115" width="100%" height="100%" style={{ filter: 'drop-shadow(0 8px 16px rgba(0,0,0,0.35))', overflow: 'visible' }}>
        {/* 통통한 다섯 팔 별 몸통 */}
        <path d="M 60 6 Q 67 6 71 30 Q 74 40 84 41 Q 112 42 113 49 Q 114 55 92 69 Q 84 75 87 85 Q 95 108 89 112 Q 83 115 66 98 Q 60 92 54 98 Q 37 115 31 112 Q 25 108 33 85 Q 36 75 28 69 Q 6 55 7 49 Q 8 42 36 41 Q 46 40 49 30 Q 53 6 60 6 Z" fill="#fb923c" stroke="#ea580c" strokeWidth="3.5" strokeLinejoin="round" />

        {/* 오돌토돌 무늬 */}
        <g fill="#fdba74">
          <circle cx="60" cy="22" r="3" /><circle cx="60" cy="32" r="2.5" />
          <circle cx="98" cy="49" r="3" /><circle cx="88" cy="52" r="2.5" />
          <circle cx="80" cy="96" r="3" /><circle cx="76" cy="86" r="2.5" />
          <circle cx="40" cy="96" r="3" /><circle cx="44" cy="86" r="2.5" />
          <circle cx="22" cy="49" r="3" /><circle cx="32" cy="52" r="2.5" />
        </g>

        {/* 웃는 얼굴 */}
        <circle cx="51" cy="56" r="4.5" fill="#0f172a" /><circle cx="52.5" cy="54.5" r="1.6" fill="#ffffff" />
        <circle cx="69" cy="56" r="4.5" fill="#0f172a" /><circle cx="70.5" cy="54.5" r="1.6" fill="#ffffff" />
        <circle cx="45" cy="65" r="4" fill="#f43f5e" opacity="0.65" />
        <circle cx="75" cy="65" r="4" fill="#f43f5e" opacity="0.65" />
        <path d="M 54 66 Q 60 72 66 66" stroke="#9a3412" strokeWidth="2.5" strokeLinecap="round" fill="none" />
      </svg>
    );
  }

  // 11. 🐴 꼬리 말린 해마
  if (id === 'seahorse') {
    return (
      <svg viewBox="0 0 100 130" width="100%" height="100%" style={{ filter: 'drop-shadow(0 8px 16px rgba(0,0,0,0.35))', overflow: 'visible' }}>
        {/* 등지느러미 */}
        <path d="M 30 56 Q 14 62 20 76 Q 26 70 34 70 Z" fill="#fde68a" stroke="#d97706" strokeWidth="2.5" strokeLinejoin="round" />

        {/* 몸통 → 돌돌 말린 꼬리 */}
        <path d="M 52 24 Q 30 30 32 56 Q 34 74 46 88 Q 56 100 50 112 Q 44 122 34 116 Q 26 110 34 104 Q 40 102 40 108"
          stroke="#d97706" strokeWidth="21" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <path d="M 52 24 Q 30 30 32 56 Q 34 74 46 88 Q 56 100 50 112 Q 44 122 34 116 Q 26 110 34 104 Q 40 102 40 108"
          stroke="#facc15" strokeWidth="15" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        {/* 배 줄무늬 */}
        <g stroke="#d97706" strokeWidth="2" strokeLinecap="round">
          <line x1="40" y1="48" x2="47" y2="46" /><line x1="40" y1="58" x2="47" y2="57" />
          <line x1="42" y1="68" x2="49" y2="68" /><line x1="47" y1="78" x2="54" y2="77" />
        </g>

        {/* 머리 & 긴 주둥이 */}
        <ellipse cx="56" cy="24" rx="16" ry="14" fill="#facc15" stroke="#d97706" strokeWidth="3" />
        <path d="M 68 26 L 88 30 Q 92 32 88 35 L 68 34 Z" fill="#facc15" stroke="#d97706" strokeWidth="3" strokeLinejoin="round" />
        {/* 왕관 볏 */}
        <path d="M 46 12 L 50 2 L 56 10 L 62 2 L 64 12" fill="#fde68a" stroke="#d97706" strokeWidth="2.5" strokeLinejoin="round" />

        {/* 눈 & 볼터치 */}
        <circle cx="60" cy="21" r="5.5" fill="#ffffff" stroke="#d97706" strokeWidth="1.5" />
        <circle cx="61" cy="21" r="3.3" fill="#0f172a" /><circle cx="62" cy="19.8" r="1.2" fill="#ffffff" />
        <circle cx="54" cy="31" r="4" fill="#f43f5e" opacity="0.65" />
      </svg>
    );
  }

  // 12. 🦐 꼬부랑 새우
  if (id === 'shrimp') {
    return (
      <svg viewBox="0 0 130 100" width="100%" height="100%" style={{ filter: 'drop-shadow(0 8px 16px rgba(0,0,0,0.35))', overflow: 'visible' }}>
        {/* 긴 더듬이 */}
        <g stroke="#f97316" strokeWidth="2.5" strokeLinecap="round" fill="none">
          <path d="M 104 34 Q 118 12 128 8" />
          <path d="M 100 32 Q 108 8 116 2" />
        </g>

        {/* 부채 꼬리 */}
        <path d="M 22 70 L 4 60 Q 2 72 8 80 Z" fill="#fdba74" stroke="#ea580c" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M 22 72 L 8 86 Q 18 92 26 86 Z" fill="#fdba74" stroke="#ea580c" strokeWidth="2.5" strokeLinejoin="round" />

        {/* 꼬부라진 마디 몸통 */}
        <path d="M 20 72 Q 24 40 58 32 Q 92 26 108 42 Q 112 54 100 58 Q 84 48 62 54 Q 42 60 36 78 Q 28 86 20 72 Z" fill="#fb923c" stroke="#ea580c" strokeWidth="3" strokeLinejoin="round" />
        <g stroke="#ea580c" strokeWidth="2.5" strokeLinecap="round" fill="none">
          <path d="M 38 46 Q 46 54 44 64" />
          <path d="M 52 38 Q 58 46 56 56" />
          <path d="M 68 34 Q 72 42 70 52" />
          <path d="M 84 34 Q 86 42 84 50" />
        </g>
        <path d="M 40 50 Q 60 38 90 40" stroke="#ffedd5" strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.7" />

        {/* 꼬물꼬물 다리 */}
        <g stroke="#ea580c" strokeWidth="2.5" strokeLinecap="round">
          <line x1="58" y1="56" x2="56" y2="66" /><line x1="68" y1="54" x2="67" y2="64" />
          <line x1="78" y1="52" x2="78" y2="62" /><line x1="88" y1="52" x2="90" y2="61" />
        </g>

        {/* 눈 & 볼터치 */}
        <circle cx="100" cy="40" r="5.5" fill="#ffffff" stroke="#ea580c" strokeWidth="1.5" />
        <circle cx="101" cy="40" r="3.3" fill="#0f172a" /><circle cx="102" cy="38.8" r="1.2" fill="#ffffff" />
        <circle cx="94" cy="49" r="3.5" fill="#f43f5e" opacity="0.7" />
      </svg>
    );
  }

  // 13. 🐧 아기 펭귄
  if (id === 'penguin') {
    return (
      <svg viewBox="0 0 110 125" width="100%" height="100%" style={{ filter: 'drop-shadow(0 8px 16px rgba(0,0,0,0.35))', overflow: 'visible' }}>
        {/* 주황 발 */}
        <ellipse cx="42" cy="116" rx="11" ry="5" fill="#fb923c" stroke="#ea580c" strokeWidth="2" />
        <ellipse cx="68" cy="116" rx="11" ry="5" fill="#fb923c" stroke="#ea580c" strokeWidth="2" />

        {/* 파닥파닥 날개 */}
        <ellipse cx="18" cy="70" rx="9" ry="22" fill="#1e293b" stroke="#0f172a" strokeWidth="2.5" transform="rotate(25 18 70)" />
        <ellipse cx="92" cy="70" rx="9" ry="22" fill="#1e293b" stroke="#0f172a" strokeWidth="2.5" transform="rotate(-25 92 70)" />

        {/* 통통한 몸 & 하얀 배 */}
        <ellipse cx="55" cy="66" rx="38" ry="50" fill="#1e293b" stroke="#0f172a" strokeWidth="3" />
        <ellipse cx="55" cy="76" rx="27" ry="37" fill="#ffffff" />
        <path d="M 30 48 Q 42 34 55 46 Q 68 34 80 48 Q 74 30 55 30 Q 36 30 30 48 Z" fill="#ffffff" />

        {/* 눈 & 부리 & 볼터치 */}
        <circle cx="45" cy="44" r="5" fill="#0f172a" /><circle cx="46.5" cy="42.5" r="1.8" fill="#ffffff" />
        <circle cx="65" cy="44" r="5" fill="#0f172a" /><circle cx="66.5" cy="42.5" r="1.8" fill="#ffffff" />
        <path d="M 48 52 L 62 52 L 55 61 Z" fill="#fb923c" stroke="#ea580c" strokeWidth="2" strokeLinejoin="round" />
        <circle cx="38" cy="55" r="4.5" fill="#f43f5e" opacity="0.65" />
        <circle cx="72" cy="55" r="4.5" fill="#f43f5e" opacity="0.65" />
      </svg>
    );
  }

  // 8. 🦭 아기물개
  return (
    <svg viewBox="0 0 135 105" width="100%" height="100%" style={{ filter: 'drop-shadow(0 8px 16px rgba(0,0,0,0.35))', overflow: 'visible' }}>
      {/* 꼬리 지느러미 */}
      <ellipse cx="18" cy="62" rx="14" ry="7" fill="#64748b" stroke="#475569" strokeWidth="2.5" transform="rotate(-25 18 62)" />
      <ellipse cx="18" cy="74" rx="14" ry="7" fill="#64748b" stroke="#475569" strokeWidth="2.5" transform="rotate(25 18 74)" />

      {/* 통통하고 매끄러운 몸체 */}
      <path d="M 22 68 Q 30 40 70 38 Q 110 38 120 58 Q 118 84 75 84 Q 35 84 22 68 Z" fill="#94a3b8" stroke="#475569" strokeWidth="3.5" />
      <ellipse cx="80" cy="62" rx="30" ry="18" fill="#cbd5e1" opacity="0.5" />

      {/* 손뼉 치는 앞지느러미 */}
      <ellipse cx="76" cy="76" rx="14" ry="8" fill="#64748b" stroke="#475569" strokeWidth="2" transform="rotate(15 76 76)" />

      {/* 머리 & 얼굴 */}
      <circle cx="106" cy="52" r="18" fill="#94a3b8" stroke="#475569" strokeWidth="3.5" />
      <circle cx="108" cy="48" r="5" fill="#ffffff" />
      <circle cx="109" cy="48" r="3.2" fill="#0f172a" /><circle cx="110" cy="47" r="1.2" fill="#ffffff" />

      {/* 앙증맞은 주둥이와 코 */}
      <ellipse cx="116" cy="56" rx="7" ry="5" fill="#e2e8f0" stroke="#475569" strokeWidth="1.5" />
      <ellipse cx="117" cy="54" rx="3" ry="2" fill="#0f172a" />

      {/* 수염 3쌍 */}
      <g stroke="#334155" strokeWidth="1.5" strokeLinecap="round">
        <line x1="118" y1="54" x2="128" y2="50" />
        <line x1="119" y1="56" x2="129" y2="57" />
        <line x1="118" y1="58" x2="127" y2="64" />
      </g>

      {/* 핑크 볼터치 */}
      <circle cx="104" cy="58" r="4.5" fill="#f43f5e" opacity="0.75" />
    </svg>
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// 🌊 바다 친구 데이터 (13종) – 어항 상점의 바다 친구 & 탭 터치 소리
// ═════════════════════════════════════════════════════════════════════════════
const OCEAN_CREATURES = [
  {
    id: 'fish', name: '물고기', icon: '🐟', title: '니모 열대어',
    color: '#f97316', bg: '#ffedd5',
    soundText: '뻐끔뻐끔~ 주황빛 귀여운 아기 물고기!',
    size: 100
  },
  {
    id: 'octopus', name: '문어', icon: '🐙', title: '뽀글 문어',
    color: '#ec4899', bg: '#fce7f3',
    soundText: '뽀글뽀글~ 다리 여덟 개 말랑말랑 문어!',
    size: 110
  },
  {
    id: 'crab', name: '게', icon: '🦀', title: '꽃게',
    color: '#ef4444', bg: '#fee2e2',
    soundText: '찰칵찰칵~ 옆으로 걷는 집게발 꽃게!',
    size: 95
  },
  {
    id: 'turtle', name: '거북이', icon: '🐢', title: '바다거북',
    color: '#10b981', bg: '#d1fae5',
    soundText: '느릿느릿~ 푸른 바다를 둥실 헤엄치는 거북이!',
    size: 115
  },
  {
    id: 'whale', name: '고래', icon: '🐳', title: '파랑고래',
    color: '#0284c7', bg: '#e0f2fe',
    soundText: '뿌우우~~ 등에서 시원한 물을 뿜는 거대 파랑고래!',
    size: 135
  },
  {
    id: 'shark', name: '상어', icon: '🦈', title: '아기상어',
    color: '#3b82f6', bg: '#dbeafe',
    soundText: '뚜루루뚜루~ 멋진 지느러미 아기상어!',
    size: 125
  },
  {
    id: 'squid', name: '오징어', icon: '🦑', title: '화살오징어',
    color: '#f43f5e', bg: '#ffe4e6',
    soundText: '슝슝~ 바다속을 재빠르게 헤엄치는 오징어!',
    size: 95
  },
  {
    id: 'seal', name: '물개', icon: '🦭', title: '아기물개',
    color: '#64748b', bg: '#f1f5f9',
    soundText: '앙앙~! 짝짜꿍 박수 치는 귀여운 물개!',
    size: 105
  },
  {
    id: 'jellyfish', name: '해파리', icon: '🫧', title: '말랑 해파리',
    color: '#a855f7', bg: '#f3e8ff',
    soundText: '하늘하늘~ 말랑말랑 투명한 해파리!',
    size: 100
  },
  {
    id: 'starfish', name: '불가사리', icon: '⭐', title: '반짝 불가사리',
    color: '#f97316', bg: '#ffedd5',
    soundText: '반짝반짝~ 다섯 팔 별 모양 불가사리!',
    size: 95
  },
  {
    id: 'seahorse', name: '해마', icon: '✨', title: '꼬마 해마',
    color: '#eab308', bg: '#fef9c3',
    soundText: '돌돌~ 꼬리를 말고 꼿꼿이 서서 헤엄치는 해마!',
    size: 100
  },
  {
    id: 'shrimp', name: '새우', icon: '🦐', title: '꼬부랑 새우',
    color: '#f97316', bg: '#ffedd5',
    soundText: '톡톡~ 꼬리를 튕기며 헤엄치는 꼬부랑 새우!',
    size: 100
  },
  {
    id: 'penguin', name: '펭귄', icon: '🐧', title: '아기 펭귄',
    color: '#1e293b', bg: '#e2e8f0',
    soundText: '슝~ 바닷속을 날쌔게 헤엄치는 아기 펭귄!',
    size: 100
  }
];

// ═════════════════════════════════════════════════════════════════════════════
// 🧩 아기 퍼즐 데이터. cols × rows 가 조각 수 (사과 2조각 ~ 판다 12조각으로 테마마다 다르다)
// ═════════════════════════════════════════════════════════════════════════════
const BABY_PUZZLES = [
  // 조각이 적은 것부터. cut: stagger(줄마다 조각 수가 다른 돌기 퍼즐)·jigsaw(돌기 격자)·curvy(S자 격자)·waves(물결 띠)·pie(부채꼴)·bricks(엇갈린 줄)·rings(가운데 동그라미 + 둘레)
  { id: 'chick', cut: { type: 'stagger', rows: [1, 2] }, name: '병아리', icon: '🐥', label: '🐥 병아리', color: '#eab308', bg: '#fefce8', desc: '울타리 앞 아기 병아리' },
  { id: 'dog', cut: { type: 'jigsaw', cols: 2, rows: 2 }, name: '강아지', icon: '🐶', label: '🐶 강아지 얼굴', color: '#f97316', bg: '#fff7ed', desc: '들판에서 공놀이하는 강아지' },
  { id: 'cat', cut: { type: 'stagger', rows: [2, 3] }, name: '고양이', icon: '🐱', label: '🐱 고양이 얼굴', color: '#ec4899', bg: '#fdf2f8', desc: '꽃밭 울타리에 앉은 고양이' },
  { id: 'penguin', cut: { type: 'jigsaw', cols: 2, rows: 3 }, name: '펭귄', icon: '🐧', label: '🐧 펭귄', color: '#0284c7', bg: '#f0f9ff', desc: '얼음 나라의 펭귄' },
  { id: 'pig', cut: { type: 'curvy', cols: 3, rows: 2 }, name: '돼지', icon: '🐷', label: '🐷 돼지 얼굴', color: '#f43f5e', bg: '#ffe4e6', desc: '진흙탕에서 노는 돼지' },
  { id: 'lion', cut: { type: 'bricks', rows: [2, 3, 2] }, name: '사자', icon: '🦁', label: '🦁 사자 얼굴', color: '#d97706', bg: '#fefce8', desc: '노을 진 초원의 사자' },
  { id: 'monkey', cut: { type: 'stagger', rows: [3, 2, 3] }, name: '원숭이', icon: '🐵', label: '🐵 원숭이', color: '#92400e', bg: '#fef3c7', desc: '정글에서 바나나 먹는 원숭이' },
  { id: 'elephant', cut: { type: 'jigsaw', cols: 3, rows: 3 }, name: '코끼리', icon: '🐘', label: '🐘 코끼리', color: '#64748b', bg: '#f1f5f9', desc: '연못에서 물놀이하는 코끼리' },
  { id: 'bear', cut: { type: 'bricks', rows: [3, 4, 3] }, name: '곰돌이', icon: '🐻', label: '🐻 곰돌이 얼굴', color: '#b45309', bg: '#fef3c7', desc: '숲속에서 꿀단지를 찾은 곰돌이' },
  { id: 'panda', cut: { type: 'jigsaw', cols: 4, rows: 4 }, name: '판다', icon: '🐼', label: '🐼 판다 얼굴', color: '#0f172a', bg: '#f8fafc', desc: '대나무 숲의 판다' }
];

// 🧩 퍼즐 300x300 고화질 벡터 아트워크 그룹 (단일 루트 SVG에서 1/4 조각으로 완벽 분할)
function PuzzleArtworkG({ id }) {
  if (id === 'dog') {
    return (
      <g>
        <circle cx="150" cy="150" r="130" fill="#fed7aa" stroke="#ea580c" strokeWidth="6" />
        <ellipse cx="60" cy="110" rx="35" ry="70" fill="#c2410c" transform="rotate(-15 60 110)" />
        <ellipse cx="240" cy="110" rx="35" ry="70" fill="#c2410c" transform="rotate(15 240 110)" />
        <ellipse cx="110" cy="130" rx="28" ry="32" fill="#ea580c" opacity="0.35" />
        <circle cx="110" cy="130" r="14" fill="#1e293b" /><circle cx="114" cy="126" r="5" fill="#ffffff" />
        <circle cx="190" cy="130" r="14" fill="#1e293b" /><circle cx="194" cy="126" r="5" fill="#ffffff" />
        <ellipse cx="150" cy="175" rx="42" ry="32" fill="#ffedd5" />
        <ellipse cx="150" cy="165" rx="16" ry="12" fill="#0f172a" />
        <circle cx="146" cy="163" r="3.5" fill="#ffffff" />
        <path d="M 132 182 Q 150 196 168 182" stroke="#0f172a" strokeWidth="4.5" strokeLinecap="round" fill="none" />
        <path d="M 142 188 Q 150 216 158 188 Z" fill="#f43f5e" />
        <circle cx="95" cy="170" r="16" fill="#fca5a5" opacity="0.7" />
        <circle cx="205" cy="170" r="16" fill="#fca5a5" opacity="0.7" />
        <path d="M 90 260 Q 150 280 210 260" stroke="#ef4444" strokeWidth="16" strokeLinecap="round" fill="none" />
        <circle cx="150" cy="275" r="14" fill="#fbbf24" stroke="#d97706" strokeWidth="3" />
      </g>
    );
  }
  if (id === 'cat') {
    return (
      <g>
        <polygon points="50,110 80,20 130,80" fill="#f472b6" stroke="#db2777" strokeWidth="6" strokeLinejoin="round" />
        <polygon points="65,95 85,38 120,78" fill="#fbcfe8" />
        <polygon points="250,110 220,20 170,80" fill="#f472b6" stroke="#db2777" strokeWidth="6" strokeLinejoin="round" />
        <polygon points="235,95 215,38 180,78" fill="#fbcfe8" />
        <circle cx="150" cy="160" r="120" fill="#fdf2f8" stroke="#db2777" strokeWidth="6" />
        <ellipse cx="105" cy="145" rx="18" ry="24" fill="#10b981" /><ellipse cx="105" cy="145" rx="6" ry="20" fill="#064e3b" /><circle cx="110" cy="138" r="4.5" fill="#ffffff" />
        <ellipse cx="195" cy="145" rx="18" ry="24" fill="#10b981" /><ellipse cx="195" cy="145" rx="6" ry="20" fill="#064e3b" /><circle cx="200" cy="138" r="4.5" fill="#ffffff" />
        <polygon points="150,185 140,172 160,172" fill="#f43f5e" />
        <line x1="40" y1="170" x2="95" y2="175" stroke="#db2777" strokeWidth="3.5" strokeLinecap="round" />
        <line x1="35" y1="190" x2="95" y2="185" stroke="#db2777" strokeWidth="3.5" strokeLinecap="round" />
        <line x1="260" y1="170" x2="205" y2="175" stroke="#db2777" strokeWidth="3.5" strokeLinecap="round" />
        <line x1="265" y1="190" x2="205" y2="185" stroke="#db2777" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M 134 195 Q 142 208 150 196 Q 158 208 166 195" stroke="#831843" strokeWidth="4" strokeLinecap="round" fill="none" />
        <circle cx="85" cy="180" r="15" fill="#fbcfe8" />
        <circle cx="215" cy="180" r="15" fill="#fbcfe8" />
      </g>
    );
  }
  if (id === 'lion') {
    return (
      <g>
        <circle cx="150" cy="150" r="135" fill="#d97706" stroke="#b45309" strokeWidth="6" />
        {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map(deg => (
          <path key={deg} d="M 150 15 L 165 40 L 135 40 Z" fill="#b45309" transform={`rotate(${deg} 150 150)`} />
        ))}
        <circle cx="150" cy="150" r="95" fill="#fef08a" stroke="#b45309" strokeWidth="5" />
        <circle cx="85" cy="80" r="24" fill="#b45309" /><circle cx="85" cy="80" r="12" fill="#fed7aa" />
        <circle cx="215" cy="80" r="24" fill="#b45309" /><circle cx="215" cy="80" r="12" fill="#fed7aa" />
        <circle cx="115" cy="135" r="13" fill="#451a03" /><circle cx="118" cy="131" r="4.5" fill="#ffffff" />
        <circle cx="185" cy="135" r="13" fill="#451a03" /><circle cx="188" cy="131" r="4.5" fill="#ffffff" />
        <ellipse cx="150" cy="180" rx="38" ry="26" fill="#ffffff" opacity="0.95" />
        <polygon points="150,175 136,158 164,158" fill="#78350f" />
        <path d="M 134 185 Q 150 200 166 185" stroke="#78350f" strokeWidth="4" strokeLinecap="round" fill="none" />
      </g>
    );
  }
  if (id === 'bear') {
    return (
      <g>
        <circle cx="75" cy="75" r="36" fill="#854d0e" stroke="#713f12" strokeWidth="5" />
        <circle cx="75" cy="75" r="18" fill="#fed7aa" />
        <circle cx="225" cy="75" r="36" fill="#854d0e" stroke="#713f12" strokeWidth="5" />
        <circle cx="225" cy="75" r="18" fill="#fed7aa" />
        <circle cx="150" cy="165" r="115" fill="#ca8a04" stroke="#713f12" strokeWidth="5" />
        <circle cx="112" cy="145" r="13" fill="#3e2723" /><circle cx="115" cy="141" r="4.5" fill="#ffffff" />
        <circle cx="188" cy="145" r="13" fill="#3e2723" /><circle cx="191" cy="141" r="4.5" fill="#ffffff" />
        <ellipse cx="150" cy="190" rx="46" ry="34" fill="#fef08a" />
        <ellipse cx="150" cy="178" rx="16" ry="12" fill="#3e2723" />
        <path d="M 132 198 Q 150 214 168 198" stroke="#3e2723" strokeWidth="4.5" strokeLinecap="round" fill="none" />
        <circle cx="85" cy="180" r="16" fill="#fca5a5" opacity="0.6" />
        <circle cx="215" cy="180" r="16" fill="#fca5a5" opacity="0.6" />
      </g>
    );
  }
  if (id === 'panda') {
    return (
      <g>
        <circle cx="70" cy="70" r="38" fill="#0f172a" />
        <circle cx="230" cy="70" r="38" fill="#0f172a" />
        <circle cx="150" cy="165" r="115" fill="#ffffff" stroke="#0f172a" strokeWidth="6" />
        <ellipse cx="105" cy="145" rx="28" ry="22" fill="#0f172a" transform="rotate(-20 105 145)" />
        <ellipse cx="195" cy="145" rx="28" ry="22" fill="#0f172a" transform="rotate(20 195 145)" />
        <circle cx="108" cy="145" r="10" fill="#ffffff" /><circle cx="109" cy="144" r="5" fill="#0f172a" /><circle cx="111" cy="142" r="2.5" fill="#ffffff" />
        <circle cx="192" cy="145" r="10" fill="#ffffff" /><circle cx="191" cy="144" r="5" fill="#0f172a" /><circle cx="189" cy="142" r="2.5" fill="#ffffff" />
        <ellipse cx="150" cy="180" rx="14" ry="10" fill="#0f172a" />
        <path d="M 136 195 Q 150 210 164 195" stroke="#0f172a" strokeWidth="4" strokeLinecap="round" fill="none" />
        <circle cx="85" cy="185" r="16" fill="#fbcfe8" />
        <circle cx="215" cy="185" r="16" fill="#fbcfe8" />
      </g>
    );
  }
  if (id === 'pig') {
    return (
      <g>
        {/* 양쪽 쫑긋 접힌 분홍 돼지 귀 */}
        <polygon points="55,100 40,30 110,65" fill="#fda4af" stroke="#e11d48" strokeWidth="5" strokeLinejoin="round" />
        <polygon points="60,90 52,45 100,70" fill="#f43f5e" />
        <polygon points="245,100 260,30 190,65" fill="#fda4af" stroke="#e11d48" strokeWidth="5" strokeLinejoin="round" />
        <polygon points="240,90 248,45 200,70" fill="#f43f5e" />

        {/* 복스럽고 포동포동한 분홍 얼굴 */}
        <circle cx="150" cy="165" r="120" fill="#ffe4e6" stroke="#e11d48" strokeWidth="6" />

        {/* 반짝이는 초롱초롱 눈망울 */}
        <circle cx="105" cy="135" r="12" fill="#881337" /><circle cx="108" cy="132" r="4.5" fill="#ffffff" />
        <circle cx="195" cy="135" r="12" fill="#881337" /><circle cx="198" cy="132" r="4.5" fill="#ffffff" />

        {/* 볼터치 */}
        <circle cx="75" cy="175" r="16" fill="#f43f5e" opacity="0.6" />
        <circle cx="225" cy="175" r="16" fill="#f43f5e" opacity="0.6" />

        {/* 🌟 얼굴 중심의 큼직하고 귀여운 타원형 돼지코 & 콧구멍 2개 */}
        <ellipse cx="150" cy="180" rx="44" ry="30" fill="#fda4af" stroke="#e11d48" strokeWidth="4.5" />
        <ellipse cx="134" cy="180" rx="9" ry="12" fill="#881337" />
        <ellipse cx="166" cy="180" rx="9" ry="12" fill="#881337" />

        {/* 방긋 웃는 귀여운 입 */}
        <path d="M 132 222 Q 150 236 168 222" stroke="#881337" strokeWidth="4.5" strokeLinecap="round" fill="none" />
      </g>
    );
  }
  if (id === 'chick') {
    return (
      <g>
        <path d="M 138 46 Q 130 18 146 12 Q 150 30 156 20 Q 168 8 172 28 Q 166 36 162 48 Z" fill="#facc15" stroke="#ca8a04" strokeWidth="4" strokeLinejoin="round" />
        <circle cx="150" cy="160" r="118" fill="#fde047" stroke="#ca8a04" strokeWidth="6" />
        <circle cx="108" cy="140" r="14" fill="#1e293b" /><circle cx="112" cy="135" r="5" fill="#ffffff" />
        <circle cx="192" cy="140" r="14" fill="#1e293b" /><circle cx="196" cy="135" r="5" fill="#ffffff" />
        <path d="M 124 170 Q 150 160 176 170 L 150 204 Z" fill="#fb923c" stroke="#ea580c" strokeWidth="4" strokeLinejoin="round" />
        <circle cx="80" cy="185" r="18" fill="#fb923c" opacity="0.4" />
        <circle cx="220" cy="185" r="18" fill="#fb923c" opacity="0.4" />
      </g>
    );
  }
  if (id === 'penguin') {
    return (
      <g>
        <circle cx="150" cy="160" r="122" fill="#1e293b" stroke="#0f172a" strokeWidth="6" />
        <path d="M150 100 C 122 62, 52 92, 62 160 C 70 228, 120 262, 150 262 C 180 262, 230 228, 238 160 C 248 92, 178 62, 150 100 Z" fill="#ffffff" />
        <circle cx="112" cy="150" r="13" fill="#0f172a" /><circle cx="116" cy="145" r="4.5" fill="#ffffff" />
        <circle cx="188" cy="150" r="13" fill="#0f172a" /><circle cx="192" cy="145" r="4.5" fill="#ffffff" />
        <path d="M 128 180 Q 150 170 172 180 Q 150 206 128 180 Z" fill="#fb923c" stroke="#ea580c" strokeWidth="3" strokeLinejoin="round" />
        <circle cx="86" cy="196" r="16" fill="#fda4af" opacity="0.8" />
        <circle cx="214" cy="196" r="16" fill="#fda4af" opacity="0.8" />
      </g>
    );
  }
  if (id === 'monkey') {
    return (
      <g>
        <circle cx="45" cy="150" r="38" fill="#92400e" stroke="#78350f" strokeWidth="5" /><circle cx="45" cy="150" r="20" fill="#fecaca" />
        <circle cx="255" cy="150" r="38" fill="#92400e" stroke="#78350f" strokeWidth="5" /><circle cx="255" cy="150" r="20" fill="#fecaca" />
        <circle cx="150" cy="155" r="115" fill="#92400e" stroke="#78350f" strokeWidth="6" />
        <path d="M140 46 Q150 22 160 46" stroke="#78350f" strokeWidth="6" fill="none" strokeLinecap="round" />
        <path d="M150 122 C 128 84, 66 92, 72 140 C 58 178, 82 250, 150 250 C 218 250, 242 178, 228 140 C 234 92, 172 84, 150 122 Z" fill="#fde2c4" />
        <circle cx="116" cy="145" r="12" fill="#3b1d06" /><circle cx="119" cy="141" r="4.5" fill="#ffffff" />
        <circle cx="184" cy="145" r="12" fill="#3b1d06" /><circle cx="187" cy="141" r="4.5" fill="#ffffff" />
        <ellipse cx="142" cy="186" rx="4" ry="5" fill="#78350f" /><ellipse cx="158" cy="186" rx="4" ry="5" fill="#78350f" />
        <path d="M 118 206 Q 150 232 182 206" stroke="#78350f" strokeWidth="5" strokeLinecap="round" fill="none" />
        <circle cx="94" cy="192" r="14" fill="#fca5a5" opacity="0.7" />
        <circle cx="206" cy="192" r="14" fill="#fca5a5" opacity="0.7" />
      </g>
    );
  }
  // 코끼리 (그 밖의 id 도 코끼리로)
  return (
    <g>
      <ellipse cx="60" cy="145" rx="52" ry="76" fill="#94a3b8" stroke="#475569" strokeWidth="5" /><ellipse cx="66" cy="150" rx="31" ry="52" fill="#fbcfe8" />
      <ellipse cx="240" cy="145" rx="52" ry="76" fill="#94a3b8" stroke="#475569" strokeWidth="5" /><ellipse cx="234" cy="150" rx="31" ry="52" fill="#fbcfe8" />
      <circle cx="150" cy="140" r="96" fill="#cbd5e1" stroke="#475569" strokeWidth="6" />
      <path d="M118 196 Q108 220 128 224" fill="#fffbeb" stroke="#a8a29e" strokeWidth="3" strokeLinejoin="round" />
      <path d="M182 196 Q192 220 172 224" fill="#fffbeb" stroke="#a8a29e" strokeWidth="3" strokeLinejoin="round" />
      <path d="M130 172 Q126 246 140 274 Q150 292 168 282 Q180 274 170 264 Q160 270 158 256 Q156 226 170 172 Z" fill="#cbd5e1" stroke="#475569" strokeWidth="5" strokeLinejoin="round" />
      {[214, 232, 250].map(y => <path key={y} d={`M${137 + (y - 214) * 0.05} ${y} q12 4 22 0`} stroke="#94a3b8" strokeWidth="3" fill="none" strokeLinecap="round" />)}
      <circle cx="116" cy="132" r="12" fill="#1e293b" /><circle cx="119" cy="128" r="4.5" fill="#ffffff" />
      <circle cx="184" cy="132" r="12" fill="#1e293b" /><circle cx="187" cy="128" r="4.5" fill="#ffffff" />
      <circle cx="96" cy="176" r="15" fill="#fda4af" opacity="0.7" />
      <circle cx="204" cy="176" r="15" fill="#fda4af" opacity="0.7" />
    </g>
  );
}

// 🧩 퍼즐 장면 (300×300): 주인공 동물이 자연 속에서 노는 모습. 머리는 PuzzleArtworkG 얼굴 그림을 줄여 쓴다.
// (x, y) = 머리 가운데, s = 크기 배율 (얼굴 그림은 가운데가 약 (150, 160))
function PzHead({ id, x, y, s, cy = 160 }) {
  return <g transform={`translate(${x - 150 * s} ${y - cy * s}) scale(${s})`}><PuzzleArtworkG id={id} /></g>;
}
const PzCloud = ({ x, y, s = 1 }) => (
  <g fill="#ffffff" opacity="0.95">
    <ellipse cx={x} cy={y} rx={26 * s} ry={14 * s} /><ellipse cx={x - 20 * s} cy={y + 5 * s} rx={16 * s} ry={10 * s} /><ellipse cx={x + 22 * s} cy={y + 4 * s} rx={18 * s} ry={11 * s} />
  </g>
);
const PzFlower = ({ x, y, c, r = 5 }) => (
  <g>
    <line x1={x} y1={y + r} x2={x} y2={y + r * 3.4} stroke="#16a34a" strokeWidth={r * 0.45} strokeLinecap="round" />
    {[0, 72, 144, 216, 288].map(a => <circle key={a} cx={x + Math.cos(a * Math.PI / 180) * r} cy={y + Math.sin(a * Math.PI / 180) * r} r={r * 0.75} fill={c} />)}
    <circle cx={x} cy={y} r={r * 0.6} fill="#fde047" />
  </g>
);
const PzTuft = ({ x, y, c = '#15803d', s = 1 }) => (
  <path d={`M${x - 6 * s} ${y} L${x - 3 * s} ${y - 9 * s} L${x} ${y} L${x + 3 * s} ${y - 11 * s} L${x + 6 * s} ${y}`} fill="none" stroke={c} strokeWidth={2 * s} strokeLinejoin="round" strokeLinecap="round" />
);
const PzLegs = ({ xs, y, h, w = 15, c, stroke }) => xs.map((x, i) => <rect key={i} x={x - w / 2} y={y} width={w} height={h} rx={w / 2} fill={c} stroke={stroke} strokeWidth="3" />);

function PuzzleSceneG({ id }) {
  if (id === 'dog') {
    return (
      <g>
        <rect width="300" height="300" fill="#bae6fd" />
        <circle cx="258" cy="44" r="24" fill="#fde047" /><circle cx="258" cy="44" r="32" fill="#fde047" opacity="0.3" />
        <PzCloud x={70} y={48} /><PzCloud x={170} y={30} s={0.8} />
        <path d="M0 165 Q75 120 150 160 T300 150 L300 300 L0 300 Z" fill="#86efac" />
        <path d="M0 200 Q90 175 170 198 T300 192 L300 300 L0 300 Z" fill="#4ade80" />
        {[[30, 230, '#f472b6'], [60, 268, '#facc15'], [250, 215, '#ffffff'], [275, 270, '#f472b6'], [215, 285, '#fb923c']].map(([x, y, c], i) => <PzFlower key={i} x={x} y={y} c={c} />)}
        {[[110, 290], [20, 290], [190, 215], [285, 235]].map(([x, y], i) => <PzTuft key={i} x={x} y={y} />)}
        <circle cx="248" cy="250" r="17" fill="#ef4444" stroke="#991b1b" strokeWidth="3" /><path d="M233 245 Q248 256 263 245" stroke="#ffffff" strokeWidth="4" fill="none" />
        <path d="M86 222 Q62 200 70 176" stroke="#c2410c" strokeWidth="11" strokeLinecap="round" fill="none" />
        <PzLegs xs={[100, 124, 156, 178]} y={232} h={40} c="#fb923c" stroke="#ea580c" />
        <ellipse cx="138" cy="232" rx="56" ry="30" fill="#fdba74" stroke="#ea580c" strokeWidth="4" />
        <ellipse cx="128" cy="244" rx="30" ry="14" fill="#ffedd5" />
        <PzHead id="dog" x={188} y={182} s={0.42} />
      </g>
    );
  }
  if (id === 'cat') {
    return (
      <g>
        <rect width="300" height="300" fill="#e0f2fe" />
        <PzCloud x={60} y={40} s={0.9} /><PzCloud x={235} y={55} s={0.7} />
        <rect y="185" width="300" height="115" fill="#bbf7d0" />
        {[0, 1, 2, 3, 4, 5, 6, 7].map(i => <path key={i} d={`M${8 + i * 40} 200 L${8 + i * 40} 130 L${20 + i * 40} 118 L${32 + i * 40} 130 L${32 + i * 40} 200 Z`} fill="#fef3c7" stroke="#d97706" strokeWidth="2.5" />)}
        <rect y="142" width="300" height="10" fill="#fde68a" stroke="#d97706" strokeWidth="2" />
        <rect y="172" width="300" height="10" fill="#fde68a" stroke="#d97706" strokeWidth="2" />
        {[[22, 222, '#f43f5e'], [50, 250, '#a855f7'], [80, 228, '#facc15'], [222, 228, '#fb7185'], [250, 252, '#60a5fa'], [278, 226, '#f97316'], [35, 282, '#facc15'], [265, 285, '#f43f5e']].map(([x, y, c], i) => <PzFlower key={i} x={x} y={y} c={c} r={6} />)}
        <g transform="translate(62 82)"><ellipse cx="-7" cy="0" rx="9" ry="12" fill="#f9a8d4" transform="rotate(-25)" /><ellipse cx="7" cy="0" rx="9" ry="12" fill="#c4b5fd" transform="rotate(25)" /><rect x="-1.5" y="-8" width="3" height="16" rx="1.5" fill="#334155" /></g>
        <path d="M196 268 Q246 262 236 214 Q232 200 244 196" stroke="#f472b6" strokeWidth="13" strokeLinecap="round" fill="none" />
        <ellipse cx="150" cy="248" rx="50" ry="44" fill="#fdf2f8" stroke="#db2777" strokeWidth="4" />
        <ellipse cx="128" cy="288" rx="15" ry="9" fill="#ffffff" stroke="#db2777" strokeWidth="3" />
        <ellipse cx="172" cy="288" rx="15" ry="9" fill="#ffffff" stroke="#db2777" strokeWidth="3" />
        <PzHead id="cat" x={150} y={176} s={0.46} />
      </g>
    );
  }
  if (id === 'lion') {
    return (
      <g>
        <rect width="300" height="300" fill="#fed7aa" />
        <rect y="120" width="300" height="70" fill="#fdba74" />
        <circle cx="232" cy="118" r="42" fill="#fb923c" opacity="0.85" />
        <rect y="172" width="300" height="128" fill="#fcd34d" />
        <path d="M0 172 Q150 160 300 174 L300 190 L0 190 Z" fill="#fbbf24" />
        {Array.from({ length: 14 }, (_, i) => <PzTuft key={i} x={12 + i * 21} y={205 + (i % 3) * 32} c="#d97706" s={1.2} />)}
        <path d="M52 205 L58 120" stroke="#78350f" strokeWidth="9" strokeLinecap="round" />
        <path d="M57 140 L35 118 M58 130 L82 112" stroke="#78350f" strokeWidth="5" strokeLinecap="round" />
        <ellipse cx="58" cy="108" rx="54" ry="15" fill="#65a30d" /><ellipse cx="48" cy="100" rx="30" ry="9" fill="#84cc16" />
        <path d="M232 238 Q268 230 268 196" stroke="#f59e0b" strokeWidth="9" strokeLinecap="round" fill="none" /><circle cx="268" cy="192" r="10" fill="#b45309" />
        <PzLegs xs={[140, 162, 200, 222]} y={242} h={38} c="#f59e0b" stroke="#b45309" />
        <ellipse cx="182" cy="240" rx="58" ry="30" fill="#fbbf24" stroke="#b45309" strokeWidth="4" />
        <PzHead id="lion" x={122} y={200} s={0.4} cy={150} />
      </g>
    );
  }
  if (id === 'pig') {
    return (
      <g>
        <rect width="300" height="300" fill="#e0f2fe" />
        <PzCloud x={160} y={38} />
        <rect x="18" y="92" width="88" height="86" fill="#dc2626" stroke="#7f1d1d" strokeWidth="3" />
        <path d="M10 96 L62 52 L114 96 Z" fill="#7f1d1d" />
        <rect x="46" y="128" width="32" height="50" fill="#991b1b" stroke="#ffffff" strokeWidth="2.5" />
        <path d="M46 128 L78 178 M78 128 L46 178" stroke="#ffffff" strokeWidth="2.5" />
        <rect x="54" y="98" width="16" height="16" fill="#fef3c7" stroke="#ffffff" strokeWidth="2" />
        <rect y="172" width="300" height="128" fill="#86efac" />
        {[0, 1, 2, 3].map(i => <rect key={i} x={150 + i * 40} y="148" width="9" height="40" fill="#fde68a" stroke="#d97706" strokeWidth="2" />)}
        <rect x="140" y="156" width="160" height="8" fill="#fde68a" stroke="#d97706" strokeWidth="2" />
        <ellipse cx="158" cy="258" rx="128" ry="36" fill="#92400e" />
        <ellipse cx="120" cy="252" rx="60" ry="14" fill="#a16207" opacity="0.6" />
        {[[50, 238], [262, 248], [210, 280]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={6} fill="#78350f" />)}
        <path d="M220 236 q14 -4 10 -14 q-4 -8 -12 -2" stroke="#e11d48" strokeWidth="4" fill="none" strokeLinecap="round" />
        <PzLegs xs={[128, 150, 190, 212]} y={242} h={22} c="#fda4af" stroke="#e11d48" />
        <ellipse cx="170" cy="238" rx="56" ry="32" fill="#ffe4e6" stroke="#e11d48" strokeWidth="4" />
        {[[150, 262], [196, 266]].map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx={14} ry={6} fill="#78350f" opacity="0.8" />)}
        <PzHead id="pig" x={118} y={200} s={0.4} cy={165} />
      </g>
    );
  }
  if (id === 'bear') {
    return (
      <g>
        <rect width="300" height="300" fill="#dcfce7" />
        {[[30, 40, 150], [95, 55, 170], [210, 50, 160], [270, 35, 150]].map(([x, w, h], i) => (
          <g key={i}>
            <rect x={x - 6} y={h - 10} width="12" height="70" fill="#78350f" />
            <path d={`M${x} ${h - 120} L${x + w / 2 + 14} ${h} L${x - w / 2 - 14} ${h} Z`} fill={i % 2 ? '#15803d' : '#166534'} />
            <path d={`M${x} ${h - 145} L${x + w / 2} ${h - 50} L${x - w / 2} ${h - 50} Z`} fill={i % 2 ? '#16a34a' : '#15803d'} />
          </g>
        ))}
        <rect y="205" width="300" height="95" fill="#65a30d" />
        <path d="M0 210 Q150 196 300 212 L300 222 L0 222 Z" fill="#4d7c0f" />
        <ellipse cx="258" cy="140" rx="17" ry="22" fill="#facc15" stroke="#a16207" strokeWidth="3" />
        {[-8, 0, 8].map(dy => <line key={dy} x1="243" y1={140 + dy} x2="273" y2={140 + dy} stroke="#a16207" strokeWidth="2.5" />)}
        <circle cx="258" cy="148" r="4" fill="#422006" />
        {[[232, 118], [282, 112], [240, 172]].map(([x, y], i) => <g key={i}><ellipse cx={x} cy={y} rx="5" ry="4" fill="#facc15" stroke="#111827" strokeWidth="1.5" /><ellipse cx={x - 2} cy={y - 4} rx="3" ry="2" fill="#ffffff" opacity="0.8" /></g>)}
        <path d="M60 236 Q60 212 88 212 Q116 212 116 236 L112 278 Q88 288 64 278 Z" fill="#f59e0b" stroke="#b45309" strokeWidth="3" />
        <ellipse cx="88" cy="214" rx="28" ry="7" fill="#b45309" />
        <path d="M70 216 Q72 232 76 226 Q80 238 84 224" fill="#fbbf24" />
        <ellipse cx="160" cy="252" rx="54" ry="44" fill="#ca8a04" stroke="#713f12" strokeWidth="4" />
        <ellipse cx="160" cy="258" rx="32" ry="28" fill="#fef08a" />
        <ellipse cx="118" cy="240" rx="16" ry="22" fill="#a16207" stroke="#713f12" strokeWidth="3" transform="rotate(30 118 240)" />
        <ellipse cx="136" cy="290" rx="18" ry="10" fill="#a16207" stroke="#713f12" strokeWidth="3" />
        <ellipse cx="186" cy="290" rx="18" ry="10" fill="#a16207" stroke="#713f12" strokeWidth="3" />
        <PzHead id="bear" x={162} y={176} s={0.42} cy={150} />
      </g>
    );
  }
  if (id === 'panda') {
    return (
      <g>
        <rect width="300" height="300" fill="#ecfccb" />
        {[18, 52, 236, 274].map((x, i) => (
          <g key={i}>
            <rect x={x - 7} y="0" width="14" height="300" fill={i % 2 ? '#65a30d' : '#4d7c0f'} />
            {[40, 100, 160, 220].map(y => <rect key={y} x={x - 8} y={y + i * 9} width="16" height="4" fill="#365314" />)}
            {[60, 130, 190].map((y, j) => <ellipse key={j} cx={x + (j % 2 ? 18 : -18)} cy={y + i * 7} rx="16" ry="5" fill="#84cc16" transform={`rotate(${j % 2 ? -25 : 25} ${x + (j % 2 ? 18 : -18)} ${y + i * 7})`} />)}
          </g>
        ))}
        <rect y="222" width="300" height="78" fill="#a3e635" />
        {[[100, 236], [205, 240], [140, 292]].map(([x, y], i) => <PzTuft key={i} x={x} y={y} c="#4d7c0f" />)}
        <ellipse cx="150" cy="250" rx="52" ry="44" fill="#ffffff" stroke="#0f172a" strokeWidth="4" />
        <ellipse cx="126" cy="290" rx="20" ry="11" fill="#0f172a" />
        <ellipse cx="174" cy="290" rx="20" ry="11" fill="#0f172a" />
        <path d="M188 280 L222 200" stroke="#65a30d" strokeWidth="8" strokeLinecap="round" />
        <ellipse cx="226" cy="198" rx="14" ry="5" fill="#84cc16" transform="rotate(-50 226 198)" />
        <ellipse cx="110" cy="244" rx="15" ry="24" fill="#0f172a" transform="rotate(25 110 244)" />
        <ellipse cx="192" cy="248" rx="15" ry="22" fill="#0f172a" transform="rotate(-35 192 248)" />
        <PzHead id="panda" x={150} y={176} s={0.42} cy={150} />
      </g>
    );
  }
  if (id === 'chick') {
    // 울타리 앞 풀밭, 깨진 달걀 껍데기 옆의 아기 병아리
    return (
      <g>
        <rect width="300" height="300" fill="#e0f2fe" />
        <circle cx="252" cy="46" r="22" fill="#fde047" /><circle cx="252" cy="46" r="30" fill="#fde047" opacity="0.3" />
        <PzCloud x={78} y={44} /><PzCloud x={178} y={70} s={0.7} />
        {[0, 1, 2, 3, 4, 5, 6, 7].map(i => <path key={i} d={`M${10 + i * 40} 196 L${10 + i * 40} 136 L${20 + i * 40} 126 L${30 + i * 40} 136 L${30 + i * 40} 196 Z`} fill="#ffffff" stroke="#a16207" strokeWidth="2.5" />)}
        <rect y="146" width="300" height="9" fill="#fef3c7" stroke="#a16207" strokeWidth="2" />
        <rect y="170" width="300" height="9" fill="#fef3c7" stroke="#a16207" strokeWidth="2" />
        <rect y="188" width="300" height="112" fill="#a3e635" />
        <path d="M0 190 Q150 178 300 192 L300 200 L0 200 Z" fill="#84cc16" />
        {[[30, 228, '#f472b6'], [268, 222, '#ffffff'], [282, 272, '#f97316'], [232, 288, '#a855f7']].map(([x, y, c], i) => <PzFlower key={i} x={x} y={y} c={c} />)}
        {[[110, 292], [20, 290], [215, 236], [250, 252]].map(([x, y], i) => <PzTuft key={i} x={x} y={y} c="#4d7c0f" />)}
        <path d="M38 256 L46 244 L54 256 L62 242 L70 256 L78 242 L86 256 L94 244 L102 256 Q102 290 70 290 Q38 290 38 256 Z" fill="#fffbeb" stroke="#d6d3d1" strokeWidth="3" strokeLinejoin="round" />
        <path d="M110 288 l8 -8 l8 8 M118 280 v10" stroke="#f97316" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <path d="M168 288 l8 -8 l8 8 M176 280 v10" stroke="#f97316" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <ellipse cx="150" cy="248" rx="52" ry="38" fill="#fde047" stroke="#ca8a04" strokeWidth="4" />
        <path d="M188 236 Q218 230 210 258 Q196 260 188 248 Z" fill="#facc15" stroke="#ca8a04" strokeWidth="3" strokeLinejoin="round" />
        <PzHead id="chick" x={146} y={188} s={0.42} />
      </g>
    );
  }
  if (id === 'penguin') {
    // 얼음 나라: 빙산·이글루·눈송이
    return (
      <g>
        <rect width="300" height="300" fill="#bfdbfe" />
        {[[30, 30], [90, 60], [150, 22], [200, 70], [270, 30], [120, 110], [40, 120], [280, 120]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 2 ? 3 : 4.5} fill="#ffffff" opacity="0.9" />)}
        <path d="M-10 196 L52 96 L84 136 L112 104 L150 196 Z" fill="#f0f9ff" stroke="#93c5fd" strokeWidth="3" strokeLinejoin="round" />
        <path d="M52 96 L62 140 L84 136" fill="#dbeafe" />
        <rect y="190" width="300" height="110" fill="#f1f5f9" />
        <path d="M0 192 Q150 182 300 194" stroke="#93c5fd" strokeWidth="3" fill="none" />
        <path d="M196 200 A48 48 0 0 1 292 200 Z" fill="#ffffff" stroke="#93c5fd" strokeWidth="3" />
        <path d="M206 182 L282 182 M200 194 L288 194 M228 160 L228 182 M262 162 L262 182 M244 152 L244 166" stroke="#bfdbfe" strokeWidth="2.5" />
        <path d="M230 200 A14 14 0 0 1 258 200 Z" fill="#334155" />
        <rect y="268" width="300" height="32" fill="#7dd3fc" />
        <path d="M0 268 Q40 262 80 268 T160 268 T240 268 T320 268" stroke="#e0f2fe" strokeWidth="3" fill="none" />
        <g transform="translate(236 284)"><ellipse rx="14" ry="7" fill="#f97316" /><path d="M12 0 L22 -7 L22 7 Z" fill="#f97316" /><circle cx="-7" cy="-2" r="2" fill="#0f172a" /></g>
        <ellipse cx="102" cy="246" rx="11" ry="26" fill="#1e293b" transform="rotate(25 102 246)" />
        <ellipse cx="198" cy="246" rx="11" ry="26" fill="#1e293b" transform="rotate(-25 198 246)" />
        <ellipse cx="128" cy="290" rx="17" ry="7" fill="#fb923c" />
        <ellipse cx="172" cy="290" rx="17" ry="7" fill="#fb923c" />
        <ellipse cx="150" cy="246" rx="48" ry="44" fill="#1e293b" stroke="#0f172a" strokeWidth="4" />
        <ellipse cx="150" cy="254" rx="32" ry="34" fill="#ffffff" />
        <PzHead id="penguin" x={150} y={176} s={0.42} />
      </g>
    );
  }
  if (id === 'monkey') {
    // 정글: 덩굴·야자수·바나나
    return (
      <g>
        <rect width="300" height="300" fill="#dcfce7" />
        <ellipse cx="20" cy="10" rx="70" ry="40" fill="#4ade80" /><ellipse cx="280" cy="0" rx="80" ry="44" fill="#22c55e" />
        {[60, 118, 205].map((x, i) => (
          <g key={i}>
            <path d={`M${x} 0 Q${x + 14} 60 ${x - 4} ${110 + i * 12}`} stroke="#15803d" strokeWidth="4" fill="none" />
            {[30, 62, 94].map(y => <ellipse key={y} cx={x + 8} cy={y + i * 6} rx="9" ry="5" fill="#22c55e" transform={`rotate(${y % 2 ? 30 : -30} ${x + 8} ${y + i * 6})`} />)}
          </g>
        ))}
        <path d="M262 214 Q252 150 266 90" stroke="#92400e" strokeWidth="14" fill="none" strokeLinecap="round" />
        {[-60, -20, 20, 60].map(a => <ellipse key={a} cx="266" cy="90" rx="44" ry="11" fill="#16a34a" transform={`rotate(${a + 180} 266 90) translate(-36 0)`} />)}
        <g transform="translate(250 112)">{[-10, 0, 10].map(dx => <path key={dx} d={`M${dx} 0 q-6 18 6 26`} stroke="#facc15" strokeWidth="7" fill="none" strokeLinecap="round" />)}</g>
        <path d="M0 214 Q150 198 300 218 L300 300 L0 300 Z" fill="#65a30d" />
        {[[30, 250], [96, 292], [220, 288], [282, 246]].map(([x, y], i) => <PzTuft key={i} x={x} y={y} c="#365314" />)}
        <path d="M192 270 Q242 272 236 230 Q232 204 212 214" stroke="#92400e" strokeWidth="10" fill="none" strokeLinecap="round" />
        <ellipse cx="128" cy="290" rx="18" ry="9" fill="#fde2c4" stroke="#78350f" strokeWidth="3" />
        <ellipse cx="172" cy="290" rx="18" ry="9" fill="#fde2c4" stroke="#78350f" strokeWidth="3" />
        <ellipse cx="150" cy="250" rx="46" ry="40" fill="#92400e" stroke="#78350f" strokeWidth="4" />
        <ellipse cx="150" cy="258" rx="28" ry="26" fill="#fde2c4" />
        <path d="M80 236 Q92 206 122 210 Q100 220 92 242 Z" fill="#facc15" stroke="#ca8a04" strokeWidth="2.5" strokeLinejoin="round" />
        <ellipse cx="108" cy="244" rx="12" ry="24" fill="#92400e" stroke="#78350f" strokeWidth="3" transform="rotate(40 108 244)" />
        <PzHead id="monkey" x={150} y={180} s={0.42} cy={155} />
      </g>
    );
  }
  // 코끼리: 연못에서 코로 물 뿜기
  return (
    <g>
      <rect width="300" height="300" fill="#bae6fd" />
      <circle cx="252" cy="44" r="22" fill="#fde047" /><circle cx="252" cy="44" r="30" fill="#fde047" opacity="0.3" />
      <PzCloud x={150} y={40} s={0.9} />
      <path d="M0 176 Q150 160 300 180 L300 300 L0 300 Z" fill="#bef264" />
      <path d="M272 210 Q266 150 278 104" stroke="#92400e" strokeWidth="12" fill="none" strokeLinecap="round" />
      {[-50, -10, 30, 70].map(a => <ellipse key={a} cx="278" cy="104" rx="38" ry="10" fill="#16a34a" transform={`rotate(${a + 180} 278 104) translate(-30 0)`} />)}
      <ellipse cx="66" cy="276" rx="72" ry="22" fill="#38bdf8" stroke="#0ea5e9" strokeWidth="3" />
      <ellipse cx="60" cy="274" rx="40" ry="9" fill="none" stroke="#e0f2fe" strokeWidth="2.5" />
      {[[52, 142, 7], [36, 164, 6], [70, 124, 6], [24, 188, 5], [88, 112, 5], [16, 212, 4]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill="#38bdf8" stroke="#ffffff" strokeWidth="2" />)}
      {[[150, 290], [230, 250], [268, 280]].map(([x, y], i) => <PzTuft key={i} x={x} y={y} c="#4d7c0f" />)}
      <PzLegs xs={[136, 158, 200, 222]} y={240} h={42} w={20} c="#94a3b8" stroke="#475569" />
      <path d="M236 232 Q252 240 248 256" stroke="#475569" strokeWidth="4" fill="none" strokeLinecap="round" />
      <ellipse cx="180" cy="234" rx="62" ry="38" fill="#cbd5e1" stroke="#475569" strokeWidth="4" />
      <PzHead id="elephant" x={122} y={186} s={0.42} cy={150} />
    </g>
  );
}

// ── 🧩 퍼즐 조각 모양 ──
// 그림(300×300)을 테마의 cut 방식으로 나눈다: jigsaw(비튼 격자 + 돌기) · curvy(돌기 없는 S자 격자) ·
// waves(구불구불한 띠) · pie(가운데에서 부채꼴) · bricks(줄마다 조각 수가 다른 엇갈림).
// 모양은 테마 id 로 정해지는 고정 난수라 같은 퍼즐은 늘 같은 모양이다. 이웃 조각은 같은 경계 점 목록을 거꾸로 쓴다.
const PUZZLE_BOARD_PX = 340;
const puzzleGeoCache = new Map();
function puzzleGeo(theme) {
  if (puzzleGeoCache.has(theme.id)) return puzzleGeoCache.get(theme.id);
  const cut = theme.cut || { type: 'jigsaw', cols: 2, rows: 2 };
  let seed = 7;
  for (const ch of theme.id) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const jit = (amt) => (rnd() * 2 - 1) * amt;
  const f = (v) => Math.round(v * 10) / 10;
  const rev = (pts) => pts.slice().reverse();

  // 곧은 선 위에 둥근 돌기 하나 (dir +1/-1 = 진행 방향의 왼쪽/오른쪽으로 볼록). 점 목록으로 돌려준다
  const knobEdge = (p0, p1, dir, tc = 0.5, ks = 1, size = 60) => {
    const [x0, y0] = p0, [x1, y1] = p1;
    const len = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / len, uy = (y1 - y0) / len, nx = uy, ny = -ux, s = size * ks;
    const cx = x0 + ux * len * tc, cy = y0 + uy * len * tc;
    const Q = (t, n) => [cx + ux * (t - 0.5) * s + nx * n * s * dir, cy + uy * (t - 0.5) * s + ny * n * s * dir];
    const bez = (a, b, c, d) => { const out = []; for (let i = 1; i <= 8; i++) { const t = i / 8, m = 1 - t; out.push([m * m * m * a[0] + 3 * m * m * t * b[0] + 3 * m * t * t * c[0] + t * t * t * d[0], m * m * m * a[1] + 3 * m * m * t * b[1] + 3 * m * t * t * c[1] + t * t * t * d[1]]); } return out; };
    const a0 = Q(0.36, 0);
    return [p0, a0, ...bez(a0, Q(0.42, 0), Q(0.4, 0.1), Q(0.38, 0.14)), ...bez(Q(0.38, 0.14), Q(0.3, 0.3), Q(0.7, 0.3), Q(0.62, 0.14)), ...bez(Q(0.62, 0.14), Q(0.6, 0.1), Q(0.58, 0), Q(0.64, 0)), p1];
  };
  // 돌기 없이 S자로 구불구불한 선
  const curvyEdge = (p0, p1, amp) => {
    const [x0, y0] = p0, [x1, y1] = p1, len = Math.hypot(x1 - x0, y1 - y0), nx = (y1 - y0) / len, ny = -(x1 - x0) / len, out = [];
    for (let i = 0; i <= 16; i++) { const t = i / 16, o = Math.sin(t * Math.PI * 2) * amp * len; out.push([x0 + (x1 - x0) * t + nx * o, y0 + (y1 - y0) * t + ny * o]); }
    return out;
  };
  // 여러 변의 점 목록을 이어 한 조각으로 (이어지는 점이 겹치면 하나만)
  const makePiece = (edges, extra = {}) => {
    const pts = [];
    edges.forEach(e => e.forEach(p => { const q = pts[pts.length - 1]; if (!q || Math.abs(q[0] - p[0]) > 0.01 || Math.abs(q[1] - p[1]) > 0.01) pts.push(p); }));
    let A = 0, cx = 0, cy = 0;
    for (let i = 0; i < pts.length; i++) { const [xa, ya] = pts[i], [xb, yb] = pts[(i + 1) % pts.length], k = xa * yb - xb * ya; A += k; cx += (xa + xb) * k; cy += (ya + yb) * k; }
    A /= 2;
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), m = 4;
    const x0 = Math.min(...xs) - m, y0 = Math.min(...ys) - m;
    return {
      d: 'M' + pts.map(p => `${f(p[0])} ${f(p[1])}`).join('L') + 'Z',
      cx: Math.abs(A) > 1 ? cx / (6 * A) : xs.reduce((a, b) => a + b) / xs.length,
      cy: Math.abs(A) > 1 ? cy / (6 * A) : ys.reduce((a, b) => a + b) / ys.length,
      vb: [x0, y0, Math.max(...xs) + m - x0, Math.max(...ys) + m - y0], ...extra
    };
  };
  const pieces = [];

  if (cut.type === 'jigsaw' || cut.type === 'curvy') {
    // 비튼 격자. jigsaw = 돌기, curvy = 돌기 없이 S자 곡선
    const { cols, rows } = cut, w = 300 / cols, h = 300 / rows, base = Math.min(w, h);
    const P = Array.from({ length: rows + 1 }, (_, r) => Array.from({ length: cols + 1 }, (_, c) => [
      c * w + (c > 0 && c < cols ? jit(w * 0.2) : 0), r * h + (r > 0 && r < rows ? jit(h * 0.2) : 0)
    ]));
    const inner = (p0, p1) => (cut.type === 'jigsaw' ? knobEdge(p0, p1, rnd() < 0.5 ? 1 : -1, 0.4 + rnd() * 0.2, 0.8 + rnd() * 0.35, base) : curvyEdge(p0, p1, (rnd() < 0.5 ? 1 : -1) * (0.08 + rnd() * 0.06)));
    const H = Array.from({ length: rows + 1 }, (_, r) => Array.from({ length: cols }, (_, c) => (r > 0 && r < rows ? inner(P[r][c], P[r][c + 1]) : [P[r][c], P[r][c + 1]])));
    const V = Array.from({ length: rows }, (_, r) => Array.from({ length: cols + 1 }, (_, c) => (c > 0 && c < cols ? inner(P[r][c], P[r + 1][c]) : [P[r][c], P[r + 1][c]])));
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) pieces.push(makePiece([H[r][c], V[r][c + 1], rev(H[r + 1][c]), rev(V[r][c])]));
  } else if (cut.type === 'waves') {
    // 구불구불한 띠: 경계선을 sin 곡선으로. dir 'v' 면 세로 띠
    const n = cut.n, curves = [];
    for (let k = 1; k < n; k++) {
      const a1 = 8 + rnd() * 10, a2 = 3 + rnd() * 6, f1 = 0.018 + rnd() * 0.014, f2 = 0.05 + rnd() * 0.03, ph = rnd() * 6;
      curves.push((t) => (300 * k) / n + Math.sin(t * f1 + ph) * a1 + Math.sin(t * f2 + ph * 2) * a2);
    }
    const line = (fn) => Array.from({ length: 41 }, (_, i) => { const t = i * 7.5; return [t, fn ? fn(t) : 0]; });
    const flip = (pts) => (cut.dir === 'v' ? pts.map(([a, b]) => [b, a]) : pts);
    for (let i = 0; i < n; i++) {
      const top = i === 0 ? [[0, 0], [300, 0]] : line(curves[i - 1]);
      const bot = i === n - 1 ? [[0, 300], [300, 300]] : line(curves[i]);
      // 한쪽 경계를 따라가고 다른 쪽 경계로 되돌아오면 한 조각 (세로 띠는 x·y 를 바꾼다)
      pieces.push(makePiece([flip(top), rev(flip(bot))]));
    }
  } else if (cut.type === 'pie') {
    // 피자처럼 가운데에서 부채꼴로. 자르는 선마다 둥근 돌기 하나
    const n = cut.n, C = [150 + jit(18), 150 + jit(18)], a0 = rnd() * Math.PI * 2;
    const per = (s) => { s = ((s % 1200) + 1200) % 1200; return s < 300 ? [s, 0] : s < 600 ? [300, s - 300] : s < 900 ? [900 - s, 300] : [0, 1200 - s]; };
    const sOf = ([x, y]) => (y <= 0.001 ? x : x >= 299.999 ? 300 + y : y >= 299.999 ? 900 - x : 1200 - y);
    const rays = [];
    for (let i = 0; i < n; i++) {
      const a = a0 + (i / n) * Math.PI * 2 + jit(0.18), dx = Math.cos(a), dy = Math.sin(a);
      const tt = Math.min(...[dx > 0 ? (300 - C[0]) / dx : Infinity, dx < 0 ? -C[0] / dx : Infinity, dy > 0 ? (300 - C[1]) / dy : Infinity, dy < 0 ? -C[1] / dy : Infinity]);
      const B = [C[0] + dx * tt, C[1] + dy * tt];
      rays.push({ B, s: sOf(B), pts: knobEdge(C, B, rnd() < 0.5 ? 1 : -1, 0.5 + jit(0.08), 0.85 + rnd() * 0.3, Math.min(70, tt * 0.55)) });
    }
    rays.sort((p, q) => p.s - q.s);
    for (let i = 0; i < n; i++) {
      const r0 = rays[i], r1 = rays[(i + 1) % n];
      let s1 = r1.s; if (s1 <= r0.s) s1 += 1200;
      const rim = [r0.B];
      [0, 300, 600, 900, 1200, 1500, 1800].forEach(cs => { if (cs > r0.s && cs < s1) rim.push(per(cs)); });
      rim.push(r1.B);
      pieces.push(makePiece([r0.pts, rim, rev(r1.pts)]));
    }
  } else if (cut.type === 'rings') {
    // 가운데 물결 동그라미 한 조각 + 둘레를 n 조각으로 (자르는 선마다 돌기)
    const n = cut.n, C = [150 + jit(10), 150 + jit(10)], rr = 66 + jit(6), amp = 5 + rnd() * 4, ph = rnd() * 6, a0 = rnd() * Math.PI * 2, TAU = Math.PI * 2;
    const ringPt = (a) => { const r = rr + Math.sin(a * 5 + ph) * amp; return [C[0] + Math.cos(a) * r, C[1] + Math.sin(a) * r]; };
    const STEP = TAU / 96;
    const arc = (from, to) => { const out = [ringPt(from)], dir = to > from ? 1 : -1; for (let k = Math.ceil(from / STEP) * dir; dir > 0 ? k * STEP < to : -k * STEP > to; k++) { const a = dir > 0 ? k * STEP : -k * STEP; if (Math.abs(a - from) > 0.001) out.push(ringPt(a)); } out.push(ringPt(to)); return out; };
    const per = (q) => { q = ((q % 1200) + 1200) % 1200; return q < 300 ? [q, 0] : q < 600 ? [300, q - 300] : q < 900 ? [900 - q, 300] : [0, 1200 - q]; };
    const sOf = ([x, y]) => (y <= 0.001 ? x : x >= 299.999 ? 300 + y : y >= 299.999 ? 900 - x : 1200 - y);
    const rays = [];
    for (let i = 0; i < n; i++) {
      const a = a0 + (i / n) * TAU + jit(0.15), dx = Math.cos(a), dy = Math.sin(a);
      const tt = Math.min(...[dx > 0 ? (300 - C[0]) / dx : Infinity, dx < 0 ? -C[0] / dx : Infinity, dy > 0 ? (300 - C[1]) / dy : Infinity, dy < 0 ? -C[1] / dy : Infinity]);
      const A = ringPt(a), B = [C[0] + dx * tt, C[1] + dy * tt];
      rays.push({ a, B, s: sOf(B), pts: knobEdge(A, B, rnd() < 0.5 ? 1 : -1, 0.5 + jit(0.06), 0.8 + rnd() * 0.25, Math.min(48, (tt - rr) * 0.6)) });
    }
    rays.sort((p, q) => p.s - q.s);
    pieces.push(makePiece([arc(0, TAU)]));
    for (let i = 0; i < n; i++) {
      const r0 = rays[i], r1 = rays[(i + 1) % n];
      let s1 = r1.s; if (s1 <= r0.s) s1 += 1200;
      let a1 = r1.a; while (a1 <= r0.a) a1 += TAU;
      const rim = [r0.B];
      [0, 300, 600, 900, 1200, 1500, 1800].forEach(cs => { if (cs > r0.s && cs < s1) rim.push(per(cs)); });
      rim.push(r1.B);
      pieces.push(makePiece([r0.pts, rim, rev(r1.pts), arc(a1, r0.a)]));
    }
  } else if (cut.type === 'stagger') {
    // 진짜 직소처럼 모든 경계에 돌기. 줄마다 조각 수가 달라(rows: [1, 2] 등) 3·5·8조각도 자연스럽게 나눈다
    const rows = cut.rows, nR = rows.length, h = 300 / nR;
    const XT = [], XB = [];   // 줄마다 세로 자르는 선의 위·아래 x (조금씩 기울어짐)
    rows.forEach((k) => {
      const t = [0], b = [0];
      for (let i = 1; i < k; i++) { const x = (300 * i) / k + jit((300 / k) * 0.12); t.push(x + jit(9)); b.push(x + jit(9)); }
      t.push(300); b.push(300); XT.push(t); XB.push(b);
    });
    // 줄 경계 r: 위 줄 아래끝·아래 줄 위끝 x 를 꺾는 점으로, 높이를 조금씩 흔든다
    const bounds = Array.from({ length: nR + 1 }, (_, r) => {
      if (r === 0 || r === nR) return null;
      const xs = [...XB[r - 1], ...XT[r]].sort((a, b) => a - b).filter((x, i, a) => i === 0 || x - a[i - 1] > 0.5);
      const yBase = r * h + jit(h * 0.08);
      const pts = xs.map((x) => [x, yBase + (x > 0 && x < 300 ? jit(h * 0.1) : jit(h * 0.04))]);
      const segs = [];
      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[i], p1 = pts[i + 1], len = p1[0] - p0[0];
        segs.push({ x0: p0[0], x1: p1[0], pts: len > 46 ? knobEdge(p0, p1, rnd() < 0.5 ? 1 : -1, 0.4 + rnd() * 0.2, 0.8 + rnd() * 0.3, Math.min(len * 0.9, h)) : [p0, p1] });
      }
      return { pts, segs };
    });
    const yAt = (r, x) => { if (r === 0) return 0; if (r === nR) return 300; const p = bounds[r].pts.find((q) => Math.abs(q[0] - x) < 0.6); return p[1]; };
    const along = (r, xa, xb) => (r === 0 ? [[xa, 0], [xb, 0]] : r === nR ? [[xa, 300], [xb, 300]]
      : bounds[r].segs.filter((s) => s.x0 >= xa - 0.6 && s.x1 <= xb + 0.6).flatMap((s) => s.pts));
    rows.forEach((k, r) => {
      const cuts = XT[r].map((xt, i) => {
        const xb = XB[r][i], A = [xt, yAt(r, xt)], B = [xb, yAt(r + 1, xb)];
        return i === 0 || i === k ? [A, B] : knobEdge(A, B, rnd() < 0.5 ? 1 : -1, 0.4 + rnd() * 0.2, 0.8 + rnd() * 0.3, Math.min(300 / k, h) * 0.95);
      });
      for (let i = 0; i < k; i++) pieces.push(makePiece([along(r, XT[r][i], XT[r][i + 1]), cuts[i + 1], rev(along(r + 1, XB[r][i], XB[r][i + 1])), rev(cuts[i])]));
    });
  } else if (cut.type === 'bricks') {
    // 벽돌: 줄마다 조각 수가 다르고(엇갈림), 줄 경계는 물결, 줄 안의 세로 선에는 돌기
    const rows = cut.rows, nR = rows.length, curves = [];
    for (let k = 1; k < nR; k++) {
      const a1 = 6 + rnd() * 8, f1 = 0.02 + rnd() * 0.015, ph = rnd() * 6;
      curves.push((t) => (300 * k) / nR + Math.sin(t * f1 + ph) * a1);
    }
    const yAt = (r, x) => (r === 0 ? 0 : r === nR ? 300 : curves[r - 1](x));
    const run = (r, xa, xb) => { const out = [[xa, yAt(r, xa)]]; for (let x = Math.ceil(xa / 6) * 6; x < xb; x += 6) if (x > xa) out.push([x, yAt(r, x)]); out.push([xb, yAt(r, xb)]); return out; };
    rows.forEach((k, r) => {
      const xs = [0];
      for (let i = 1; i < k; i++) xs.push((300 * i) / k + jit(300 / k * 0.18));
      xs.push(300);
      const cuts = xs.map((x, i) => (i === 0 || i === k ? [[x, yAt(r, x)], [x, yAt(r + 1, x)]]
        : knobEdge([x, yAt(r, x)], [x, yAt(r + 1, x)], rnd() < 0.5 ? 1 : -1, 0.42 + rnd() * 0.16, 0.85 + rnd() * 0.3, Math.min(300 / k, 300 / nR) * 0.95)));
      for (let i = 0; i < k; i++) pieces.push(makePiece([run(r, xs[i], xs[i + 1]), cuts[i + 1], rev(run(r + 1, xs[i], xs[i + 1])), rev(cuts[i])]));
    });
  }
  const geo = { pieces, w: 300 / Math.sqrt(pieces.length), h: 300 / Math.sqrt(pieces.length) };
  puzzleGeoCache.set(theme.id, geo);
  return geo;
}

// 조각 하나: 조각 모양으로 그림을 오려 내고, 종이 질감·도톰한 테두리(왼쪽 위 밝게, 오른쪽 아래 어둡게)를 입힌다.
// uid 는 한 화면에 같은 조각이 여러 번 그려질 때 clipPath id 가 겹치지 않게 하는 접두사
function PuzzlePiece({ theme, idx, uid, style, className }) {
  const piece = puzzleGeo(theme).pieces[idx];
  const cid = `pzc-${uid}-${theme.id}-${idx}`;
  return (
    <svg viewBox={piece.vb.join(' ')} className={className} style={{ display: 'block', overflow: 'visible', ...style }}>
      <defs><clipPath id={cid}><path d={piece.d} /></clipPath></defs>
      <g clipPath={`url(#${cid})`}>
        <PuzzleSceneG id={theme.id} />
        <rect width="300" height="300" filter="url(#pz-paper)" />
        <path d={piece.d} fill="none" stroke="rgba(0,0,0,0.3)" strokeWidth="5" transform="translate(-1.6 -1.6)" />
        <path d={piece.d} fill="none" stroke="rgba(255,255,255,0.8)" strokeWidth="5" transform="translate(1.6 1.6)" />
      </g>
      <path d={piece.d} fill="none" stroke="rgba(70,45,20,0.6)" strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  );
}

// 📸 생생 카드 탭 안에서 고르는 세 가지 종류 (activeTab 값은 예전 탭 id 그대로)
const CARD_CATEGORIES = [
  // hue: 블록 색(theme.css), shape: 그림 자리 모양, 그림은 public/icons/<id>.png
  { id: 'animal', icon: '🦁', label: '동물', sub: '진짜 울음소리가 들려요', hue: 'var(--tomato)', shape: 'circle' },
  { id: 'fruit', icon: '🍎', label: '과일·채소', sub: '싱싱한 사진과 먹이기 놀이', hue: 'var(--leaf)', shape: 'arch' },
  { id: 'vehicle', icon: '🚗', label: '탈것', sub: '부릉부릉 소리가 들려요', hue: 'var(--sky)', shape: 'square' }
];

// 📚 배움터 (헤더 오른쪽 버튼으로 놀이터 ↔ 배움터). 생생 카드는 배움터로 옮겼다
const LEARN_NAV = [
  { id: 'cards', icon: '📸', label: '생생 카드', sub: '동물·과일·탈것', hue: 'var(--tomato)', shape: 'square' },
  { id: 'find', icon: '🔎', label: '어디 있지?', sub: '이름 듣고 찾아요', hue: 'var(--sky)', shape: 'circle' },
  { id: 'count', icon: '🔢', label: '하나 둘 셋', sub: '콕콕 세어 봐요', hue: 'var(--marigold)', on: 'var(--ink)', shape: 'quarter' },
  { id: 'compare', icon: '⚖️', label: '크다 작다', sub: '많다 적다 비교해요', hue: 'var(--leaf)', shape: 'arch' },
  { id: 'memory', icon: '🧠', label: '짝 맞추기', sub: '같은 그림 찾기', hue: 'var(--rose)', shape: 'leaf' },
  { id: 'shadow', icon: '🌓', label: '그림자', sub: '누구일까요?', hue: 'var(--plum)', shape: 'circle' },
  { id: 'color', icon: '🎈', label: '무슨 색?', sub: '색깔 풍선 찾기', hue: 'var(--lagoon)', shape: 'drop' },
  { id: 'hangul', icon: '가', label: '가나다', sub: '글자와 그림', hue: 'var(--cobalt)', shape: 'square' },
  { id: 'abc', icon: '🔤', label: 'ABC', sub: '노래 · 색 · 숫자', hue: 'var(--marigold)', on: 'var(--ink)', shape: 'leaf' }
];
const LEARN_TAB_IDS = ['cards', 'animal', 'fruit', 'vehicle', 'find', 'count', 'compare', 'memory', 'shadow', 'color', 'hangul', 'abc'];
const PLAY_FIRST_TAB = 'kitchen';

export default function App() {
  // 'cards' = 생생 카드 고르기 화면 (그 안에서 animal·fruit·vehicle 로 들어간다)
  const [pageMode, setPageMode] = useState(() => { try { return localStorage.getItem('bps_page') === 'play' ? 'play' : 'learn'; } catch { return 'learn'; } });   // 'play' 놀이터 · 'learn' 배움터
  const [activeTab, setActiveTab] = useState(() => backTab(pageMode) || (pageMode === 'learn' ? 'cards' : PLAY_FIRST_TAB));
  const hereRef = useRef(null); hereRef.current = [pageMode, activeTab];
  // 놀이터 ↔ 배움터를 오가면 각 페이지에서 마지막으로 보던 탭으로 돌아간다 (동요 · 그림책은 두 페이지가 같이 씀)
  const lastTabRef = useRef({ learn: 'cards', play: PLAY_FIRST_TAB });
  useEffect(() => { const settle = () => { settleBranches(); settleRent(); }; settle(); const id = setInterval(settle, 5000); return () => clearInterval(id); }, []);   // 전국 유나마트 지점이 버는 돈 + 세준 집의 월세
  const [martLv, setMartLv] = useState(() => loadShop().lv); useEffect(() => { const on = () => setMartLv(loadShop().lv); window.addEventListener('bps-shop', on); return () => window.removeEventListener('bps-shop', on); }, []);   // 본점을 넓히면 메뉴 이름과 마크도 바뀐다
  const shopOpened = useRef(false); if (activeTab === 'shop') shopOpened.current = true;   // 유나마트는 한 번 열면 계속 켜 둔다
  useEffect(() => { if (activeTab === 'song' || activeTab === 'story' || activeTab === 'dance') return; lastTabRef.current[LEARN_TAB_IDS.includes(activeTab) ? 'learn' : 'play'] = activeTab; }, [activeTab]);
  const switchPage = () => {
    const to = pageMode === 'learn' ? 'play' : 'learn';
    audioEngine.interruptVoice(); setPageMode(to); setActiveTab(lastTabRef.current[to]); audioEngine.playFreq(to === 'learn' ? 660 : 520, 'sine', 0.15);
    try { localStorage.setItem('bps_page', to); } catch { /* 저장 못 해도 괜찮음 */ }
  };
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isIpadFrame, setIsIpadFrame] = useState(true);

  // 탭 전환 시마다 동물 및 과일/채소, 탈것 카드 무작위 셔플
  const [animalItems, setAnimalItems] = useState(() => shuffleArray(REAL_ANIMALS));
  const [fruitItems, setFruitItems] = useState(() => shuffleArray(REAL_FRUITS));
  const [vehicleItems, setVehicleItems] = useState(() => shuffleArray(REAL_VEHICLES));

  useEffect(() => {
    if (activeTab === 'animal') {
      setAnimalItems(shuffleArray(REAL_ANIMALS));
    } else if (activeTab === 'fruit') {
      setFruitItems(shuffleArray(REAL_FRUITS));
    } else if (activeTab === 'vehicle') {
      setVehicleItems(shuffleArray(REAL_VEHICLES));
    }
  }, [activeTab]);

  const [selectedRealItem, setSelectedRealItem] = useState(null);

  const [isQuizModalOpen, setIsQuizModalOpen] = useState(false);
  const [quizQuestion, setQuizQuestion] = useState(null);
  const [quizFeedback, setQuizFeedback] = useState(null);

  // 🦁 3마리 동물 과일 먹이기 상태
  const [feedRound, setFeedRound] = useState(() => pickFeedRound());
  const [animalMoods, setAnimalMoods] = useState({}); // { [animalId]: 'hungry' | 'eating' | 'happy' | 'reject' }
  const [feedScore, setFeedScore] = useState(0);
  const [isFeedModalOpen, setIsFeedModalOpen] = useState(false);
  const [hoverAnimalId, setHoverAnimalId] = useState(null);
  const [rejectedAnimalId, setRejectedAnimalId] = useState(null);
  const [rejectedFood, setRejectedFood] = useState(null);

  const animalBoxRefs = useRef({});
  const isFeedBusyRef = useRef(false);
  const draggingFoodRef = useRef(null);
  const [draggingFood, setDraggingFood] = useState(null);
  const [dragPos, setDragPos] = useState({ x: 0, y: 0 });

  const handleStartDragFood = (e, food) => {
    // 먹는 중이거나 피드백 중일 때 드래그 차단 (PROTECT)
    if (isFeedBusyRef.current) return;
    audioEngine.init();
    e.preventDefault();
    draggingFoodRef.current = food;
    setDraggingFood(food);
    const clientX = e.clientX || (e.touches && e.touches[0]?.clientX) || 0;
    const clientY = e.clientY || (e.touches && e.touches[0]?.clientY) || 0;
    setDragPos({ x: clientX, y: clientY });
  };

  useEffect(() => {
    if (!isFeedModalOpen) return;

    const handleWindowPointerMove = (e) => {
      if (!draggingFoodRef.current) return;
      const x = e.clientX;
      const y = e.clientY;
      setDragPos({ x, y });

      let currentOverId = null;
      Object.entries(animalBoxRefs.current).forEach(([id, el]) => {
        if (el) {
          const rect = el.getBoundingClientRect();
          if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) {
            currentOverId = id;
          }
        }
      });
      setHoverAnimalId(currentOverId);
    };

    const handleWindowPointerUp = (e) => {
      if (!draggingFoodRef.current) return;
      const food = draggingFoodRef.current;
      const x = e.clientX;
      const y = e.clientY;

      let currentOverId = null;
      Object.entries(animalBoxRefs.current).forEach(([id, el]) => {
        if (el) {
          const rect = el.getBoundingClientRect();
          if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) {
            currentOverId = id;
          }
        }
      });

      if (currentOverId && !isFeedBusyRef.current) {
        handleFeedAnimal(currentOverId, food);
      }

      draggingFoodRef.current = null;
      setDraggingFood(null);
      setHoverAnimalId(null);
    };

    window.addEventListener('pointermove', handleWindowPointerMove);
    window.addEventListener('pointerup', handleWindowPointerUp);
    window.addEventListener('pointercancel', handleWindowPointerUp);

    return () => {
      window.removeEventListener('pointermove', handleWindowPointerMove);
      window.removeEventListener('pointerup', handleWindowPointerUp);
      window.removeEventListener('pointercancel', handleWindowPointerUp);
    };
  }, [isFeedModalOpen, feedRound]);

  // 🎨 물감 & 스탬프 & 따라쓰기 모드
  const [paintMode, setPaintMode] = useState('brush'); // 'brush' | 'stamp' | 'tracing'
  const [selectedStamp, setSelectedStamp] = useState(STAMP_ITEMS[0]);
  const [stamps, setStamps] = useState([]);
  const [strokes, setStrokes] = useState([]);
  const [brushSize, setBrushSize] = useState('medium');
  const [tracingMode, setTracingMode] = useState(null); // null = 자유그리기, template object = 따라쓰기
  const [paintFx, setPaintFx] = useState(null);        // ✨ 움직이기 효과 (PaintMotion.jsx): null | 'wiggle' | 'bounce' | 'rainbow' | 'replay'
  useEffect(() => { setPaintFx(null); }, [activeTab, paintMode]);
  const PAINT_FX = [
    { id: 'wiggle', icon: '🌊', label: '살랑살랑', color: '#0ea5e9', voice: () => VOICE.paintFxWiggle() },
    { id: 'bounce', icon: '🏀', label: '통통', color: '#f97316', voice: () => VOICE.paintFxBounce() },
    { id: 'rainbow', icon: '🌈', label: '무지개 반짝', color: '#a855f7', voice: () => VOICE.paintFxRainbow() },
    { id: 'replay', icon: '🎬', label: '다시 그리기', color: '#10b981', voice: () => VOICE.paintFxReplay() }
  ];
  const togglePaintFx = (fx) => {
    audioEngine.interruptVoice();
    if (paintFx === fx.id) { setPaintFx(null); audioEngine.playFreq(330, 'sine', 0.12); return; }
    if (!strokes.length && !stamps.length) { speakNaturalKorean(VOICE.paintFxEmpty()); return; }
    isDrawingRef.current = false; currentStrokeRef.current = null;
    setPaintFx(fx.id);
    speakNaturalKorean(fx.voice());
  };

  const isDrawingRef = useRef(false);
  const currentStrokeRef = useRef(null);
  const lastSoundTimeRef = useRef(0);

  // 동요 MP3 재생 관련 상태 및 Audio Ref
  const [currentSongIdx, setCurrentSongIdx] = useState(0);
  const [isSongPlaying, setIsSongPlaying] = useState(false);
  const [isAutoPlayNext, setIsAutoPlayNext] = useState(true); // 자동 연속 재생
  const [isShuffle, setIsShuffle] = useState(false); // 셔플 랜덤 재생
  const songAudioRef = useRef(null);

  // 🌊 바다속 탐험 상태

  // 🧩 아기 퍼즐 상태 (드래그 앤 드롭 지원). 조각 번호는 왼쪽 위부터 가로로 0, 1, 2 …
  const [puzzleTheme, setPuzzleTheme] = useState(() => BABY_PUZZLES[0]); // 기본: 첫 퍼즐 (조각이 가장 적은 것)
  // 조각 수는 퍼즐마다 달라서 첫 퍼즐 조각 수로 시작한다
  const [placedPieces, setPlacedPieces] = useState(() => puzzleGeo(BABY_PUZZLES[0]).pieces.map(() => false));
  const [trayPieces, setTrayPieces] = useState(() => { const n = puzzleGeo(BABY_PUZZLES[0]).pieces.length; return Array.from({ length: n }, (_, i) => (i + 1) % n); }); // 섞인 조각
  const [puzzleCompleted, setPuzzleCompleted] = useState(false);

  const puzzleBoardRef = useRef(null);
  // 퍼즐 화면 크기에 맞춰 퍼즐판·조각 상자를 키운다 (빈 공간 없이)
  const puzzleAreaRef = useRef(null);
  const [puzzleBoardPx, setPuzzleBoardPx] = useState(PUZZLE_BOARD_PX);
  const [puzzleTrayPx, setPuzzleTrayPx] = useState(380);
  useEffect(() => {
    if (activeTab !== 'puzzle') return undefined;
    const el = puzzleAreaRef.current;
    if (!el) return undefined;
    const fit = () => {
      const w = el.clientWidth, h = el.clientHeight;
      if (h > w * 1.1) {
        // 세로 화면: 판을 위에 크게, 조각 상자를 아래에 넓게 쌓는다
        setPuzzleBoardPx(Math.round(Math.max(280, Math.min(760, w - 60, h - 460))));   // 아래 조각 상자(두 줄)가 스크롤 없이 들어가게
        setPuzzleTrayPx(Math.round(Math.min(w - 40, 900)));
        return;
      }
      // 가로 화면: 나란히. 판 = 남은 너비와 높이(조각 수 표시·여백 빼고) 중 작은 쪽
      const tray = Math.round(Math.max(340, Math.min(560, w * 0.38)));
      const side = Math.min(h - 90, w - tray - 70);
      const board = side >= 300 ? side : Math.min(w - 40, h - 90);
      setPuzzleBoardPx(Math.round(Math.max(280, Math.min(720, board))));
      setPuzzleTrayPx(side >= 300 ? tray : Math.min(w - 20, 560));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [activeTab]);
  const draggingPieceRef = useRef(null);
  const [draggingPieceQuad, setDraggingPieceQuad] = useState(null);
  const [dragPiecePos, setDragPiecePos] = useState({ x: 0, y: 0 });
  const [hoverSlotIdx, setHoverSlotIdx] = useState(null);

  // 퍼즐판 안쪽(테두리 제외) 화면 좌표
  const puzzleBoardBox = () => {
    const el = puzzleBoardRef.current;
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { left: r.left + el.clientLeft, top: r.top + el.clientTop, size: el.clientWidth };
  };
  // 그 위치가 몇 번 조각 자리인지 (판 밖이면 null)
  const puzzleSlotAt = (x, y) => {
    const b = puzzleBoardBox(), geo = puzzleGeo(puzzleTheme);
    if (!b || x < b.left || y < b.top || x >= b.left + b.size || y >= b.top + b.size) return null;
    const k = b.size / 300;
    let best = null, bd = Infinity;
    geo.pieces.forEach((p, i) => { const d = Math.hypot(b.left + p.cx * k - x, b.top + p.cy * k - y); if (d < bd) { bd = d; best = i; } });
    return best;
  };
  // 제자리 근처인지: 조각 가운데에서 칸 크기의 반쯤 + 손가락 여유(pad) 안
  const puzzleNearSlot = (x, y, idx, pad) => {
    const b = puzzleBoardBox(), geo = puzzleGeo(puzzleTheme);
    if (!b) return false;
    const k = b.size / 300, p = geo.pieces[idx];
    return Math.hypot(b.left + p.cx * k - x, b.top + p.cy * k - y) <= Math.max(geo.w, geo.h) * k * 0.55 + pad;
  };

  const handleStartDragPiece = (e, quadIdx) => {
    if (placedPieces[quadIdx] || puzzleCompleted) return;
    e.preventDefault();
    const clientX = e.clientX || (e.touches && e.touches[0]?.clientX) || 0;
    const clientY = e.clientY || (e.touches && e.touches[0]?.clientY) || 0;
    draggingPieceRef.current = quadIdx;
    setDraggingPieceQuad(quadIdx);
    setDragPiecePos({ x: clientX, y: clientY });
    audioEngine.playFreq(480, 'sine', 0.1);
  };

  useEffect(() => {
    if (activeTab !== 'puzzle') return;

    const handlePointerMove = (e) => {
      if (draggingPieceRef.current === null) return;
      const x = e.clientX;
      const y = e.clientY;
      setDragPiecePos({ x, y });
      setHoverSlotIdx(puzzleSlotAt(x, y));
    };

    const handlePointerUp = (e) => {
      if (draggingPieceRef.current === null) return;
      const quadIdx = draggingPieceRef.current;
      const x = e.clientX;
      const y = e.clientY;


      // 제자리 근처(손가락 오차 25px 여유)에 놓으면 쏙 들어간다
      if (puzzleNearSlot(x, y, quadIdx, 25)) {
        handleSnapPiece(quadIdx);
      } else if (puzzleSlotAt(x, y) !== null) {
        // 다른 자리에 잘못 놓음
        audioEngine.playFreq(220, 'sawtooth', 0.2);
        speakNaturalKorean(VOICE.puzzleWrong());
      }

      draggingPieceRef.current = null;
      setDraggingPieceQuad(null);
      setHoverSlotIdx(null);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [activeTab, placedPieces, puzzleTheme, puzzleCompleted]);

  // 🧩 퍼즐 조작 핸들러
  const handleSnapPiece = (quadIdx) => {
    if (placedPieces[quadIdx]) return;
    audioEngine.playSnap();

    const updated = [...placedPieces];
    updated[quadIdx] = true;
    setPlacedPieces(updated);

    // 모두 맞췄는지 확인
    if (updated.every(Boolean)) {
      setPuzzleCompleted(true);
      audioEngine.later(() => {
        audioEngine.playFanfare();
        speakNaturalKorean(VOICE.puzzleDone(puzzleTheme));
      }, 300);
    }
  };

  const handleResetPuzzle = (theme) => {
    const t = theme || puzzleTheme;
    const n = puzzleGeo(t).pieces.length;
    setPlacedPieces(Array(n).fill(false));
    setTrayPieces(shuffleArray(Array.from({ length: n }, (_, i) => i)));
    setPuzzleCompleted(false);
  };

  const handleSelectPuzzleTheme = (theme) => {
    setPuzzleTheme(theme);
    handleResetPuzzle(theme);
    speakNaturalKorean(VOICE.puzzleStart(theme));
    audioEngine.preloadVoice(VOICE.puzzleDone(theme));
  };

  const handleNextPuzzleTheme = () => {
    const currentIdx = BABY_PUZZLES.findIndex(p => p.id === puzzleTheme.id);
    const nextIdx = (currentIdx + 1) % BABY_PUZZLES.length;
    handleSelectPuzzleTheme(BABY_PUZZLES[nextIdx]);
  };

  useEffect(() => {
    audioEngine.setMuted(!soundEnabled);
  }, [soundEnabled]);
  useEffect(() => { const f = () => audioEngine.syncAmbience(); document.addEventListener('visibilitychange', f); return () => document.removeEventListener('visibilitychange', f); }, []);

  useEffect(() => {
    audioEngine.preloadItemSounds(REAL_ANIMALS);
    [...REAL_ANIMALS, ...REAL_FRUITS].forEach(item => {
      if (item.img) {
        const img = new Image();
        img.src = item.img;
      }
    });

    // 🦁 과일먹이기 첫 라운드 음성 사전 버퍼 캐싱 (아이패드 즉시 재생)
    preloadFeedRoundVoices(feedRound);

    // 📱 iOS Safari 전역 제스처 언락 (화면 아무 곳이나 탭하면 Web Audio 즉시 활성화)
    const handleGlobalUnlock = (e) => {
      audioEngine.onUserGesture(e);
    };
    const acts = ['touchstart', 'pointerdown', 'touchend', 'click'], lost = () => { if (!reopen(...hereRef.current)) audioEngine.graphicsLost(); };   // 놀이가 이벤트를 막아도 듣도록 capture 로
    acts.forEach(k => window.addEventListener(k, handleGlobalUnlock, { passive: true, capture: true })); window.addEventListener('webglcontextlost', lost, true);

    return () => {
      acts.forEach(k => window.removeEventListener(k, handleGlobalUnlock, true)); window.removeEventListener('webglcontextlost', lost, true);
    };
  }, []);

  // 첫 터치 전에는 소리가 막혀 있다: 화면을 만지라고 알려 준다
  const [needTap, setNeedTap] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => { if (!audioEngine.gestured && !(audioEngine.ctx && audioEngine.ctx.state === 'running')) setNeedTap(true); }, 900), ok = () => { clearTimeout(t); setNeedTap(false); };
    const off = () => setNeedTap(true), id = setInterval(() => { audioEngine.watch(); if (checkPics()) audioEngine.graphicsLost(); }, 1000);
    window.addEventListener('bps-sound-ready', ok); window.addEventListener('bps-sound-lost', off); return () => { clearTimeout(t); clearInterval(id); window.removeEventListener('bps-sound-ready', ok); window.removeEventListener('bps-sound-lost', off); };
  }, []);

  // 동요는 탭을 바꿔도 계속 나온다 (상단 미니 플레이어로 어디서든 멈추고 넘길 수 있다)
  const [songPlayerOn, setSongPlayerOn] = useState(false);   // 한 번 틀면 상단에 플레이어가 생긴다
  const songIdxRef = useRef(0);
  const autoNextRef = useRef(true), shuffleRef = useRef(false);
  useEffect(() => { autoNextRef.current = isAutoPlayNext; shuffleRef.current = isShuffle; }, [isAutoPlayNext, isShuffle]);
  // 음소거 버튼은 동요도 끈다
  useEffect(() => { if (songAudioRef.current) songAudioRef.current.muted = !soundEnabled; }, [soundEnabled]);

  const nextSongIdx = (idx) => {
    const n = LOCAL_NURSERY_SONGS.length;
    if (shuffleRef.current && n > 1) { let j = idx; while (j === idx) j = Math.floor(Math.random() * n); return j; }
    return (idx + 1) % n;
  };

  const playSelectedSong = (idx) => {
    setCurrentSongIdx(idx);
    songIdxRef.current = idx;
    const song = LOCAL_NURSERY_SONGS[idx];
    if (!song) return;

    if (songAudioRef.current) {
      songAudioRef.current.onended = null;
      songAudioRef.current.pause();
    }

    const audio = new Audio(song.url);
    audio.volume = 1;
    audio.muted = !soundEnabled;
    audio.play().then(() => {
      setIsSongPlaying(true);
    }).catch(() => {
      setIsSongPlaying(false);
    });

    audio.onended = () => {
      if (autoNextRef.current) playSelectedSong(nextSongIdx(songIdxRef.current));
      else setIsSongPlaying(false);
    };

    songAudioRef.current = audio;
    setSongPlayerOn(true);
  };

  const togglePlaySong = () => {
    const a = songAudioRef.current;
    if (isSongPlaying && a) {
      a.pause();
      setIsSongPlaying(false);
    } else if (a && songIdxRef.current === currentSongIdx && !a.ended) {
      // 멈춘 곳부터 이어서
      a.play().then(() => setIsSongPlaying(true)).catch(() => setIsSongPlaying(false));
    } else {
      playSelectedSong(currentSongIdx);
    }
  };

  const stopSongPlayer = () => {
    if (songAudioRef.current) { songAudioRef.current.onended = null; songAudioRef.current.pause(); songAudioRef.current = null; }
    setIsSongPlaying(false);
    setSongPlayerOn(false);
  };

  const handleNextSong = () => {
    playSelectedSong(nextSongIdx(currentSongIdx));
  };

  const handlePrevSong = () => {
    const prevIdx = (currentSongIdx - 1 + LOCAL_NURSERY_SONGS.length) % LOCAL_NURSERY_SONGS.length;
    playSelectedSong(prevIdx);
  };

  const openRealDetailModal = (item) => {
    setSelectedRealItem(item);
    setTimeout(() => {
      if (item.soundUrl) {
        audioEngine.playItemSound(item);
      } else if (item.category === 'vehicle' || item.soundText) {
        speakNaturalKorean(VOICE.itemSound(item));
      } else {
        speakNaturalKorean(VOICE.tasty(item));
      }
    }, 100);
  };

  const closeItemModal = () => {
    audioEngine.stopAllSounds();
    setSelectedRealItem(null);
  };

  const [quizPoolType, setQuizPoolType] = useState('animal'); // 'animal' | 'vehicle'

  const speakQuizQuestion = (item) => {
    const targetObj = typeof item === 'string'
      ? ([...REAL_ANIMALS, ...REAL_VEHICLES].find(x => x.name === item) || { name: item })
      : item;
    const name = targetObj?.name || (typeof item === 'string' ? item : '');
    const isVehicle = targetObj?.category ? targetObj.category === 'vehicle' : quizPoolType === 'vehicle';
    speakNaturalKorean(VOICE.quiz(name, isVehicle));
  };

  const generateQuizQuestion = (pool = quizPoolType) => {
    audioEngine.stopAllSounds();
    const source = pool === 'vehicle' ? REAL_VEHICLES : REAL_ANIMALS;
    const target = source[Math.floor(Math.random() * source.length)];
    const others = source.filter(i => i.id !== target.id);
    const shuffledOthers = [...others].sort(() => 0.5 - Math.random()).slice(0, 3);
    const options = [target, ...shuffledOthers].sort(() => 0.5 - Math.random());
    setQuizQuestion({ target, options, pool });
    setQuizFeedback(null);
    speakQuizQuestion(target);
  };

  const startQuizModal = (pool = 'animal') => {
    setQuizPoolType(pool);
    setIsQuizModalOpen(true);
    generateQuizQuestion(pool);
  };

  const handleAnswerQuiz = (option) => {
    if (!quizQuestion || quizFeedback) return;
    if (option.id === quizQuestion.target.id) {
      setQuizFeedback('correct');
      audioEngine.playFanfare();
      if (quizQuestion.target.soundUrl) {
        audioEngine.later(() => {
          audioEngine.playItemSound(quizQuestion.target);
        }, 300);
      } else if (quizQuestion.target.soundText) {
        const target = quizQuestion.target;
        audioEngine.later(() => speakNaturalKorean(VOICE.itemSound(target)), 300);
      }
      audioEngine.later(() => {
        audioEngine.stopAllSounds();
        generateQuizQuestion(quizPoolType);
      }, 3000);
    } else {
      setQuizFeedback('wrong');
      audioEngine.playFreq(200, 'sawtooth', 0.3);
      setTimeout(() => setQuizFeedback(null), 1000);
    }
  };

  // 🦁 동물 과일 먹이기 음성 안내
  const speakFeedWish = (animal, food) => {
    const targetAnimal = animal || feedRound?.target;
    const targetFood = food || feedRound?.food;
    if (!targetAnimal || !targetFood) return;
    speakNaturalKorean(VOICE.feedWish(targetAnimal, targetFood));
  };

  const openFeedModal = () => {
    audioEngine.init();
    // 📱 iOS Safari 터치 제스처 스택에서 즉각 오디오 활성화 (0초 효과음)
    audioEngine.playFreq(784, 'triangle', 0.12, 0.5);

    const round = pickFeedRound();
    setFeedRound(round);
    setAnimalMoods({});
    setRejectedAnimalId(null);
    setRejectedFood(null);
    isFeedBusyRef.current = false;
    setIsFeedModalOpen(true);

    // 이번 라운드 칭찬 & 거절 음성 사전 버퍼 캐싱
    preloadFeedRoundVoices(round);

    // 목표 동물 음성 즉시 재생 (버퍼가 없으면 받아서 재생, 실패 시 TTS)
    speakFeedWish(round.target, round.food);
  };

  const handleFeedAnimal = (droppedAnimalId, food) => {
    if (isFeedBusyRef.current) return;
    const targetAnimal = feedRound.target;
    const wantedFood = feedRound.food;

    if (droppedAnimalId === targetAnimal.id) {
      if (food.id === wantedFood.id) {
        // 🎉 정답! 목표 동물이 원하는 과일을 줌
        isFeedBusyRef.current = true;
        audioEngine.playYum();
        setAnimalMoods({
          [targetAnimal.id]: 'eating',
          ...feedRound.threeAnimals.filter(a => a.id !== targetAnimal.id).reduce((acc, a) => ({ ...acc, [a.id]: 'happy' }), {})
        });
        setFeedScore(prev => prev + 1);

        // 🚀 다음 라운드 동물/과일 사전 선정 및 음성 백그라운드 프리로드 (정답 맞춘 터치 순간 캐싱)
        const upcomingRound = pickFeedRound();
        preloadFeedRoundVoices(upcomingRound);

        // 🗣️ 동물이 직접 소감 표현
        const randomIdx = Math.floor(Math.random() * FEED_PRAISE_COUNT);
        speakNaturalKorean(VOICE.feedPraise(wantedFood, randomIdx));

        // 1.0초 후 기뻐하기 (만세 + 하트눈 + 팡파레)
        audioEngine.later(() => {
          setAnimalMoods(prev => ({ ...prev, [targetAnimal.id]: 'happy' }));
          audioEngine.playFanfare();
        }, 1000);

        // 칭찬 음성이 끝나고 축하를 즐긴 뒤 4.6초 후 다음 문제로 전환
        // (그 전에 창을 닫거나 다른 화면으로 가면 취소되어 다음 문제 음성이 뒤늦게 나오지 않음)
        audioEngine.later(() => {
          setFeedRound(upcomingRound);
          setAnimalMoods({});
          setRejectedAnimalId(null);
          setRejectedFood(null);
          isFeedBusyRef.current = false;
          speakFeedWish(upcomingRound.target, upcomingRound.food);
        }, 4600);
      } else {
        // 목표 동물인데 다른 과일을 줌
        isFeedBusyRef.current = true;
        setAnimalMoods(prev => ({ ...prev, [targetAnimal.id]: 'reject' }));
        setRejectedAnimalId(targetAnimal.id);
        setRejectedFood(food);

        audioEngine.playFreq(200, 'sawtooth', 0.15, 0.5);
        setTimeout(() => audioEngine.playFreq(280, 'sawtooth', 0.12, 0.4), 120);
        setTimeout(() => audioEngine.playFreq(160, 'sawtooth', 0.2, 0.5), 240);

        speakNaturalKorean(VOICE.feedWrongFood(targetAnimal, wantedFood));

        setTimeout(() => {
          setAnimalMoods(prev => ({ ...prev, [targetAnimal.id]: 'hungry' }));
          setRejectedAnimalId(null);
          setRejectedFood(null);
          isFeedBusyRef.current = false;
        }, 1500);
      }
    } else {
      // 다른 동물에게 줌 (요청하지 않은 동물)
      isFeedBusyRef.current = true;
      setAnimalMoods(prev => ({ ...prev, [droppedAnimalId]: 'reject' }));
      setRejectedAnimalId(droppedAnimalId);
      setRejectedFood(food);

      audioEngine.playFreq(200, 'sawtooth', 0.15, 0.5);
      setTimeout(() => audioEngine.playFreq(280, 'sawtooth', 0.12, 0.4), 120);
      setTimeout(() => audioEngine.playFreq(160, 'sawtooth', 0.2, 0.5), 240);

      speakNaturalKorean(VOICE.feedWrongAnimal(targetAnimal, wantedFood));

      setTimeout(() => {
        setAnimalMoods(prev => ({ ...prev, [droppedAnimalId]: 'hungry' }));
        setRejectedAnimalId(null);
        setRejectedFood(null);
        isFeedBusyRef.current = false;
      }, 1500);
    }
  };

  const BRUSH_SIZES = { small: { width: 6, label: '슬림 연필' }, medium: { width: 14, label: '색연필' }, large: { width: 24, label: '굵은 붓' } };

  const handlePointerDown = (e) => {
    e.preventDefault();
    if (paintFx) return;   // 움직이기 효과 중에는 그리지 않는다
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.round(e.clientX - rect.left);
    const y = Math.round(e.clientY - rect.top);

    if (paintMode === 'stamp') {
      const stampSizes = { small: 38, medium: 54, large: 74 };
      const newStamp = {
        id: Date.now() + Math.random(),
        x, y,
        icon: selectedStamp.icon,
        size: stampSizes[brushSize] || 54,
        rotation: Math.round((Math.random() - 0.5) * 36)
      };
      setStamps(prev => [...prev.slice(-60), newStamp]);
      audioEngine.playPopSound();
      if (selectedStamp.freq) {
        audioEngine.playXylophone(selectedStamp.freq);
      }
      return;
    }

    isDrawingRef.current = true;
    const paint = RAINBOW_PAINTS[Math.floor(Math.random() * RAINBOW_PAINTS.length)];
    audioEngine.playXylophone(paint.freq);
    lastSoundTimeRef.current = Date.now();

    const newStroke = {
      id: Date.now() + Math.random(),
      color: paint.color,
      width: BRUSH_SIZES[brushSize].width,
      points: [{ x, y }]
    };

    currentStrokeRef.current = newStroke;
    setStrokes(prev => [...prev.slice(-40), newStroke]);
  };

  const handlePointerMove = (e) => {
    if (!isDrawingRef.current || !currentStrokeRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.round(e.clientX - rect.left);
    const y = Math.round(e.clientY - rect.top);

    const stroke = currentStrokeRef.current;
    const lastPt = stroke.points[stroke.points.length - 1];

    if (lastPt) {
      const dist = Math.hypot(x - lastPt.x, y - lastPt.y);
      if (dist < 4) return; // 미세 반응은 묶어서 매끄럽게 처리
    }

    stroke.points.push({ x, y });

    const now = Date.now();
    if (now - lastSoundTimeRef.current > 120) {
      const paint = RAINBOW_PAINTS[Math.floor(Math.random() * RAINBOW_PAINTS.length)];
      audioEngine.playXylophone(paint.freq);
      lastSoundTimeRef.current = now;
    }

    setStrokes(prev => prev.map(s => s.id === stroke.id ? { ...stroke, points: [...stroke.points] } : s));
  };

  const handlePointerUp = () => {
    isDrawingRef.current = false;
    currentStrokeRef.current = null;
  };

  // 🧩 지금 퍼즐의 조각 모양, 퍼즐판 배율(그림 300 → 화면 px), 트레이 한 줄 조각 수
  const puzzlePieces = puzzleGeo(puzzleTheme).pieces;
  const puzzleScale = puzzleBoardPx / 300;
  const puzzleTrayCols = puzzleTrayPx > 640 ? Math.min(puzzlePieces.length, puzzlePieces.length <= 4 ? 4 : puzzlePieces.length <= 6 ? 6 : puzzlePieces.length <= 10 ? 5 : 6) : puzzlePieces.length <= 4 ? 2 : puzzlePieces.length <= 9 ? 3 : 4;

  const isCardTab = CARD_CATEGORIES.some(c => c.id === activeTab);
  const isScrollableTab = ['cards', 'animal', 'fruit', 'vehicle', 'song', 'lotto'].includes(activeTab);
  // 생생 카드 종류로 들어가기 (고르기 화면의 큰 카드와 위쪽 바로가기 줄이 함께 쓴다)
  const enterCardTab = (id) => {
    audioEngine.interruptVoice();
    if (id === 'animal') setAnimalItems(shuffleArray(REAL_ANIMALS));
    if (id === 'vehicle') setVehicleItems(shuffleArray(REAL_VEHICLES));
    if (id === 'fruit') {
      setFruitItems(shuffleArray(REAL_FRUITS));
      // 🍎 과일 화면 진입 시 과일먹이기 첫 라운드 음성 사전 프리로드
      preloadFeedRoundVoices(feedRound);
    }
    setActiveTab(id);
    audioEngine.playFreq(520, 'sine', 0.15);
  };

  return (
    <div className="bps-shell" style={{
      width: '100%', height: '100dvh',
      position: 'fixed', inset: 0,
      padding: isIpadFrame ? '8px 12px' : '4px 8px',
      display: 'flex', flexDirection: 'column', alignItems: 'center', userSelect: 'none',
      overflow: 'hidden', overscrollBehavior: 'none', touchAction: 'none'
    }}>
      {needTap && soundEnabled && <div style={{ position: 'fixed', left: 0, right: 0, bottom: 'calc(22px + env(safe-area-inset-bottom))', zIndex: 9999, display: 'flex', justifyContent: 'center', pointerEvents: 'none' }}><div style={{ background: '#1e2a4a', color: '#fff', fontWeight: 800, fontSize: '1.15rem', padding: '0.8rem 1.5rem', borderRadius: 999, boxShadow: '0 8px 24px rgba(20,30,60,0.28)' }}>👆 화면을 누르면 소리가 나요</div></div>}
      {/* 헤더 (12.9인치 규격에 딱 맞는 컴팩트 레이아웃) */}
      <header className="bps-header" style={{
        width: '100%', maxWidth: '1366px', minHeight: '80px',
        padding: '0.55rem 1.2rem', border: '1px solid transparent', display: 'flex', alignItems: 'center',
        justifyContent: 'space-between', marginBottom: '0.55rem', flexShrink: 0
      }}>
        <div className={songPlayerOn ? 'bps-brand is-tight' : 'bps-brand'} style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div>
            <h1 className="bps-title" style={{ fontWeight: 400, margin: 0, lineHeight: 1.2 }}>
              {pageMode === 'learn' ? '유나의 쑥쑥 배움터' : '유나의 두뇌 발달 놀이터'}
            </h1>
            <span className="bps-subtitle" style={{ fontSize: '0.8rem', fontWeight: 600, display: 'inline-block', marginTop: '2px' }}>
              {pageMode === 'learn' ? '듣고 찾고 세어 보며 똑똑해져요' : '보고 듣고 만지며 쑥쑥 자라요'}
            </span>
          </div>
        </div>
        {/* 🎵 동요 미니 플레이어: 탭을 바꿔도 노래가 계속 나오고 여기서 멈추고 넘긴다 */}
        {songPlayerOn && (
          <div className="hd-player" style={{
            display: 'flex', alignItems: 'center', gap: '6px', border: '2.5px solid transparent', borderRadius: '18px', padding: '4px 6px 4px 12px',
            minWidth: '250px', maxWidth: '420px', flex: '0 1 420px', margin: '0 12px'
          }}>
            <span style={{ fontSize: '1.3rem', lineHeight: 1 }}>{isSongPlaying ? '🎶' : '🎵'}</span>
            <button onClick={() => setActiveTab('song')} title="동요 재생 탭으로" style={{
              flex: 1, minWidth: 0, border: 'none', background: 'transparent', textAlign: 'left', cursor: 'pointer', padding: 0,
              fontWeight: 900, fontSize: '0.92rem', color: 'var(--ink)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'
            }}>{LOCAL_NURSERY_SONGS[currentSongIdx]?.title || '동요'}</button>
            {[
              ['이전 곡', <SkipBack size={18} />, handlePrevSong, 'var(--quiet)', 'var(--ink)'],
              [isSongPlaying ? '일시정지' : '재생', isSongPlaying ? <Pause size={20} /> : <Play size={20} />, togglePlaySong, 'var(--ink)', '#ffffff'],
              ['다음 곡', <SkipForward size={18} />, handleNextSong, 'var(--quiet)', 'var(--ink)'],
              ['동요 끄기', <X size={18} />, stopSongPlayer, 'var(--quiet)', 'var(--ink-2)']
            ].map(([label, icon, fn, bg, col]) => (
              <button key={label} onClick={fn} aria-label={label} title={label} style={{
                width: '40px', height: '40px', borderRadius: '50%', border: '2px solid #bbf7d0', background: bg, color: col,
                display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', padding: 0, flexShrink: 0
              }}>{icon}</button>
            ))}
          </div>
        )}
        <div className="bps-header-actions" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {/* 🎵 동요 재생 (탭 줄 대신 맨 위에. 노래가 나오는 중에는 미니 플레이어의 곡 제목을 누르면 같은 화면) */}
          {!songPlayerOn && <button className={activeTab === 'song' ? 'hd-btn is-on' : 'hd-btn'} onClick={() => {
            audioEngine.interruptVoice();
            setActiveTab('song');
            audioEngine.playFreq(520, 'sine', 0.15);
          }} title={`한국 동요 ${LOCAL_NURSERY_SONGS.length}곡`} style={{
            display: 'flex', alignItems: 'center', gap: '6px', padding: '0 18px', height: '48px', borderRadius: '24px', whiteSpace: 'nowrap',
            fontFamily: 'var(--display)', fontWeight: 400, fontSize: '1.05rem', cursor: 'pointer'
          }}>
            <img className="hd-ico" src="/icons/song.png" alt="" /> 동요 재생 <span style={{ fontSize: '0.72rem', opacity: 0.85 }}>({LOCAL_NURSERY_SONGS.length}곡)</span>
          </button>}
          {/* 💃 율동 (헤더 버튼, DanceGame.jsx) */}
          <button className={activeTab === 'dance' ? 'hd-btn is-on' : 'hd-btn'} onClick={() => {
            audioEngine.interruptVoice();
            setActiveTab('dance');
            audioEngine.playFreq(520, 'sine', 0.15);
          }} title="노래에 맞춰 율동" style={{
            display: 'flex', alignItems: 'center', gap: '6px', padding: '0 18px', height: '48px', borderRadius: '24px', whiteSpace: 'nowrap',
            fontFamily: 'var(--display)', fontWeight: 400, fontSize: '1.05rem', cursor: 'pointer'
          }}>
            <img className="hd-ico" src="/icons/dance.png" alt="" /> 율동
          </button>
          {/* 🌙 잠자리 그림책 (헤더 버튼, StoryBook.jsx) */}
          <button className={activeTab === 'story' ? 'hd-btn is-on' : 'hd-btn'} onClick={() => {
            audioEngine.interruptVoice();
            if (songPlayerOn) stopSongPlayer();   // 동요가 나오고 있으면 끄고 그림책 목소리만
            setActiveTab('story');
            audioEngine.playFreq(520, 'sine', 0.15);
          }} title="잠자리 그림책" style={{
            display: 'flex', alignItems: 'center', gap: '6px', padding: '0 18px', height: '48px', borderRadius: '24px', whiteSpace: 'nowrap',
            fontFamily: 'var(--display)', fontWeight: 400, fontSize: '1.05rem', cursor: 'pointer'
          }}>
            <img className="hd-ico" src="/icons/story.png" alt="" /> 그림책
          </button>
          {/* 🚗 우리 동네 (탭 줄 대신 맨 위에, 예전 로또 뽑기 자리) — 지금은 숨김 (SHOW_TOWN_BUTTON 을 true 로 하면 다시 보임) */}
          {SHOW_TOWN_BUTTON && <button className={activeTab === 'town' ? 'hd-btn is-on' : 'hd-btn'} onClick={() => {
            audioEngine.interruptVoice();
            setActiveTab('town');
            audioEngine.playFreq(520, 'sine', 0.15);
          }} title="우리 동네 - 아빠 차·버스 타기" style={{
            display: 'flex', alignItems: 'center', gap: '6px', padding: '0 18px', height: '48px', borderRadius: '24px', whiteSpace: 'nowrap',
            fontFamily: 'var(--display)', fontWeight: 400, fontSize: '1.05rem', cursor: 'pointer'
          }}>
            <img className="hd-ico" src="/icons/vehicle.png" alt="" /> 우리 동네
          </button>}
          {/* 🌱 무 뽑기 (RadishGame.jsx) */}
          {pageMode === 'play' && <button className={activeTab === 'radish' ? 'hd-btn is-on' : 'hd-btn'} onClick={() => {
            audioEngine.interruptVoice();
            setActiveTab('radish');
            audioEngine.playFreq(520, 'sine', 0.15);
          }} title="무 뽑기 - 쑥 뽑아요" style={{
            display: 'flex', alignItems: 'center', gap: '6px', padding: '0 18px', height: '48px', borderRadius: '24px', whiteSpace: 'nowrap',
            fontFamily: 'var(--display)', fontWeight: 400, fontSize: '1.05rem', cursor: 'pointer'
          }}>
            <img className="hd-ico" src="/icons/radish.png" alt="" /> 무 뽑기
          </button>}
          {/* 🏠 유나의 방 (RoomGame.jsx) */}
          {pageMode === 'play' && <button className={activeTab === 'room' ? 'hd-btn is-on' : 'hd-btn'} onClick={() => {
            audioEngine.interruptVoice();
            setActiveTab('room');
            audioEngine.playFreq(520, 'sine', 0.15);
          }} title="유나의 방 - 집을 사고 꾸며요" style={{
            display: 'flex', alignItems: 'center', gap: '6px', padding: '0 18px', height: '48px', borderRadius: '24px', whiteSpace: 'nowrap',
            fontFamily: 'var(--display)', fontWeight: 400, fontSize: '1.05rem', cursor: 'pointer'
          }}>
            <img className="hd-ico" src="/icons/room.png" alt="" /> 유나의 방
          </button>}
          {/* 🎰 로또 뽑기 (LottoGacha.jsx, 어른용) */}
          {SHOW_LOTTO_BUTTON && pageMode === 'play' && <button className={activeTab === 'lotto' ? 'hd-btn is-on' : 'hd-btn'} onClick={() => {
            audioEngine.interruptVoice();
            setActiveTab('lotto');
            audioEngine.playFreq(520, 'sine', 0.15);
          }} title="로또 번호 캡슐 뽑기" style={{
            display: 'flex', alignItems: 'center', gap: '6px', padding: '0 18px', height: '48px', borderRadius: '24px', whiteSpace: 'nowrap',
            fontFamily: 'var(--display)', fontWeight: 400, fontSize: '1.05rem', cursor: 'pointer'
          }}>
            <img className="hd-ico" src="/icons/lotto.png" alt="" /> 로또 뽑기
          </button>}
          {/* 📚 놀이터 ↔ 배움터 */}
          <button className="hd-btn is-switch" onClick={switchPage} title={pageMode === 'learn' ? '놀이터로 가기' : '배움터로 가기'} style={{
            display: 'flex', alignItems: 'center', gap: '6px', padding: '0 20px', height: '48px', borderRadius: '24px', whiteSpace: 'nowrap',
            fontFamily: 'var(--display)', fontWeight: 400, fontSize: '1.08rem', cursor: 'pointer',
            border: '3px solid transparent'
          }}>
            <img className="hd-ico" src={pageMode === 'learn' ? '/icons/play.png' : '/icons/learn.png'} alt="" /> {pageMode === 'learn' ? '놀이터' : '배움터'}
          </button>
          {/* 부모용 버튼 (아기가 잘 누르지 않게 작고 차분하게 한 묶음) */}
          <div className="hd-tools" style={{ display: 'flex', alignItems: 'center', gap: '2px', borderRadius: '20px', padding: '3px', marginLeft: '4px' }}>
            <button onClick={() => setIsIpadFrame(!isIpadFrame)} title={isIpadFrame ? 'iPad 12.9" 규격뷰' : '전체화면'} style={{
              display: 'flex', alignItems: 'center', gap: '5px', padding: '0 12px', height: '34px', borderRadius: '17px', whiteSpace: 'nowrap',
              border: 'none', background: isIpadFrame ? '#ffffff' : 'transparent',
              color: '#7c6f66', fontWeight: 800, fontSize: '0.78rem', cursor: 'pointer'
            }}>
              <Smartphone size={15} /> {isIpadFrame ? 'iPad 규격' : '전체화면'}
            </button>
            <button onClick={() => { audioEngine.setMuted(soundEnabled); setSoundEnabled(!soundEnabled); }} title={soundEnabled ? '소리 켜짐' : '음소거'} style={{
              display: 'flex', alignItems: 'center', gap: '5px', padding: '0 12px', height: '34px', borderRadius: '17px', whiteSpace: 'nowrap',
              border: 'none', background: soundEnabled ? '#ffffff' : 'transparent',
              color: soundEnabled ? '#3f8f6a' : '#a1958c', fontWeight: 800, fontSize: '0.78rem', cursor: 'pointer'
            }}>
              {soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
              {soundEnabled ? '소리 켜짐' : '음소거'}
            </button>
            <AccountButton />
          </div>
        </div>
      </header>

      {/* 메인 뷰포트 (12.9인치 화면에 1px 오차 없이 완전 고정) */}
      <main style={{
        width: '100%', maxWidth: isIpadFrame ? '1366px' : '100%',
        flex: 1, minHeight: 0, background: 'var(--surface)', borderRadius: '28px',
        border: '1px solid transparent',
        overflow: 'hidden', display: 'flex', flexDirection: 'column'
      }}>
        {/* 탭 네비게이션 (동물·과일·탈것은 '생생 카드' 하나로 모았다) */}
        <nav className="bps-nav" style={{
          display: 'grid', gridTemplateColumns: `repeat(${pageMode === 'learn' ? LEARN_NAV.length : 8}, 1fr)`, gap: '6px',
          padding: '10px 12px',
          flexShrink: 0
        }}>
          {(pageMode === 'learn' ? LEARN_NAV : [
            // 블록 테마: hue = 블록 색(theme.css), on = 고른 메뉴 글자색(없으면 흰색), shape = 블록 모양, 그림은 public/icons/<id>.png
            // 📸 생생 카드는 맨 위 헤더 버튼으로 옮겼다
            { id: 'kitchen', icon: '🍳', label: '요리 놀이', sub: '동물 친구 식당', hue: 'var(--tomato)', shape: 'circle' },
            { id: 'hospital', icon: '🏥', label: '병원 놀이', sub: '아픈 친구 치료해요', hue: 'var(--lagoon)', shape: 'square' },
            { id: 'ocean', icon: '🐠', label: '내 어항', sub: '물고기 키우기', hue: 'var(--sky)', shape: 'arch' },
            { id: 'shop', icon: '🛒', label: MART_LV[martLv].name, sub: '삑! 계산해 주세요', hue: MART_HUE[martLv], shape: 'quarter' },
            // 🚗 우리 동네는 맨 위 헤더 버튼으로 옮겼다
            // 🐮 내 목장·🌱 텃밭 가꾸기는 메뉴에서만 뺐다 (FarmGame.jsx·GardenGame.jsx·저장 데이터는 그대로, 기차 마을이 목장 동물 그림을 빌려 쓰므로 파일은 지우지 말 것. 아래 줄을 되살리면 다시 보인다)
            // { id: 'farm', icon: '🐮', label: '내 목장', sub: '동물 키우기', pastel: '#c8ebc0', soft: '#e8f7e4', ink: '#2f6b25' },
            // { id: 'garden', icon: '🌱', label: '텃밭 가꾸기', sub: '심고 물 주고 수확', pastel: '#e3eeb4', soft: '#f3f8de', ink: '#5a6b16' },
            // 🚂 기차 마을은 잠시 메뉴에서만 뺐다 (TrainGame.jsx·저장 데이터는 그대로, 아래 줄을 되살리면 다시 보인다)
            // { id: 'train', label: '🚂 기차 마을', sub: '칙칙폭폭 달려요', color: '#0ea5e9' },
            { id: 'puzzle', icon: '🧩', label: '아기 퍼즐', sub: '조각 맞추기', hue: 'var(--plum)', shape: 'leaf' },
            { id: 'paint', icon: '🎨', label: '무지개 물감', sub: '터치 감각 미술', hue: 'var(--marigold)', on: 'var(--ink)', shape: 'drop' },
            { id: 'adventure', icon: '🏡', label: '유나의 모험', sub: '집에서 출발!', hue: 'var(--cobalt)', shape: 'square' },
            { id: 'bath', icon: '🛁', label: '목욕 놀이', sub: '뽀글뽀글 거품 목욕', hue: 'var(--rose)', shape: 'arch' },
            // 🎂 생일 파티는 요리 놀이로 합쳤다 (케이크를 주면 촛불·생일 노래 2절·가사). BirthdayParty.jsx 는 요리 놀이가 동물 그림을 빌려 쓰므로 지우지 말 것
            // { id: 'birthday', icon: '🎂', label: '생일 파티', sub: '촛불 후~ 불기', pastel: '#fecdd3', soft: '#ffe4e6', ink: '#9f1239' },
            // 📞 전화 놀이는 잠시 메뉴에서만 뺐다 (PhoneCall.jsx·Supabase baby-call/baby-voice 는 그대로, 아래 줄을 되살리면 다시 보인다)
            // { id: 'phone', icon: '📞', label: '전화 놀이', sub: '친구와 통화해요', pastel: '#c4f0de', soft: '#e3f8ef', ink: '#1f6f55' },
            // 🎵 동요 재생·🚗 우리 동네·🎰 로또 뽑기는 맨 위 헤더 버튼으로 옮겼다
          ]).map(tab => {
            const isActive = activeTab === tab.id || (tab.id === 'cards' && isCardTab);
            return (
              <button key={tab.id} data-tab={tab.id} onClick={() => {
                // 이전 화면의 음성과 예약된 음성(다음 문제 안내 등)을 모두 끊는다
                audioEngine.interruptVoice();
                if ((tab.id === 'phone' || tab.id === 'birthday') && songPlayerOn) stopSongPlayer();   // 통화할 땐 동요를 끈다 (마이크에 섞이지 않게)
                if (tab.id === 'puzzle' && !puzzleCompleted) {
                  speakNaturalKorean(VOICE.puzzleStart(puzzleTheme));
                }
                setActiveTab(tab.id);
                audioEngine.playFreq(520, 'sine', 0.15);
              }} className={isActive ? 'bps-nav-tab is-on' : 'bps-nav-tab'} style={{
                '--hue': tab.hue, '--on': tab.on || '#ffffff',
                minHeight: '74px', padding: '6px 6px', borderRadius: '20px', cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '7px', minWidth: 0
              }}>
                <span className={`bps-nav-icon shape-${tab.shape}`} style={{
                  width: '44px', height: '44px', flexShrink: 0,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.7rem', lineHeight: 1
                }}>{tab.id === 'hangul' ? '가' : tab.id === 'shop' && martLv > 1 ? <MartMark lv={martLv} /> : <img src={`/icons/${tab.id}.png`} alt="" />}</span>
                <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', minWidth: 0 }}>
                  <span style={{ fontFamily: "'Paperlogy', sans-serif", fontSize: '1.02rem', letterSpacing: /^[A-Z]/.test(tab.label) ? '-0.05em' : undefined, lineHeight: 1.15, whiteSpace: 'nowrap' }}>{tab.label}</span>
                  <span className="bps-nav-sub" style={{ fontSize: '0.68rem', fontWeight: 600, marginTop: '2px', whiteSpace: 'nowrap' }}>{tab.sub}</span>
                </span>
              </button>
            );
          })}
        </nav>

        {/* 캔버스 영역 (스크롤 메뉴와 비스크롤 고정 메뉴 분기) */}
        <div style={{
          flex: 1,
          padding: ['paint', 'story', 'dance', 'phone', 'birthday', 'kitchen', 'hospital', 'town', 'radish', 'room', 'adventure', 'bath', 'find', 'count', 'compare', 'memory', 'shadow', 'color', 'hangul', 'abc'].includes(activeTab) ? '0.6rem 1rem' : '1.2rem 1.6rem',
          position: 'relative',
          background: 'var(--canvas)',
          overflowY: isScrollableTab ? 'auto' : 'hidden',
          overscrollBehaviorY: isScrollableTab ? 'contain' : 'none',
          touchAction: isScrollableTab ? 'pan-y' : 'none',
          WebkitOverflowScrolling: 'touch',
          display: 'flex',
          flexDirection: 'column',
          minHeight: 0
        }}>

          {/* ===== 📸 생생 카드: 동물·과일·탈것 중에서 골라 들어간다 ===== */}
          {activeTab === 'cards' && (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '1.4rem' }}>
              <h2 style={{ fontFamily: "'Paperlogy', sans-serif", fontSize: '1.9rem', fontWeight: 400, color: 'var(--ink)', margin: 0, textAlign: 'center' }}>
                무엇을 볼까요? 콕 눌러 보세요!
              </h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.4rem' }}>
                {CARD_CATEGORIES.map(cat => (
                  <button key={cat.id} className="pick-card" onClick={() => enterCardTab(cat.id)} style={{
                    '--hue': cat.hue, border: 'none', borderRadius: '36px', cursor: 'pointer',
                    padding: '2rem 1rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px',
                    touchAction: 'manipulation'
                  }}>
                    <span className={`pick-ico shape-${cat.shape}`} style={{
                      width: '9.5rem', height: '9.5rem',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '6rem', lineHeight: 1
                    }}><img src={`/icons/${cat.id}.png`} alt="" /></span>
                    <span style={{ fontFamily: "'Paperlogy', sans-serif", fontSize: '2rem', fontWeight: 400 }}>{cat.label}</span>
                    <span style={{ fontSize: '0.98rem', fontWeight: 600 }}>{cat.sub}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 생생 카드 안에서 종류 바꾸기 */}
          {isCardTab && (
            <div style={{ display: 'flex', gap: '8px', marginBottom: '1rem', flexShrink: 0, flexWrap: 'wrap' }}>
              <button onClick={() => { audioEngine.interruptVoice(); setActiveTab('cards'); audioEngine.playFreq(440, 'sine', 0.12); }} style={{
                border: 'none', background: 'var(--quiet)', color: 'var(--ink)', borderRadius: '24px', minHeight: '52px',
                padding: '0 20px', fontFamily: "'Paperlogy', sans-serif", fontSize: '1.1rem', cursor: 'pointer', touchAction: 'manipulation'
              }}>🏠 처음으로</button>
              {CARD_CATEGORIES.map(cat => {
                const on = activeTab === cat.id;
                return (
                  <button key={cat.id} onClick={() => { if (!on) enterCardTab(cat.id); }} style={{
                    border: 'none', background: on ? cat.hue : 'var(--quiet)', color: on ? '#ffffff' : 'var(--ink)', minHeight: '52px',
                    borderRadius: '24px', padding: '0 20px', fontFamily: "'Paperlogy', sans-serif", fontSize: '1.1rem', cursor: 'pointer', touchAction: 'manipulation'
                  }}>{cat.icon} {cat.label}</button>
                );
              })}
            </div>
          )}

          {/* ===== 모듈 1: 28종 동물 실사 ===== */}
          {activeTab === 'animal' && (
            <div>
              <div style={{
                background: 'var(--quiet)', borderRadius: '24px', padding: '1.2rem 1.6rem', marginBottom: '1.6rem',
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                border: '2.5px solid transparent', flexWrap: 'wrap', gap: '14px'
              }}>
                <h2 style={{ fontFamily: 'var(--display)', fontSize: '1.35rem', fontWeight: 400, color: 'var(--ink)', margin: 0 }}>
                  카드를 누르면 진짜 동물 울음소리가 들려요!
                </h2>
                <button onClick={startQuizModal} style={{
                  background: 'var(--tomato)', color: '#ffffff',
                  border: 'none', padding: '12px 24px', borderRadius: '18px', fontWeight: 800,
                  fontSize: '1.1rem', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', gap: '8px'
                }}>
                  <Sparkles size={22} /> 동물 퀴즈!
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '1rem' }}>
                {animalItems.map(item => (
                  <div key={item.id} className="photo-card" onClick={() => openRealDetailModal(item)} style={{
                    borderRadius: '22px', overflow: 'hidden', cursor: 'pointer', display: 'flex', flexDirection: 'column'
                  }}>
                    <div style={{ width: '100%', height: '155px', overflow: 'hidden', background: '#f8fafc' }}>
                      <img
                        src={item.img}
                        alt={item.name}
                        onError={(e) => {
                          e.target.onerror = null;
                          if (item.id === 'duck') e.target.src = 'https://images.pexels.com/photos/2695703/pexels-photo-2695703.jpeg?auto=compress&cs=tinysrgb&w=800';
                        }}
                        style={{
                          width: '100%', height: '100%', objectFit: 'cover',
                          objectPosition: item.fitPos || 'center 20%'
                        }}
                      />
                    </div>
                    <div style={{ padding: '0.75rem 0.5rem', textAlign: 'center' }}>
                      <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--ink)', margin: '0 0 5px 0' }}>{item.name}</h3>
                      {item.soundUrl ? (
                        <span className="photo-say" style={{
                          background: item.bg, fontSize: '0.8rem', fontWeight: 800,
                          padding: '3px 10px', borderRadius: '12px', display: 'inline-block'
                        }}>🔊 {item.soundText}</span>
                      ) : item.soundText ? (
                        <span className="photo-say" style={{
                          background: item.bg, fontSize: '0.8rem', fontWeight: 800,
                          padding: '3px 10px', borderRadius: '12px', display: 'inline-block'
                        }}>🗣️ {item.soundText}</span>
                      ) : (
                        <span style={{
                          background: '#94a3b8', color: '#ffffff', fontSize: '0.8rem', fontWeight: 800,
                          padding: '3px 10px', borderRadius: '12px', display: 'inline-block'
                        }}>🔇 소리 준비 중</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ===== 모듈 2: 🍎 18종 싱싱 과일 & 채소 관찰 ===== */}
          {activeTab === 'fruit' && (
            <div>
              <div style={{
                background: 'var(--quiet)', borderRadius: '24px', padding: '1.2rem 1.6rem', marginBottom: '1.6rem',
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                border: '2.5px solid transparent', flexWrap: 'wrap', gap: '14px'
              }}>
                <h2 style={{ fontFamily: 'var(--display)', fontSize: '1.35rem', fontWeight: 400, color: 'var(--ink)', margin: 0 }}>
                  싱싱한 과일·채소 카드를 콕콕 눌러보세요! 커다란 고화질 사진이 보여요!
                </h2>
                <button onClick={openFeedModal} style={{
                  background: 'var(--leaf)', color: '#ffffff',
                  border: 'none', padding: '12px 24px', borderRadius: '18px', fontWeight: 800,
                  fontSize: '1.1rem', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', gap: '8px'
                }}>
                  <Sparkles size={22} /> 동물 친구들 과일 먹이기!
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '0.9rem' }}>
                {fruitItems.map(item => (
                  <div key={item.id} className="photo-card" onClick={() => openRealDetailModal(item)} style={{
                    borderRadius: '20px', overflow: 'hidden', cursor: 'pointer', display: 'flex', flexDirection: 'column'
                  }}>
                    <div style={{ width: '100%', height: '135px', overflow: 'hidden', background: '#f8fafc', padding: item.objectFit === 'contain' ? '8px' : '0' }}>
                      <img
                        src={item.img}
                        alt={item.name}
                        style={{
                          width: '100%', height: '100%',
                          objectFit: item.objectFit || 'cover',
                          objectPosition: item.fitPos || 'center center'
                        }}
                      />
                    </div>
                    <div style={{ padding: '0.65rem 0.4rem', textAlign: 'center' }}>
                      <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--ink)', margin: 0 }}>{item.icon} {item.name}</h3>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ===== 모듈 2.5: 🚗 16종 부릉부릉 탈것 (볼보 흰색 S90 포함 고화질 실사 관찰 + 퀴즈) ===== */}
          {activeTab === 'vehicle' && (
            <div>
              <div style={{
                background: 'var(--quiet)', borderRadius: '24px', padding: '1.2rem 1.6rem', marginBottom: '1.6rem',
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                border: '2.5px solid transparent', flexWrap: 'wrap', gap: '14px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <img src="/icons/vehicle.png" alt="" width="44" height="44" />
                  <div>
                    <h2 style={{ fontFamily: 'var(--display)', fontSize: '1.35rem', fontWeight: 400, color: 'var(--ink)', margin: 0 }}>
                      카드를 누르면 부릉부릉 씽씽 소리가 들려요!
                    </h2>
                    <span style={{ fontSize: '0.85rem', color: 'var(--ink-2)', fontWeight: 600 }}>
                      렉서스 ES 350e 블랙 자동차와 소방차, 경찰차, 비행기 등 21종 생생 탈것 탐험
                    </span>
                  </div>
                </div>
                <button onClick={() => startQuizModal('vehicle')} style={{
                  background: 'var(--sky)', color: '#ffffff',
                  border: 'none', padding: '12px 24px', borderRadius: '18px', fontWeight: 800,
                  fontSize: '1.1rem', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', gap: '8px'
                }}>
                  <Sparkles size={22} /> 탈것 퀴즈!
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1.1rem' }}>
                {vehicleItems.map(item => (
                  <div key={item.id} className="photo-card" onClick={() => openRealDetailModal(item)} style={{
                    borderRadius: '22px', overflow: 'hidden', cursor: 'pointer', display: 'flex', flexDirection: 'column'
                  }}>
                    <div style={{ width: '100%', height: '175px', overflow: 'hidden', background: '#f8fafc', position: 'relative' }}>
                      <img
                        src={item.img}
                        alt={item.name}
                        onError={(e) => {
                          e.target.onerror = null;
                          e.target.src = 'https://images.pexels.com/photos/210019/pexels-photo-210019.jpeg?auto=compress&cs=tinysrgb&w=600';
                        }}
                        style={{
                          width: '100%', height: '100%', objectFit: 'cover',
                          objectPosition: item.fitPos || 'center 50%'
                        }}
                      />
                      {item.id === 'car' && (
                        <div style={{
                          position: 'absolute', top: '10px', left: '10px',
                          background: 'rgba(15, 23, 42, 0.85)', backdropFilter: 'blur(4px)',
                          color: '#ffffff', fontSize: '0.74rem', fontWeight: 800,
                          padding: '3px 8px', borderRadius: '10px', display: 'flex', alignItems: 'center', gap: '4px'
                        }}>
                          ⭐ 렉서스 ES350e
                        </div>
                      )}
                    </div>
                    <div style={{ padding: '0.9rem 0.6rem', textAlign: 'center' }}>
                      <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--ink)', margin: '0 0 6px 0' }}>
                        {item.icon} {item.name}
                      </h3>
                      <span className="photo-say" style={{
                        background: item.bg, fontSize: '0.84rem', fontWeight: 800,
                        padding: '4px 12px', borderRadius: '14px', display: 'inline-block'
                      }}>
                        🔊 {item.soundText}
                      </span>
                      {item.detail && (
                        <p style={{ margin: '6px 0 0 0', fontSize: '0.76rem', color: 'var(--ink-2)', fontWeight: 500 }}>
                          {item.detail}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ===== 모듈 3: 🐠 내 어항 키우기 (치어 돌보기·청소·물갈이·상점·꾸미기, AquariumGame.jsx) ===== */}
          {activeTab === 'ocean' && (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0, overflow: 'hidden' }}>
              <AquariumGame audio={audioEngine} speak={speakNaturalKorean} />
            </div>
          )}

          {/* ===== 모듈 3.5: 🐮 내 목장 키우기 (내 어항의 육지판, FarmGame.jsx) ===== */}
          {activeTab === 'farm' && (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0, overflow: 'hidden' }}>
              <FarmGame audio={audioEngine} speak={speakNaturalKorean} animals={REAL_ANIMALS} />
            </div>
          )}

          {/* ===== 🎰 로또 캡슐 뽑기 (LottoGacha.jsx, 어른용) ===== */}
          {activeTab === 'lotto' && <LottoGacha audio={audioEngine} />}
          {activeTab === 'phone' && <PhoneCall audio={audioEngine} />}
          {activeTab === 'birthday' && <BirthdayParty audio={audioEngine} />}
          {/* ===== 🍳 요리 놀이: 동물 친구 식당 (KitchenGame.jsx) ===== */}
          {activeTab === 'kitchen' && <KitchenGame audio={audioEngine} speak={speakNaturalKorean} />}

          {/* ===== 🏥 병원 놀이: 아기·어린이·동물 친구 치료하기 (HospitalGame.jsx) ===== */}
          {activeTab === 'hospital' && <HospitalGame audio={audioEngine} speak={speakNaturalKorean} />}
          {activeTab === 'bath' && <BathGame audio={audioEngine} speak={speakNaturalKorean} animals={REAL_ANIMALS} />}
          {activeTab === 'adventure' && <AdventureGame audio={audioEngine} speak={speakNaturalKorean} songs={LOCAL_NURSERY_SONGS} playSong={playSelectedSong} stopSong={stopSongPlayer} nowSong={isSongPlaying ? LOCAL_NURSERY_SONGS[currentSongIdx]?.title : null} />}
          {/* ===== 🛒 유나마트 (ShopGame.jsx) ===== */}
          {/* 한 번 열면 다른 탭에 가도 닫지 않고 숨겨 두어, 손님과 계산이 그대로 이어진다 */}
          {(shopOpened.current || activeTab === 'shop') && <div style={{ display: activeTab === 'shop' ? 'contents' : 'none' }}><ShopGame active={activeTab === 'shop'} audio={audioEngine} speak={speakNaturalKorean} /></div>}
          {/* ===== 🚗 우리 동네 군포 (TownGame.jsx) ===== */}
          {activeTab === 'town' && <TownGame audio={audioEngine} speak={speakNaturalKorean} />}
          {['find', 'count', 'compare', 'memory', 'shadow', 'color', 'hangul', 'abc'].includes(activeTab) && <LearnGames key={activeTab} game={activeTab} audio={audioEngine} speak={speakNaturalKorean} VOICE={VOICE} animals={REAL_ANIMALS} fruits={REAL_FRUITS} vehicles={REAL_VEHICLES} onSongStart={() => { audioEngine.interruptVoice(); if (songPlayerOn) stopSongPlayer(); }} />}
          {/* ===== 🏠 유나의 방 (RoomGame.jsx, 유나마트에서 번 돈을 쓴다) ===== */}
          {activeTab === 'room' && <RoomGame audio={audioEngine} speak={speakNaturalKorean} onClose={() => { audioEngine.interruptVoice(); audioEngine.playPopSound(); setActiveTab('shop'); }} />}
          {activeTab === 'radish' && <RadishGame audio={audioEngine} speak={speakNaturalKorean} />}
          {activeTab === 'dance' && <DanceGame audio={audioEngine} songs={LOCAL_NURSERY_SONGS} stopVoice={() => audioEngine.interruptVoice()} onSongStart={() => { if (songPlayerOn) stopSongPlayer(); }} />}
          {activeTab === 'story' && (
            <StoryBook
              audio={audioEngine}
              lullabyUrl={(LOCAL_NURSERY_SONGS.find(s => s.title.includes('자장가')) || {}).url}
              stopLine={() => audioEngine.interruptVoice()}
              playLine={(text, onEnd) => {
                const spoken = formatSpokenKoreanText(text);
                const url = storyClipUrl(spoken);
                // 여성 목소리 MP3 가 없으면 기기 목소리로 (넘기기는 그림책의 안전 타이머가 맡는다)
                if (url) audioEngine.playClipThen(url, onEnd, () => speakNativeKorean(spoken, { pitch: 1.1, rate: 0.85 }));
                else { audioEngine.stopVoice(); if (!audioEngine.muted) speakNativeKorean(spoken, { pitch: 1.1, rate: 0.85 }); }
              }}
            />
          )}

          {/* ===== 🌱 텃밭 가꾸기 (GardenGame.jsx, 바구니 채소는 내 목장 🧺 버튼으로) ===== */}
          {activeTab === 'garden' && (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0, overflow: 'hidden' }}>
              <GardenGame audio={audioEngine} speak={speakNaturalKorean} />
            </div>
          )}

          {/* ===== 모듈 3.6: 🚂 기차 마을 (TrainGame.jsx) ===== */}
          {activeTab === 'train' && (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0, overflow: 'hidden' }}>
              <TrainGame audio={audioEngine} speak={speakNaturalKorean} />
            </div>
          )}

          {/* ===== 모듈 4: 🧩 아기 퍼즐 맞추기 (테마마다 조각 수가 다른 직소 조각 + 원터치/드래그 안착) ===== */}
          {activeTab === 'puzzle' && (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0, overflow: 'hidden' }}>
              {/* 테마 선택 바 (동물 퍼즐, 조각 적은 순) */}
              <div style={{
                display: 'flex', gap: '8px', marginBottom: '0.8rem', overflowX: 'auto',
                padding: '8px 12px', background: 'var(--quiet)', borderRadius: '20px',
                border: '2.5px solid transparent', flexShrink: 0
              }}>
                {BABY_PUZZLES.map(p => {
                  const isSelected = puzzleTheme.id === p.id;
                  return (
                    <button
                      key={p.id}
                      onClick={() => handleSelectPuzzleTheme(p)}
                      style={{
                        padding: '8px 16px', borderRadius: '16px',
                        border: isSelected ? `3.5px solid ${p.color}` : '2px solid var(--line)',
                        background: isSelected ? p.color : '#ffffff',
                        color: isSelected ? '#ffffff' : 'var(--ink)',
                        fontWeight: 800, fontSize: '0.98rem', cursor: 'pointer',
                        display: 'flex', alignItems: 'center', gap: '6px',
                                                transform: isSelected ? 'scale(1.05)' : 'scale(1)',
                        transition: 'all 0.15s ease', whiteSpace: 'nowrap'
                      }}
                    >
                      <span>{p.icon}</span>
                      <span>{p.name} {puzzleGeo(p).pieces.length}조각</span>
                    </button>
                  );
                })}
              </div>

              {/* 종이 질감 필터 (모든 조각과 퍼즐판이 함께 쓴다) */}
              <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
                <defs>
                  <filter id="pz-paper" x="0" y="0" width="100%" height="100%">
                    <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="7" />
                    <feColorMatrix type="matrix" values="0 0 0 0 0.36  0 0 0 0 0.24  0 0 0 0 0.1  0.6 0 0 0 -0.14" />
                  </filter>
                </defs>
              </svg>

              {/* 메인 퍼즐 컨테이너 (좌측 퍼즐판 + 우측 셔플 조각 트레이) */}
              <div ref={puzzleAreaRef} style={{
                flex: 1, minHeight: 0, display: 'flex', gap: '24px',
                alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap',
                padding: '0.5rem', overflowY: 'auto'
              }}>
                {/* 퍼즐판 */}
                <div style={{ textAlign: 'center' }}>
                  <div style={{
                    display: 'inline-flex', alignItems: 'center', gap: '8px',
                    background: puzzleCompleted ? 'var(--quiet)' : 'var(--quiet)',
                    border: puzzleCompleted ? '2.5px solid #22c55e' : '2.5px solid transparent',
                    padding: '6px 16px', borderRadius: '16px', marginBottom: '10px'
                  }}>
                    <span style={{ fontSize: '1.05rem', fontWeight: 800, color: puzzleCompleted ? 'var(--leaf)' : 'var(--ink)' }}>
                      {puzzleCompleted ? '🎉 100% 완성!! 참 잘했어요!' : `🧩 맞춰진 조각: ${placedPieces.filter(Boolean).length} / ${placedPieces.length}개`}
                    </span>
                  </div>

                  {/* 두꺼운 종이판: 빈 자리는 조각 모양 홈과 흐린 밑그림으로 보여 준다 */}
                  <div
                    ref={puzzleBoardRef}
                    className={puzzleCompleted ? 'puzzle-completed-board' : ''}
                    style={{
                      width: `${puzzleBoardPx}px`, height: `${puzzleBoardPx}px`, boxSizing: 'content-box',
                      background: '#ffffff', borderRadius: '22px',
                      border: puzzleCompleted ? '7px solid #eab308' : '7px solid #e2e8f0',
                      boxShadow: '0 12px 30px rgba(0,0,0,0.18)',
                      overflow: 'hidden', position: 'relative', transition: 'border-color 0.3s ease'
                    }}
                  >
                    <svg viewBox="0 0 300 300" width={puzzleBoardPx} height={puzzleBoardPx} style={{ position: 'absolute', left: 0, top: 0, display: 'block' }}>
                      <rect width="300" height="300" fill="#ffffff" />
                      {/* 진짜 퍼즐판처럼 흰 바탕에 조각 모양 선만 (정답 그림은 보여 주지 않는다) */}
                      {puzzlePieces.map((piece, idx) => (placedPieces[idx] ? null : (
                        <path
                          key={idx} d={piece.d}
                          fill={hoverSlotIdx === idx ? 'rgba(251,191,36,0.45)' : '#ffffff'}
                          stroke="#b6bfcc" strokeWidth="2" strokeLinejoin="round"
                        />
                      )))}
                    </svg>
                    {puzzlePieces.map((piece, idx) => (placedPieces[idx] ? (
                      <PuzzlePiece
                        key={idx} theme={puzzleTheme} idx={idx} uid="board" className="puzzle-snapped"
                        style={{
                          position: 'absolute', pointerEvents: 'none',
                          left: `${piece.vb[0] * puzzleScale}px`, top: `${piece.vb[1] * puzzleScale}px`,
                          width: `${piece.vb[2] * puzzleScale}px`, height: `${piece.vb[3] * puzzleScale}px`
                        }}
                      />
                    ) : null))}
                  </div>
                </div>

                {/* 셔플된 조각 트레이 & 완성 컨트롤 (드래그 앤 드롭 지원) */}
                <div style={{
                  maxWidth: `${puzzleTrayPx}px`, width: '100%', background: '#ffffff',
                  borderRadius: '28px', border: '3.5px solid var(--line)',
                  padding: '1.2rem',
                  display: 'flex', flexDirection: 'column', alignItems: 'center'
                }}>
                  <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--ink)', margin: '0 0 8px 0' }}>
                    {puzzleCompleted ? '🌟 퍼즐 완성 축하해요!' : '👇 조각을 끌어다 같은 모양 자리에 쏙 맞춰보세요!'}
                  </h3>

                  {/* 조각 목록 (조각이 많을수록 한 줄에 더 많이) */}
                  <div style={{
                    display: 'grid', gridTemplateColumns: `repeat(${puzzleTrayCols}, 1fr)`, gap: '8px',
                    width: '100%', marginBottom: '1rem'
                  }}>
                    {trayPieces.map((quadIdx) => {
                      const isPlaced = placedPieces[quadIdx];
                      const isDragging = draggingPieceQuad === quadIdx;

                      return (
                        <button
                          key={quadIdx}
                          disabled={isPlaced}
                          onPointerDown={(e) => handleStartDragPiece(e, quadIdx)}
                          style={{
                            height: `${Math.round(Math.min(puzzleTrayPx > 640 ? 112 : 150, puzzleTrayPx * (puzzleTrayCols === 2 ? 0.34 : puzzleTrayCols === 3 ? 0.26 : 0.2)))}px`, borderRadius: '16px',
                            border: '2px dashed #c5d1df', background: isPlaced ? 'var(--quiet)' : 'var(--quiet)',
                            cursor: isPlaced ? 'not-allowed' : 'grab',
                            padding: '3px', display: 'flex', alignItems: 'center', justifyContent: 'center',
                            touchAction: 'none', userSelect: 'none'
                          }}
                        >
                          {isPlaced ? (
                            <span style={{ fontSize: '1.5rem', opacity: 0.35 }}>✅</span>
                          ) : (
                            <PuzzlePiece
                              theme={puzzleTheme} idx={quadIdx} uid="tray"
                              style={{ width: '100%', height: '100%', opacity: isDragging ? 0.2 : 1, filter: 'drop-shadow(0 3px 3px rgba(0,0,0,0.3))', pointerEvents: 'none' }}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* 액션 버튼 */}
                  <div style={{ display: 'flex', gap: '8px', width: '100%' }}>
                    <button
                      onClick={() => handleResetPuzzle(puzzleTheme)}
                      style={{
                        flex: 1, padding: '10px', borderRadius: '16px',
                        background: 'var(--quiet)', color: 'var(--ink)', border: '2px solid var(--line)',
                        fontWeight: 800, fontSize: '0.92rem', cursor: 'pointer',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px'
                      }}
                    >
                      <RotateCcw size={16} /> 다시 맞추기
                    </button>
                    <button
                      onClick={handleNextPuzzleTheme}
                      style={{
                        flex: 1, padding: '10px', borderRadius: '16px',
                        background: 'var(--plum)',
                        color: '#ffffff', border: 'none',
                        fontWeight: 800, fontSize: '0.92rem', cursor: 'pointer',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px'
                      }}
                    >
                      <Sparkles size={16} /> 다음 퍼즐
                    </button>
                  </div>
                </div>
              </div>

              {/* 🧩 드래그 중인 퍼즐 조각 (손가락을 따라다님, 퍼즐판에 놓일 크기보다 살짝 크게) */}
              {draggingPieceQuad !== null && puzzlePieces[draggingPieceQuad] && (
                <PuzzlePiece
                  theme={puzzleTheme} idx={draggingPieceQuad} uid="drag"
                  style={{
                    position: 'fixed', left: dragPiecePos.x, top: dragPiecePos.y,
                    width: `${puzzlePieces[draggingPieceQuad].vb[2] * puzzleScale}px`, height: `${puzzlePieces[draggingPieceQuad].vb[3] * puzzleScale}px`,
                    transform: 'translate(-50%, -50%) scale(1.08)',
                    filter: 'drop-shadow(0 12px 14px rgba(0,0,0,0.4))',
                    pointerEvents: 'none', zIndex: 9999
                  }}
                />
              )}
            </div>
          )}

          {/* ===== 모듈 5: 무지개 물감 & 퐁퐁 스탬프 & 따라쓰기 ===== */}
          {activeTab === 'paint' && (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0, overflow: 'hidden' }}>
              {/* 상단 툴바 */}
              <div style={{
                background: 'var(--quiet)', border: 'none', borderRadius: '24px',
                padding: '0.7rem 1.2rem', marginBottom: '0.8rem',
                display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px',
                flexShrink: 0
              }}>
                {/* 모드 선택 (물감 / 퐁퐁 스탬프 / 따라쓰기) */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <button onClick={() => { setPaintMode('brush'); setTracingMode(null); }} style={{
                    background: paintMode === 'brush' ? 'var(--sky)' : '#ffffff',
                    color: paintMode === 'brush' ? '#ffffff' : 'var(--ink)',
                    border: paintMode === 'brush' ? '3px solid transparent' : '2px solid var(--line)',
                    borderRadius: '14px', padding: '6px 14px', fontWeight: 800, cursor: 'pointer',
                    display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.9rem'
                  }}>
                    🎨 물감 그리기
                  </button>

                  <button onClick={() => { setPaintMode('stamp'); setTracingMode(null); }} style={{
                    background: paintMode === 'stamp' ? 'var(--rose)' : '#ffffff',
                    color: paintMode === 'stamp' ? '#ffffff' : 'var(--ink)',
                    border: paintMode === 'stamp' ? '3px solid transparent' : '2px solid transparent',
                    borderRadius: '14px', padding: '6px 14px', fontWeight: 800, cursor: 'pointer',
                    display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.9rem'
                  }}>
                    🐾 퐁퐁 스탬프
                  </button>

                  <button onClick={() => {
                    setPaintMode('tracing');
                    if (!tracingMode) setTracingMode(TRACING_TEMPLATES[0]);
                    setStrokes([]);
                  }} style={{
                    background: paintMode === 'tracing' ? 'var(--marigold)' : '#ffffff',
                    color: paintMode === 'tracing' ? '#ffffff' : 'var(--ink)',
                    border: paintMode === 'tracing' ? '3px solid transparent' : '2px solid var(--line)',
                    borderRadius: '14px', padding: '6px 14px', fontWeight: 800, cursor: 'pointer',
                    display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.9rem'
                  }}>
                    ✏️ 따라쓰기
                  </button>
                </div>

                {/* 우측 조작 (크기 선택 & 지우기) */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  {/* 크기 선택 */}
                  {[{ key: 'small', label: '작게', sz: 14 }, { key: 'medium', label: '보통', sz: 20 }, { key: 'large', label: '크게', sz: 28 }].map(b => (
                    <button key={b.key} onClick={() => setBrushSize(b.key)} style={{
                      background: brushSize === b.key ? 'var(--ink)' : '#ffffff',
                      color: brushSize === b.key ? '#ffffff' : 'var(--ink)',
                      border: brushSize === b.key ? '3px solid transparent' : '2px solid var(--line)',
                      borderRadius: '14px', padding: '5px 10px', fontWeight: 800, cursor: 'pointer',
                      display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.84rem'
                    }}>
                      <span style={{ width: b.sz, height: b.sz, borderRadius: '50%', background: brushSize === b.key ? '#7dd3fc' : '#94a3b8', display: 'inline-block', flexShrink: 0 }} />
                      {b.label}
                    </button>
                  ))}

                  <span style={{ width: '2px', height: '26px', background: 'var(--line)', borderRadius: '2px' }} />

                  <button onClick={() => { setStrokes([]); setStamps([]); setPaintFx(null); }} style={{
                    background: 'var(--tomato)', color: '#ffffff', border: 'none', padding: '7px 14px',
                    borderRadius: '14px', fontWeight: 800, cursor: 'pointer',
                    display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.86rem'
                  }}><Eraser size={16} /> 싹 지우기</button>
                </div>
              </div>

              {/* ✨ 움직이기: 그린 그림에 효과를 줘서 움직인다 (다시 누르면 멈춤) */}
              <div style={{
                display: 'flex', gap: '8px', marginBottom: '0.6rem', flexWrap: 'wrap', flexShrink: 0, alignItems: 'center',
                background: 'var(--quiet)', padding: '8px 14px', borderRadius: '22px', border: 'none'
              }}>
                <span style={{ fontSize: '0.88rem', fontWeight: 800, color: 'var(--ink)', marginRight: '4px' }}>✨ 움직이기:</span>
                {PAINT_FX.map(fx => {
                  const on = paintFx === fx.id;
                  return (
                    <button key={fx.id} onClick={() => togglePaintFx(fx)} style={{
                      padding: '6px 14px', borderRadius: '14px', cursor: 'pointer', fontWeight: 800, fontSize: '0.9rem',
                      display: 'flex', alignItems: 'center', gap: '6px',
                      background: on ? fx.color : '#ffffff', color: on ? '#ffffff' : 'var(--ink)',
                      border: on ? '3px solid rgba(0,0,0,0.15)' : '2px solid var(--line)',
                      boxShadow: on ? '0 4px 12px rgba(0,0,0,0.18)' : 'none'
                    }}>
                      <span style={{ fontSize: '1.3rem', lineHeight: 1 }}>{fx.icon}</span>{fx.label}
                    </button>
                  );
                })}
                {paintFx && (
                  <button onClick={() => { setPaintFx(null); audioEngine.playFreq(330, 'sine', 0.12); }} style={{
                    padding: '6px 14px', borderRadius: '14px', cursor: 'pointer', fontWeight: 800, fontSize: '0.9rem',
                    background: '#475569', color: '#ffffff', border: 'none'
                  }}>⏹ 멈추고 다시 그리기</button>
                )}
              </div>

              {/* 🐾 스탬프 선택 바 (퐁퐁 스탬프 모드일 때) */}
              {paintMode === 'stamp' && (
                <div style={{
                  display: 'flex', gap: '8px', marginBottom: '0.6rem', flexWrap: 'wrap',
                  flexShrink: 0, alignItems: 'center', background: 'var(--quiet)', padding: '8px 14px',
                  borderRadius: '16px', border: '2px solid transparent'
                }}>
                  <span style={{ fontSize: '0.88rem', fontWeight: 800, color: 'var(--ink)', marginRight: '4px' }}>도장 선택:</span>
                  {STAMP_ITEMS.map(st => (
                    <button key={st.id} onClick={() => setSelectedStamp(st)} style={{
                      padding: '5px 12px', borderRadius: '14px',
                      background: selectedStamp.id === st.id ? 'var(--rose)' : '#ffffff',
                      border: selectedStamp.id === st.id ? '3px solid transparent' : '2px solid transparent',
                      fontSize: '1.25rem', fontWeight: 800,
                      color: selectedStamp.id === st.id ? '#ffffff' : 'var(--ink)',
                      cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px',
                      transform: selectedStamp.id === st.id ? 'scale(1.08)' : 'scale(1)',
                      transition: 'all 0.15s ease'
                    }}>
                      <span>{st.icon}</span>
                      <span style={{ fontSize: '0.82rem', fontWeight: 800 }}>{st.name}</span>
                    </button>
                  ))}
                </div>
              )}

              {/* ✏️ 따라쓰기 글자 선택 (따라쓰기 모드일 때) */}
              {paintMode === 'tracing' && tracingMode && (
                <div style={{
                  display: 'flex', gap: '6px', marginBottom: '0.6rem', flexWrap: 'wrap',
                  flexShrink: 0, alignItems: 'center', background: 'var(--quiet)', padding: '8px 14px',
                  borderRadius: '16px', border: '2px solid transparent'
                }}>
                  <span style={{ fontSize: '0.88rem', fontWeight: 800, color: 'var(--ink)', marginRight: '4px' }}>숫자 선택:</span>
                  {TRACING_TEMPLATES.map(t => (
                    <button key={t.id} onClick={() => { setTracingMode(t); setStrokes([]); }} style={{
                      width: '40px', height: '40px', borderRadius: '12px',
                      background: tracingMode.id === t.id ? '#fbbf24' : '#ffffff',
                      border: tracingMode.id === t.id ? '3px solid transparent' : '2px solid var(--line)',
                      fontSize: '1.2rem', fontWeight: 800,
                      color: tracingMode.id === t.id ? '#78350f' : '#92400e',
                      cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center'
                    }}>{t.label}</button>
                  ))}
                </div>
              )}

              {/* 캔버스 (flex: 1로 남은 공간 전부 사용, 연필 stroke & 스탬프 드로잉) */}
              <div
                onPointerDown={handlePointerDown}
                onPointerMove={paintMode !== 'stamp' ? handlePointerMove : undefined}
                onPointerUp={handlePointerUp}
                onPointerLeave={handlePointerUp}
                onPointerCancel={handlePointerUp}
                style={{
                  width: '100%', flex: 1, minHeight: 0, background: '#ffffff', borderRadius: '24px',
                  border: paintMode === 'stamp' ? '3px dashed #c5d1df' : '3px dashed #c5d1df',
                  boxShadow: 'inset 0 2px 10px rgba(30,43,74,0.05)',
                  position: 'relative', overflow: 'hidden',
                  cursor: paintMode === 'stamp' ? 'pointer' : 'crosshair',
                  touchAction: 'none'
                }}
              >
                {/* 따라쓰기 가이드 실선 (배경) */}
                {paintMode === 'tracing' && tracingMode && (
                  <svg viewBox={tracingMode.viewBox} style={{
                    position: 'absolute', inset: '8%', width: '84%', height: '84%',
                    pointerEvents: 'none', opacity: 0.35
                  }}>
                    {tracingMode.paths.map((d, i) => (
                      <path key={i} d={d} fill="none" stroke="#94a3b8" strokeWidth="12"
                        strokeLinecap="round" strokeLinejoin="round" />
                    ))}
                  </svg>
                )}

                {/* ✨ 움직이기 효과 (켜져 있으면 원래 그림 대신 이 캔버스가 그린다) */}
                {paintFx && (
                  <PaintMotion key={paintFx} effect={paintFx} strokes={strokes} stamps={stamps} audio={audioEngine} onDone={() => setPaintFx(null)} />
                )}

                {/* 찍힌 스탬프들 */}
                {!paintFx && stamps.map(st => (
                  <div
                    key={st.id}
                    className="stamp-pop"
                    style={{
                      position: 'absolute',
                      left: st.x,
                      top: st.y,
                      transform: `translate(-50%, -50%) rotate(${st.rotation || 0}deg)`,
                      fontSize: `${st.size}px`,
                      lineHeight: 1,
                      pointerEvents: 'none',
                      zIndex: 3,
                      userSelect: 'none'
                    }}
                  >
                    {st.icon}
                  </div>
                ))}

                {/* 사용자가 그린 연필 브러시 스트로크 선 (SVG Vector Lines) */}
                <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 2, visibility: paintFx ? 'hidden' : 'visible' }}>
                  {strokes.map(s => {
                    if (!s.points || s.points.length === 0) return null;
                    const d = s.points.length === 1
                      ? `M ${s.points[0].x} ${s.points[0].y} L ${s.points[0].x + 0.1} ${s.points[0].y + 0.1}`
                      : s.points.reduce((acc, p, idx) => acc + (idx === 0 ? `M ${p.x} ${p.y}` : ` L ${p.x} ${p.y}`), '');

                    return (
                      <path
                        key={s.id}
                        d={d}
                        fill="none"
                        stroke={s.color}
                        strokeWidth={s.width}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        style={{ opacity: 0.9 }}
                      />
                    );
                  })}
                </svg>

                {strokes.length === 0 && stamps.length === 0 && paintMode === 'brush' && (
                  <div style={{
                    position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column',
                    alignItems: 'center', justifyContent: 'center', color: '#94a3b8', pointerEvents: 'none'
                  }}>
                    <Sparkles size={56} style={{ color: '#38bdf8', marginBottom: '12px' }} />
                    <p style={{ fontSize: '1.4rem', fontWeight: 800 }}>화면에 연필처럼 쓱쓱 자유롭게 그려보세요!</p>
                  </div>
                )}
                {strokes.length === 0 && stamps.length === 0 && paintMode === 'stamp' && (
                  <div style={{
                    position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column',
                    alignItems: 'center', justifyContent: 'center', color: '#f472b6', pointerEvents: 'none'
                  }}>
                    <span style={{ fontSize: '3rem', marginBottom: '8px' }}>🐾</span>
                    <p style={{ fontSize: '1.35rem', fontWeight: 800 }}>화면을 콕콕 터치하여 귀여운 도장을 퐁퐁 찍어보세요!</p>
                  </div>
                )}
                {strokes.length === 0 && paintMode === 'tracing' && tracingMode && (
                  <div style={{
                    position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column',
                    alignItems: 'center', justifyContent: 'center', color: 'var(--ink)', pointerEvents: 'none'
                  }}>
                    <p style={{ fontSize: '1.3rem', fontWeight: 800, opacity: 0.6 }}>✏️ 점선을 따라 연필처럼 쓱쓱 그려보세요!</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ===== 모듈 4: 🎵 한국 동요 MP3 플레이어 ===== */}
          {activeTab === 'song' && (
            <div style={{ textAlign: 'center', padding: '0.5rem 0' }}>
              <div style={{
                background: 'var(--quiet)', border: '2.5px solid transparent', borderRadius: '20px',
                padding: '0.6rem 1.4rem', display: 'inline-flex', alignItems: 'center', gap: '16px', marginBottom: '1rem',
                fontSize: '1.05rem', fontWeight: 800, color: 'var(--ink)', flexWrap: 'wrap', justifyContent: 'center'
              }}>
                <span>유나와 함께 들어요! 총 {LOCAL_NURSERY_SONGS.length}곡의 신나는 동요</span>

                {/* 연속 / 셔플 자동 재생 토글 */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <button onClick={() => setIsAutoPlayNext(!isAutoPlayNext)} style={{
                    background: isAutoPlayNext ? 'var(--leaf)' : '#ffffff',
                    color: isAutoPlayNext ? '#ffffff' : 'var(--ink)',
                    border: isAutoPlayNext ? '2px solid transparent' : '2px solid var(--line)',
                    borderRadius: '14px', padding: '5px 12px', fontWeight: 800, cursor: 'pointer',
                    fontSize: '0.85rem'
                  }}>
                    🔂 연속 재생 {isAutoPlayNext ? 'ON' : 'OFF'}
                  </button>
                  <button onClick={() => setIsShuffle(!isShuffle)} style={{
                    background: isShuffle ? 'var(--plum)' : '#ffffff',
                    color: isShuffle ? '#ffffff' : 'var(--ink)',
                    border: isShuffle ? '2px solid transparent' : '2px solid var(--line)',
                    borderRadius: '14px', padding: '5px 12px', fontWeight: 800, cursor: 'pointer',
                    fontSize: '0.85rem'
                  }}>
                    🔀 셔플 {isShuffle ? 'ON' : 'OFF'}
                  </button>
                </div>
              </div>

              {/* 가로 슬림 콤팩트 MP3 플레이어 컨트롤러 */}
              <div style={{
                maxWidth: '780px', margin: '0 auto 1rem auto', background: '#ffffff',
                borderRadius: '24px', border: '4px solid var(--ink)', padding: '1rem 1.6rem',
                display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px'
              }}>
                <div style={{ textAlign: 'left', display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <div style={{ fontSize: '2.8rem', lineHeight: 1 }}>
                    {isSongPlaying ? '🎵💃🎶' : '📻'}
                  </div>
                  <div>
                    <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--ink)', margin: 0 }}>
                      {LOCAL_NURSERY_SONGS[currentSongIdx]?.title || '동요 선택'}
                    </h2>
                    <p style={{ color: 'var(--ink-2)', fontSize: '0.88rem', fontWeight: 700, margin: '2px 0 0 0' }}>
                      {currentSongIdx + 1} / {LOCAL_NURSERY_SONGS.length} 곡 {isShuffle ? '(셔플 모드)' : ''}
                    </p>
                  </div>
                </div>

                {/* 컨트롤 버튼 */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <button onClick={handlePrevSong} style={{
                    background: 'var(--quiet)', color: 'var(--ink)', border: 'none', borderRadius: '18px',
                    padding: '10px 16px', fontSize: '0.98rem', fontWeight: 800, cursor: 'pointer',
                    display: 'flex', alignItems: 'center', gap: '6px'
                  }}><SkipBack size={20} /> 이전곡</button>

                  <button onClick={togglePlaySong} style={{
                    background: isSongPlaying ? 'var(--ink)' : 'var(--leaf)', color: '#ffffff', border: 'none',
                    borderRadius: '22px', padding: '12px 28px', fontSize: '1.15rem', fontWeight: 800,
                    cursor: 'pointer', 
                    display: 'flex', alignItems: 'center', gap: '8px'
                  }}>
                    {isSongPlaying ? <Pause size={24} /> : <Play size={24} />}
                    {isSongPlaying ? '일시정지' : '노래 시작'}
                  </button>

                  <button onClick={handleNextSong} style={{
                    background: 'var(--quiet)', color: 'var(--ink)', border: 'none', borderRadius: '18px',
                    padding: '10px 16px', fontSize: '0.98rem', fontWeight: 800, cursor: 'pointer',
                    display: 'flex', alignItems: 'center', gap: '6px'
                  }}>다음곡 <SkipForward size={20} /></button>
                </div>
              </div>

              {/* 85곡 동요 목록 넓은 그리드 (maxHeight 600px로 대폭 확장) */}
              <div style={{
                display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
                gap: '0.8rem', maxWidth: '1060px', margin: '0 auto', maxHeight: '600px', overflowY: 'auto',
                padding: '14px', background: '#f8fafc', borderRadius: '24px', border: '2px solid var(--line)'
              }}>
                {LOCAL_NURSERY_SONGS.map((song, idx) => (
                  <div key={song.id} onClick={() => playSelectedSong(idx)} style={{
                    background: currentSongIdx === idx ? 'var(--quiet)' : '#ffffff',
                    border: currentSongIdx === idx ? '3px solid var(--leaf)' : '2px solid var(--line)',
                    borderRadius: '18px', padding: '12px 14px', cursor: 'pointer',
                    textAlign: 'left', display: 'flex', alignItems: 'center', gap: '10px',
                    
                  }}>
                    <span style={{
                      background: currentSongIdx === idx ? 'var(--leaf)' : 'var(--quiet)',
                      color: currentSongIdx === idx ? '#ffffff' : '#64748b',
                      borderRadius: '50%', width: '28px', height: '28px', display: 'flex',
                      alignItems: 'center', justifyContent: 'center', fontSize: '0.85rem', fontWeight: 800,
                      flexShrink: 0
                    }}>{idx + 1}</span>
                    <span style={{
                      fontSize: '0.98rem', fontWeight: 800,
                      color: currentSongIdx === idx ? 'var(--leaf)' : 'var(--ink)',
                      whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'
                    }}>{song.title}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>

      {/* ===== 동물 & 과일 관찰 대형 팝업 모달 ===== */}
      {selectedRealItem && (
        <div onClick={closeItemModal} style={{
          position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center',
          justifyContent: 'center', zIndex: 999, padding: '1.5rem', cursor: 'pointer'
        }}>
          <div onClick={e => e.stopPropagation()} style={{
            background: '#ffffff', borderRadius: '36px', maxWidth: '620px', width: '100%',
            overflow: 'hidden', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.35)',
            border: `6px solid ${selectedRealItem.color}`, position: 'relative', cursor: 'default'
          }}>
            <button onClick={closeItemModal} style={{
              position: 'absolute', top: '16px', right: '16px', background: 'rgba(0,0,0,0.6)',
              color: '#ffffff', border: 'none', borderRadius: '50%', width: '44px', height: '44px',
              display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', zIndex: 10
            }}><X size={26} /></button>

            <div style={{
              width: '100%', height: '360px', overflow: 'hidden', background: '#f1f5f9',
              padding: selectedRealItem.objectFit === 'contain' ? '16px' : '0'
            }}>
              <img src={selectedRealItem.img} alt={selectedRealItem.name} style={{
                width: '100%', height: '100%',
                objectFit: selectedRealItem.objectFit || 'cover',
                objectPosition: selectedRealItem.fitPos || 'center center'
              }} />
            </div>

            <div style={{ padding: '2rem', textAlign: 'center', background: selectedRealItem.bg }}>
              <h2 style={{ fontSize: '2.2rem', fontWeight: 900, color: '#0f172a', margin: '0 0 8px 0' }}>
                {selectedRealItem.icon ? `${selectedRealItem.icon} ` : ''}{selectedRealItem.name}
              </h2>
              {selectedRealItem.detail && (
                <p style={{ margin: '0 0 16px 0', fontSize: '1.05rem', color: '#475569', fontWeight: 800 }}>
                  {selectedRealItem.detail}
                </p>
              )}
              <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
                {selectedRealItem.soundUrl && (
                  <button onClick={() => audioEngine.playItemSound(selectedRealItem)} style={{
                    background: selectedRealItem.color, color: '#ffffff', border: 'none',
                    padding: '14px 24px', borderRadius: '22px', fontSize: '1.2rem', fontWeight: 900,
                    cursor: 'pointer', boxShadow: '0 8px 20px rgba(0,0,0,0.18)',
                    display: 'inline-flex', alignItems: 'center', gap: '10px'
                  }}>
                    <Volume2 size={24} /> 소리 다시 듣기 🔊
                  </button>
                )}
                <button onClick={() => speakNaturalKorean(selectedRealItem.soundText ? VOICE.itemSound(selectedRealItem) : VOICE.tasty(selectedRealItem))} style={{
                  background: 'var(--ink)', color: '#ffffff', border: 'none',
                  padding: '14px 24px', borderRadius: '22px', fontSize: '1.2rem', fontWeight: 900,
                  cursor: 'pointer', boxShadow: '0 8px 20px rgba(99,102,241,0.25)',
                  display: 'inline-flex', alignItems: 'center', gap: '10px'
                }}>
                  🗣️ {selectedRealItem.category === 'vehicle' ? '탈것 이름과 소리 듣기' : '다정한 구어체로 듣기'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===== 퀴즈 모달 ===== */}
      {isQuizModalOpen && quizQuestion && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.75)',
          backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center',
          justifyContent: 'center', zIndex: 1000, padding: '1.5rem'
        }}>
          <div style={{
            background: '#ffffff', borderRadius: '36px', maxWidth: '850px', width: '100%',
            padding: '2.2rem', border: quizQuestion.pool === 'vehicle' ? '6px solid var(--sky)' : '6px solid var(--tomato)',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.3)', position: 'relative'
          }}>
            <button onClick={() => { setIsQuizModalOpen(false); audioEngine.stopAllSounds(); }} style={{
              position: 'absolute', top: '20px', right: '20px', background: '#f1f5f9', color: '#475569',
              border: 'none', borderRadius: '50%', width: '44px', height: '44px',
              display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer'
            }}><X size={26} /></button>

            <div style={{
              background: 'var(--quiet)',
              border: '3.5px solid transparent',
              borderRadius: '24px', padding: '1.4rem', textAlign: 'center', marginBottom: '1.8rem'
            }}>
              <h2 style={{
                fontSize: '1.8rem', fontWeight: 900,
                color: 'var(--ink)', margin: '0 0 10px 0'
              }}>
                ❓ {attachJosa(quizQuestion.target.name, '은/는')} {quizQuestion.pool === 'vehicle' ? '어디 있을까요?' : '누구일까요?'}
              </h2>
              <button onClick={() => speakQuizQuestion(quizQuestion.target)} style={{
                background: 'var(--ink)', color: '#ffffff', border: 'none', padding: '10px 22px',
                borderRadius: '16px', fontWeight: 900, fontSize: '1.05rem', cursor: 'pointer',
                display: 'inline-flex', alignItems: 'center', gap: '8px', boxShadow: '0 4px 12px rgba(190, 18, 60, 0.25)'
              }}><Volume2 size={22} /> 🔊 음성 다시 듣기</button>
            </div>

            {quizFeedback === 'correct' && (
              <div style={{
                background: '#dcfce7', border: '3.5px solid #22c55e', borderRadius: '20px',
                padding: '1rem', textAlign: 'center', marginBottom: '1.2rem',
                fontSize: '1.4rem', fontWeight: 900, color: '#15803d'
              }}>🎉 정답이에요!! 참 잘했어요! 🌟</div>
            )}
            {quizFeedback === 'wrong' && (
              <div style={{
                background: '#fee2e2', border: '3.5px solid #ef4444', borderRadius: '20px',
                padding: '1rem', textAlign: 'center', marginBottom: '1.2rem',
                fontSize: '1.3rem', fontWeight: 900, color: '#991b1b'
              }}>😮 다시 한번 찾아볼까요? 화이팅! 💪</div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1.2rem' }}>
              {quizQuestion.options.map(opt => (
                <div key={opt.id} onClick={() => handleAnswerQuiz(opt)} style={{
                  background: '#ffffff', border: '4px solid #cbd5e1', borderRadius: '24px',
                  overflow: 'hidden', cursor: 'pointer', boxShadow: '0 8px 20px rgba(0,0,0,0.08)'
                }}>
                  <div style={{ width: '100%', height: '160px', overflow: 'hidden' }}>
                    <img src={opt.img} alt={opt.name} style={{
                      width: '100%', height: '100%', objectFit: 'cover',
                      objectPosition: opt.fitPos || 'center 20%'
                    }} />
                  </div>
                  <div style={{ padding: '0.9rem', textAlign: 'center', fontWeight: 900, fontSize: '1.15rem', color: '#1e293b' }}>
                    {opt.name}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ===== 🦁 3마리 동물 과일 먹이기 놀이 모달 (드래그 앤 드롭 지원) ===== */}
      {isFeedModalOpen && feedRound && (
        <div
          style={{
            position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.75)',
            backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center',
            justifyContent: 'center', zIndex: 1000, padding: '1rem', userSelect: 'none'
          }}
        >
          <div style={{
            background: '#fffbeb', borderRadius: '36px', maxWidth: '860px', width: '100%',
            padding: '1.8rem 1.6rem', border: '6px solid #f59e0b',
            boxShadow: '0 25px 50px -12px rgba(245, 158, 11, 0.35)', position: 'relative', textAlign: 'center'
          }}>
            <button onClick={() => { setIsFeedModalOpen(false); audioEngine.stopAllSounds(); }} style={{
              position: 'absolute', top: '18px', right: '18px', background: '#fef3c7', color: '#78350f',
              border: '2px solid #fde68a', borderRadius: '50%', width: '40px', height: '40px',
              display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', zIndex: 10
            }}><X size={24} /></button>

            {/* 상단 점수 */}
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', background: '#fef3c7', padding: '6px 18px', borderRadius: '20px', marginBottom: '0.8rem', border: '2px solid #fde68a' }}>
              <span style={{ fontSize: '1.1rem', fontWeight: 900, color: '#92400e' }}>⭐ 먹인 과일: {feedScore}개</span>
            </div>

            {/* 목표 동물 말풍선 (고화질 실사 과일 요구사항 뱃지 탑재) */}
            <div
              onClick={() => speakFeedWish(feedRound.target, feedRound.food)}
              title="콕 누르면 동물 친구가 목소리로 다시 말해요!"
              style={{
                background: '#ffffff', border: '3.5px solid #fbbf24', borderRadius: '24px',
                padding: '0.8rem 1.4rem', marginBottom: '1.2rem', boxShadow: '0 8px 24px rgba(245, 158, 11, 0.18)',
                cursor: 'pointer', position: 'relative', display: 'inline-flex', alignItems: 'center', gap: '12px', maxWidth: '90%'
              }}
            >
              {/* 실사 과일 요구사항 미니 뱃지 📸 */}
              {feedRound.food?.img && (
                <div style={{
                  width: '44px', height: '44px', borderRadius: '50%', overflow: 'hidden',
                  border: `3px solid ${feedRound.food.color || '#fbbf24'}`,
                  boxShadow: '0 4px 12px rgba(0,0,0,0.15)', flexShrink: 0, background: '#ffffff'
                }}>
                  <img
                    src={feedRound.food.img}
                    alt={feedRound.food.name}
                    style={{ width: '100%', height: '100%', objectFit: feedRound.food.objectFit || 'cover' }}
                  />
                </div>
              )}
              <p style={{ fontSize: '1.35rem', fontWeight: 900, color: '#78350f', margin: 0 }}>
                {rejectedAnimalId === feedRound.target.id
                  ? `😤 "${feedRound.target.name}: 이거 말고~!! ${feedRound.food.name} 달라고~! 😣"`
                  : rejectedAnimalId
                    ? `🙅 "${feedRound.threeAnimals.find(a => a.id === rejectedAnimalId)?.name || '나'} 말고! ${feedRound.target.name}한테 ${feedRound.food.name} 줘! 😣"`
                    : animalMoods[feedRound.target.id] === 'eating'
                      ? `😋 "${feedRound.target.name}: 아구아구... 우물우물... 냠냠!"`
                      : animalMoods[feedRound.target.id] === 'happy'
                        ? `💖 "${feedRound.target.name}: 너무 맛있다~! 최고야! 🥰"`
                        : hoverAnimalId === feedRound.target.id
                          ? `😮 "${feedRound.target.name}: 아~~ 입 벌리고 있어! 쏙 넣어줘!"`
                          : `"${feedRound.target.name}가 ${feedRound.food.name} 먹고 싶어요!"`}
              </p>
              {/* 말풍선 꼬리 */}
              <div style={{
                position: 'absolute', bottom: '-10px', left: '50%', transform: 'translateX(-50%)',
                width: 0, height: 0,
                borderLeft: '10px solid transparent', borderRight: '10px solid transparent',
                borderTop: '10px solid #fbbf24'
              }} />
              <div style={{
                position: 'absolute', bottom: '-7px', left: '50%', transform: 'translateX(-50%)',
                width: 0, height: 0,
                borderLeft: '8px solid transparent', borderRight: '8px solid transparent',
                borderTop: '8px solid #ffffff'
              }} />
            </div>

            {/* 3마리 동물 캐릭터 드롭 영역 목록 (실사 포토 뱃지 + 선명한 동물 이름표 + 고유 배경색) */}
            <div style={{
              display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '14px',
              marginBottom: '1rem', alignItems: 'stretch'
            }}>
              {feedRound.threeAnimals.map(animal => {
                const isTarget = animal.id === feedRound.target.id;
                const isOver = hoverAnimalId === animal.id;
                const mood = animalMoods[animal.id] || 'hungry';

                return (
                  <div
                    key={animal.id}
                    ref={el => { animalBoxRefs.current[animal.id] = el; }}
                    onClick={() => {
                      if (isTarget) speakFeedWish(animal, feedRound.food);
                    }}
                    style={{
                      padding: '12px 10px', borderRadius: '28px',
                      border: isOver
                        ? '4px dashed #f59e0b'
                        : '3px solid #e2e8f0',
                      background: isOver
                        ? '#fef3c7'
                        : '#ffffff',
                      boxShadow: isOver
                        ? '0 10px 26px rgba(245, 158, 11, 0.25)'
                        : '0 4px 14px rgba(0,0,0,0.05)',
                      transform: isOver ? 'scale(1.03)' : 'scale(1)',
                      transition: 'all 0.2s cubic-bezier(0.34, 1.56, 0.64, 1)',
                      display: 'flex', flexDirection: 'column', alignItems: 'center',
                      position: 'relative'
                    }}
                  >
                    {/* 상단 뱃지: 실사 사진 + 동물 이름 */}
                    <div style={{
                      display: 'flex', alignItems: 'center', gap: '8px',
                      background: '#f1f5f9',
                      color: '#334155',
                      padding: '6px 14px', borderRadius: '20px',
                      marginBottom: '8px', width: '92%', justifyContent: 'center',
                      border: '1.5px solid #e2e8f0'
                    }}>
                      {/* 실제 동물 실사 사진 미니 뱃지 📸 */}
                      {animal.photo && (
                        <img
                          src={animal.photo}
                          alt={animal.name}
                          style={{
                            width: '28px', height: '28px', borderRadius: '50%',
                            objectFit: 'cover', border: '1.5px solid #cbd5e1'
                          }}
                        />
                      )}
                      <span style={{ fontWeight: 900, fontSize: '1.05rem', letterSpacing: '-0.3px' }}>
                        {animal.name}
                      </span>
                    </div>

                    {/* SVG 애니메이션 캐릭터 (실사 과일 거절 지원) */}
                    <AnimatedAnimalCharacter
                      animal={animal}
                      mood={mood}
                      isOver={isOver}
                      rejectedFoodIcon={rejectedAnimalId === animal.id ? rejectedFood?.icon : null}
                      rejectedFoodImg={rejectedAnimalId === animal.id ? rejectedFood?.img : null}
                    />

                    {/* 하단 칭호 태그 */}
                    <div style={{ marginTop: '6px' }}>
                      <span style={{
                        fontSize: '0.86rem', fontWeight: 900,
                        color: '#64748b',
                        background: '#f8fafc',
                        padding: '3px 10px', borderRadius: '12px',
                        border: '1px solid #e2e8f0',
                        display: 'inline-block'
                      }}>
                        {animal.title || `${animal.icon} ${animal.name}`}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            <p style={{ fontSize: '1.05rem', fontWeight: 900, color: '#92400e', marginBottom: '0.8rem' }}>
              👇 원하는 과일·채소를 손가락으로 끌어다(Drag) <strong>{feedRound.target.name}</strong>에게 쏙 넣어주세요!
            </p>

            {/* 과일/채소 랜덤 5개 고화질 실사 선택 카드 (먹는 동안 PROTECT 비활성화) */}
            <div style={{
              display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '10px',
              opacity: isFeedBusyRef.current ? 0.45 : 1,
              pointerEvents: isFeedBusyRef.current ? 'none' : 'auto',
              transition: 'opacity 0.25s ease'
            }}>
              {feedRound.choices.map(food => (
                <button
                  key={food.id}
                  onPointerDown={(e) => handleStartDragFood(e, food)}
                  style={{
                    background: '#ffffff',
                    border: `3.5px solid ${food.color || '#fed7aa'}`,
                    borderRadius: '24px', padding: '10px 6px',
                    cursor: isFeedBusyRef.current ? 'not-allowed' : 'grab',
                    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px',
                    boxShadow: '0 8px 18px rgba(0,0,0,0.12)', touchAction: 'none',
                    opacity: draggingFood?.id === food.id ? 0.25 : 1,
                    userSelect: 'none', overflow: 'hidden'
                  }}
                >
                  <div style={{
                    width: '72px', height: '72px', borderRadius: '20px', overflow: 'hidden',
                    background: food.bg || '#f8fafc', border: '2px solid rgba(0,0,0,0.06)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    boxShadow: 'inset 0 2px 6px rgba(0,0,0,0.05)'
                  }}>
                    {food.img ? (
                      <img
                        src={food.img}
                        alt={food.name}
                        style={{
                          width: '100%', height: '100%',
                          objectFit: food.objectFit || 'cover',
                          objectPosition: food.fitPos || 'center center'
                        }}
                      />
                    ) : (
                      <span style={{ fontSize: '2.4rem' }}>{food.icon}</span>
                    )}
                  </div>
                  <span style={{ fontSize: '1.08rem', fontWeight: 900, color: '#1e293b' }}>{food.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* 손가락/마우스를 따라 움직이는 드래그 과일 이펙트 (고화질 실사 뱃지 📸) */}
          {draggingFood && (
            <div style={{
              position: 'fixed', left: dragPos.x, top: dragPos.y,
              transform: 'translate(-50%, -50%) scale(1.15)',
              zIndex: 2000, pointerEvents: 'none',
              width: '84px', height: '84px', borderRadius: '50%',
              overflow: 'hidden', border: `4px solid ${draggingFood.color || '#ffffff'}`,
              boxShadow: '0 14px 32px rgba(0,0,0,0.42)', background: '#ffffff',
              display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}>
              {draggingFood.img ? (
                <img
                  src={draggingFood.img}
                  alt={draggingFood.name}
                  style={{
                    width: '100%', height: '100%',
                    objectFit: draggingFood.objectFit || 'cover',
                    objectPosition: draggingFood.fitPos || 'center center'
                  }}
                />
              ) : (
                <span style={{ fontSize: '3.2rem' }}>{draggingFood.icon}</span>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
