// 🔤 배움터 ABC 의 영어 음성 (원어민 아이 목소리 en-US-AnaNeural) → public/voice-en/<글자>.mp3 · <글자>_w.mp3
//  글자만: "A!" / 글자 + 단어: "A! Apple!" (Edge 서버는 say-as · break 태그를 받지 않고 끊긴다)
//  실행: ..\node-portable\node-v20.15.0-win-x64\node.exe scripts/generate-abc-voices.mjs  (시스템 Node 18 은 실패함)
//  색 이름 c_<id>.mp3 ("Red!") · 숫자 n_<수>.mp3 ("One!") 도 같이 만든다 (EN_COLORS · EN_NUMBERS)
//  ABC_WORDS(src/abcData.js)를 바꾸면 다시 실행. 이미 있는 파일은 건너뛰니 바꾼 글자 파일은 지우고 실행할 것
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import { ABC_WORDS, EN_COLORS, EN_NUMBERS } from '../src/abcData.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'public', 'voice-en');
const VOICE_NAME = 'en-US-AnaNeural';

async function synth(ssml) {
  const tts = new MsEdgeTTS();
  try {
    await tts.setMetadata(VOICE_NAME, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
    const { audioStream } = await tts.toStream(ssml, { rate: '-10%' });
    const chunks = [];
    for await (const c of audioStream) chunks.push(c);
    return Buffer.concat(chunks);
  } finally { tts.close(); }
}
fs.mkdirSync(outDir, { recursive: true });
const jobs = [];
ABC_WORDS.forEach(({ L, word }) => {
  jobs.push([`${L.toLowerCase()}.mp3`, `${L}!`]);
  jobs.push([`${L.toLowerCase()}_w.mp3`, `${L}! ${word}!`]);
});
EN_COLORS.forEach(({ id, en }) => jobs.push([`c_${id}.mp3`, `${en}!`]));
EN_NUMBERS.forEach((en, n) => { if (n) jobs.push([`n_${n}.mp3`, `${en}!`]); });
let fail = 0;
for (const [file, ssml] of jobs) {
  const p = path.join(outDir, file);
  if (fs.existsSync(p)) continue;
  let buf = null;
  for (let a = 0; a < 4 && !buf; a++) { try { const b = await Promise.race([synth(ssml), new Promise((_, rj) => setTimeout(() => rj(new Error('timeout')), 20000))]); if (b.length > 1000) buf = b; } catch { await new Promise(r => setTimeout(r, 3000 * (a + 1))); } }
  if (buf) fs.writeFileSync(p, buf); else { fail++; console.log('✗', file); }
}
console.log(`완료: ${jobs.length}개 중 실패 ${fail}개`);
if (fail) process.exitCode = 1;
