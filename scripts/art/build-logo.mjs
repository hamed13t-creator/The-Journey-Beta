/**
 * Draws the logo of The Journey (chosen by Ak on 2026-12-23) and writes every file that uses it into public/icons/:
 * logo-mark.svg (the keyhole picture), logo-title.svg (the name, with the lighthouse J), favicon.svg and the app icons.
 *
 * What it shows: the hero and the dog stand on the open book (knowledge), in front of the light and the sea
 * (experience), seen through a keyhole (the mystery). The six signs are the six enigmas; only the navigator's star is lit.
 *
 * The letters of the title come from the font Reggae One (SIL Open Font License), turned into shapes.
 *
 * Run: node scripts/art/build-logo.mjs   (needs Playwright, as the e2e tests do)
 */
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const OUT = new URL('../../public/icons/', import.meta.url).pathname;

const K = '#0e1a21', INK = `stroke="${K}" stroke-linejoin="round" stroke-linecap="round"`;
const M = { coat:'#2f6f7a', coatD:'#1e4c57', hair:'#22323c', hairL:'#4d7480', scarf:'#c4553a', scarfD:'#8f3a2a', bag:'#d09a55', bagD:'#a3713a', trouser:'#2a3b4a', trouserD:'#1b2833', boot:'#7a4b2f', skin:'#e9b98f', fur:'#dca05c', furD:'#b57a3e', white:'#fff8e6', rim:'#ffe9b0' };
const hero = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})" ${INK} stroke-width="6">
<path d="M-16 -232C-54 -256 -78 -224 -112 -244C-136 -258 -150 -290 -190 -286C-172 -272 -164 -240 -132 -224C-92 -204 -56 -228 -14 -216Z" fill="${M.scarf}"/>
<path d="M-16 -222C-50 -222 -70 -190 -108 -200C-126 -205 -138 -218 -160 -212C-146 -188 -112 -172 -80 -178C-48 -186 -36 -206 -12 -210Z" fill="${M.scarfD}"/>
<path d="M-30 -140H0L-8 -66L-16 -20H-48L-46 -68Z" fill="${M.trouser}"/><path d="M0 -140H30L42 -66L48 -20H16L10 -66Z" fill="${M.trouser}"/>
<path d="M-50 -32H-14L-13 -8C-13 0 -18 3 -26 3H-56C-62 -6 -56 -14 -49 -18Z" fill="${M.boot}"/><path d="M14 -32H50L50 -18C58 -14 62 -5 56 3H24C16 3 13 -1 13 -8Z" fill="${M.boot}"/>
<path d="M34 -216C54 -210 60 -186 62 -168L68 -134L50 -128L42 -160Z" fill="${M.coat}"/><path d="M52 -132C58 -138 68 -136 70 -128C72 -118 66 -111 58 -112C51 -114 49 -124 52 -132Z" fill="${M.skin}"/>
<path d="M-34 -216C-54 -208 -60 -186 -64 -164L-74 -134L-56 -126L-42 -158Z" fill="${M.coatD}"/>
<path d="M-36 -220C-12 -232 14 -232 36 -220C42 -190 44 -160 46 -114L20 -104L4 -112L-22 -96L-44 -104L-78 -84C-66 -112 -50 -140 -44 -168C-42 -186 -40 -204 -36 -220Z" fill="${M.coat}"/>
<path d="M-40 -168C-46 -140 -60 -112 -72 -92L-44 -108L-24 -100L-20 -150Z" fill="${M.coatD}" stroke="none"/><path d="M4 -112L8 -146M-22 -98L-18 -142" fill="none" stroke-width="4"/>
<path d="M-30 -204C-30 -210 -26 -213 -20 -213H22C28 -213 32 -210 32 -204L34 -158C34 -150 29 -146 22 -146H-20C-28 -146 -32 -150 -32 -158Z" fill="${M.bag}"/><path d="M-32 -180H33L34 -158C34 -150 29 -146 22 -146H-20C-28 -146 -32 -150 -32 -158Z" fill="${M.bagD}" stroke="none"/><path d="M-31 -186C-10 -174 14 -174 33 -186M1 -178V-164" fill="none" stroke-width="5"/>
<rect x="-40" y="-226" width="82" height="21" rx="10" fill="${M.white}"/><path d="M-20 -226V-205M22 -226V-205" stroke-width="5"/>
<path d="M-24 -240C-8 -230 12 -230 28 -240L30 -224C12 -214 -10 -214 -26 -224Z" fill="${M.scarf}"/>
<path d="M22 -262C32 -268 40 -260 36 -250C32 -242 24 -242 20 -246Z" fill="${M.skin}"/>
<path d="M20 -236C30 -240 30 -250 28 -258C36 -260 44 -268 48 -278C42 -276 38 -278 36 -280C44 -288 46 -300 44 -310C36 -302 30 -302 26 -302C28 -312 22 -324 12 -330C12 -320 8 -314 2 -312C-6 -322 -20 -328 -34 -324C-26 -318 -24 -312 -26 -306C-40 -310 -56 -306 -66 -296C-54 -296 -46 -292 -44 -284C-58 -282 -68 -272 -72 -260C-60 -266 -50 -264 -44 -260C-52 -252 -54 -242 -50 -230C-44 -240 -36 -242 -30 -242C-30 -234 -26 -228 -20 -224C-18 -232 -12 -236 -8 -236C-4 -230 2 -226 8 -224C8 -232 14 -234 20 -236Z" fill="${M.hair}"/>
<path d="M-38 -282C-28 -292 -14 -292 -6 -284L2 -294L8 -282L20 -292C22 -282 18 -274 12 -270L4 -278L-4 -268L-12 -280L-22 -270L-26 -280Z" fill="${M.hairL}" stroke="none"/>
<g fill="none" stroke="${M.rim}" stroke-width="5"><path d="M35 -297C36 -291 33 -285 29 -281M31 -268C28 -265 26 -262 24 -261M40 -208C48 -200 52 -184 54 -168L58 -146M38 -214C41 -196 41 -170 42 -128"/></g></g>`;
const dog = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})" ${INK} stroke-width="6">
<path d="M-34 -14C-66 -12 -78 -36 -66 -54C-54 -70 -34 -58 -42 -44" fill="none" stroke-width="30"/><path d="M-34 -14C-66 -12 -78 -36 -66 -54C-54 -70 -34 -58 -42 -44" fill="none" stroke="${M.fur}" stroke-width="18"/><path d="M-66 -54C-54 -70 -34 -58 -42 -44" fill="none" stroke="${M.white}" stroke-width="9"/>
<path d="M36 3H16L16 -22C12 -8 8 -2 4 3H-34C-50 1 -52 -14 -49 -28C-44 -52 -28 -62 -20 -72L-26 -80L-16 -84C-16 -98 -10 -108 0 -112L-2 -136C10 -130 16 -122 20 -114C32 -114 40 -108 44 -100L62 -94C66 -84 58 -76 46 -75L36 -74L42 -66L34 -62C38 -52 36 -42 34 -34Z" fill="${M.fur}"/>
<path d="M34 -64C24 -66 14 -62 10 -52C12 -36 16 -24 20 -12L20 0H33L31 -36C34 -44 36 -54 34 -64ZM60 -92C48 -96 36 -92 30 -84C34 -76 48 -76 56 -79C61 -83 62 -88 60 -92Z" fill="${M.white}" stroke="none"/>
<path d="M-44 -26C-40 -46 -28 -56 -18 -64C-20 -44 -24 -20 -14 -2H-34C-46 -4 -47 -14 -44 -26Z" fill="${M.furD}" stroke="none"/><path d="M-20 -30C-8 -36 4 -24 4 3" fill="none" stroke-width="5"/>
<path d="M-18 -74C-4 -64 20 -62 36 -72" fill="none" stroke="${K}" stroke-width="15"/><path d="M-18 -74C-4 -64 20 -62 36 -72" fill="none" stroke="${M.scarf}" stroke-width="7"/>
<path d="M27 -100C30 -103 34 -103 36 -100" fill="none" stroke-width="5"/><circle cx="61" cy="-93" r="5" fill="${K}" stroke="none"/><path d="M6 -112L5 -124" stroke-width="4"/></g>`;
const page = (x, y, r, s) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})" ${INK} stroke-width="5"><path d="M-20 -24C-8 -30 8 -16 20 -24L24 22C10 30 -8 16 -18 24Z" fill="${M.white}"/><path d="M-11 -10C-4 -13 4 -6 12 -9M-10 3C-3 0 5 7 13 4" fill="none" stroke="#cdb588" stroke-width="4"/></g>`;
const LX = 262, LY = 118;
const rays = (() => { let d = ''; for (let i = 0; i < 46; i++) { const a = i * Math.PI * 2 / 46 + Math.sin(i * 7.3) * .05, w = .012 + .022 * Math.abs(Math.sin(i * 3.7)), r = 48 + 42 * Math.abs(Math.sin(i * 5.1)); const pt = (t, q) => `${(LX + Math.cos(t) * q).toFixed(1)} ${(LY + Math.sin(t) * q).toFixed(1)}`; d += `M${pt(a, r)}L${pt(a - w, 420)}L${pt(a + w, 420)}Z`; } return d; })();
const tone = (() => { let d = ''; for (let r = 0; r < 38; r++) for (let q = 0; q < 38; q++) { const x = q * 14 + (r % 2) * 7, y = r * 14, k = Math.hypot(x - 256, y - 250); const z = Math.min(5.2, (k - 210) / 32); if (z > .7) d += `M${(x - z).toFixed(1)} ${y}a${z.toFixed(1)} ${z.toFixed(1)} 0 1 0 ${(z * 2).toFixed(1)} 0a${z.toFixed(1)} ${z.toFixed(1)} 0 1 0 ${(-z * 2).toFixed(1)} 0`; } return d; })();
const hole = 'M198 312A136 136 0 1 1 314 312L364 448H148Z';
const signs = (() => { const g = [`<path d="M-9 20L-6 -10H6L9 20M-11 -10H11M-6 -10V-20H6V-10"/>`, `<path d="M-20 -8q10 -10 20 0t20 0M-20 9q10 -10 20 0t20 0"/>`, `<path d="M0 20V-6M0 2C-16 0 -18 -12 -17 -20C-6 -19 0 -12 0 -2M0 10C14 8 17 -2 16 -9C6 -8 0 -2 0 6"/>`, `<path d="M8 -19A20 20 0 1 0 17 12A16 16 0 0 1 8 -19Z"/>`, `<path d="M-21 17L-4 -18L6 0L11 -7L21 17Z"/>`, `<path d="M0 -21V21M-18 -10.500L18 10.500M-18 10.500L18 -10.500"/>`];
 return g.map((d, i) => { const [x, y] = [[54,92],[46,196],[52,372],[458,92],[466,196],[458,330]].at(i), c = i === 5 ? '#f0bd62' : '#5b8f99'; return `<g transform="translate(${x} ${y}) scale(1.150)" fill="none" stroke-linecap="round" stroke-linejoin="round"><g stroke="${K}" stroke-width="13">${d}</g><g stroke="${c}" stroke-width="5.500">${d}</g></g>`; }).join(''); })();

/** The picture itself, without the background. */
const mark = `<defs><clipPath id="ma"><path d="${hole}"/></clipPath><clipPath id="mb"><rect width="512" height="430"/></clipPath></defs>
<g clip-path="url(#mb)" stroke-linejoin="round"><path d="${hole}" fill="${K}" stroke="${K}" stroke-width="50"/><path d="${hole}" fill="${K}" stroke="#e9b660" stroke-width="38"/><path d="${hole}" fill="${K}" stroke="${K}" stroke-width="28"/></g>
<g clip-path="url(#ma)"><rect width="512" height="512" fill="#e79a55"/><circle cx="${LX}" cy="${LY}" r="150" fill="#f2bd6d"/><circle cx="${LX}" cy="${LY}" r="98" fill="#f9dc96"/><path d="${rays}" fill="#fff3cf"/><circle cx="${LX}" cy="${LY}" r="50" fill="#fffaf0"/>
<path d="M100 262V206C108 190 128 188 136 200C142 182 168 182 174 200C190 196 200 210 194 224C206 226 210 240 204 262Z" fill="${M.white}" ${INK} stroke-width="5"/><path d="M104 258V236C124 226 136 242 150 234C164 226 180 236 198 250L200 258Z" fill="#f3cf95"/>
<path d="M330 262C322 244 332 230 346 232C344 212 368 204 378 218C388 206 404 210 408 224V262Z" fill="${M.white}" ${INK} stroke-width="5"/><path d="M336 258C340 244 358 246 366 240C380 232 392 244 404 240V258Z" fill="#f3cf95"/>
<path d="M60 254H452V500H60Z" fill="#2f7480" ${INK} stroke-width="5"/><path d="M228 256H300L424 500H88Z" fill="#f9dc96"/><path d="M250 268H284L278 273H256ZM236 288H300L290 294H248ZM252 312H318L306 319H266Z" fill="#fffaf0"/><path d="M322 266H372L362 272H312ZM346 288H396L384 294H334ZM140 268H184L176 274H150ZM128 292H166L158 298H138Z" fill="#8cc0c0"/>
<path d="M176 256C194 236 212 236 224 226C240 216 284 214 300 226C314 234 330 240 344 256Z" fill="#24434a" ${INK} stroke-width="5"/>
<path d="M246 226L251 138H273L279 226Z" fill="${M.white}" ${INK} stroke-width="5"/><path d="M249.300 162H274.500L276 186H248ZM247 206H277.400L278.500 224H246.200Z" fill="${M.scarf}"/><path d="M266 140H271L276.500 224H268Z" fill="${K}" opacity=".28"/><path d="M242 130H282V139H242Z" fill="${K}" ${INK} stroke-width="4"/><rect x="251" y="107" width="22" height="22" fill="#fff" ${INK} stroke-width="4"/><path d="M247 107C249 94 256 88 262 85C268 88 275 94 277 107Z" fill="${M.scarf}" ${INK} stroke-width="5"/>
</g>
<g ${INK} stroke-width="7"><path d="M74 406L92 462C150 446 214 450 256 484C298 450 362 446 420 462L438 406L256 442Z" fill="${M.scarf}"/><path d="M256 430C224 396 150 390 84 402L100 450C152 438 218 444 256 472Z" fill="${M.white}"/><path d="M256 430C288 396 362 390 428 402L412 450C360 438 294 444 256 472Z" fill="#f3dfb4"/></g>
<g fill="none" stroke="#cdb588" stroke-width="4" stroke-linecap="round"><path d="M112 418C132 414 152 414 170 417M116 432C134 428 150 428 164 430M400 418C382 414 372 414 362 415M396 432C378 428 364 428 350 430"/></g>
<path d="M256 430C240 412 214 402 182 398L196 424C222 428 242 438 256 452C270 438 290 428 316 424L330 398C298 402 272 412 256 430Z" fill="#ffe9b0" opacity=".85"/>
${page(420,378,24,.78)}${page(394,300,-22,.6)}${page(92,330,-18,.66)}
${dog(318,440,.72)}${hero(214,440,.7)}`;
const back = `<rect width="512" height="512" fill="#1f4e5a"/><path d="${tone}" fill="#14323c"/>`;

/** The J: a lighthouse on top, a wave below, a small boat inside. */
const J = `<g stroke="${K}" stroke-width="22" stroke-linejoin="round" stroke-linecap="round"><path d="M306 168H378L386 336A158 158 0 0 1 228 494A158 158 0 0 1 70 336C70 278 104 240 166 236C138 248 124 266 130 288C136 304 150 312 150 336A78 78 0 0 0 306 336Z" fill="#fff8e6"/><path d="M294 150H390V170H294Z" fill="${K}"/><path d="M314 98H370V150H314Z" fill="#ffe08a"/><path d="M300 98C304 66 326 50 342 42C358 50 380 66 384 98Z" fill="#c4553a"/></g><path d="M304 208H380L382 250H303Z" fill="#c4553a"/><path d="M306 292H384L386 334H306Z" fill="#c4553a"/><path d="M150 336a78 78 0 0 0 156 0Z" fill="#2f7480"/><path d="M184 322H272C266 346 254 354 238 354H216C200 354 190 344 184 322Z" fill="#c4553a"/><path d="M228 314V226C258 246 274 280 276 314Z" fill="#fff8e6" stroke="${K}" stroke-width="7"/><path d="M104 372C122 424 166 456 226 458" fill="none" stroke="#8cc0c0" stroke-width="12" stroke-linecap="round"/>`;
const OURNEY = 'M251.6 164.3Q251.6 174.2 247.6 182.2Q243.5 190.2 236.9 195.9Q230.3 201.7 222.7 204.7Q215 207.8 207.8 207.8Q200.6 207.8 192.9 204.7Q185.3 201.7 178.6 195.9Q171.9 190.2 167.8 182.2Q163.7 174.2 163.7 164.3Q163.7 154.4 167.8 146.3Q171.9 138.2 178.6 132.4Q185.3 126.7 192.9 123.6Q200.6 120.5 207.8 120.5Q215 120.5 222.7 123.6Q230.3 126.7 236.9 132.4Q243.5 138.2 247.6 146.3Q251.6 154.4 251.6 164.3ZM212.3 197Q220.2 197 224.4 191.2Q228.6 185.4 228.6 170.3Q228.6 156.8 224.5 148.2Q220.4 139.7 214.6 135.7Q208.7 131.8 203.3 131.8Q198.1 131.8 194.3 134.2Q190.6 136.6 188.6 142.3Q186.7 148.1 186.7 158.3Q186.7 167.4 189.1 174.6Q191.6 181.8 195.5 186.9Q199.4 191.9 203.8 194.4Q208.2 197 212.3 197ZM356.1 194Q349.7 200 344 204Q338.3 207.9 333.9 207.9Q330.2 207.9 327.7 204.3Q325.2 200.6 324.5 191.6Q321.5 196.2 316.4 199.9Q311.3 203.6 305.5 205.7Q299.6 207.8 294.4 207.8Q285.2 207.8 280.1 204.5Q275 201.2 272.8 194.8Q270.5 188.4 269.8 178.8L265.9 122.5H291.5L289.1 177.7V179.4Q289.1 186.1 291.9 189.1Q294.7 192.1 301.9 192.1Q306.1 192.1 312.2 189.8Q318.4 187.6 323.9 182.3L319.9 122.5H345.4L343.2 180.1V184.1Q343.2 189.5 344.2 191.8Q345.2 194.2 348.8 194.2Q350 194.2 351.7 193.9Q353.4 193.6 355.6 193.1ZM373.9 206 368.4 122.5H394.9L394.4 137.3Q397.9 132.8 402.8 129Q407.8 125.2 413.5 122.8Q419.3 120.5 425.1 120.5V142.6Q422.1 140.9 418.5 140.1Q414.8 139.2 410.9 139.2Q406.2 139.2 401.8 140.4Q397.2 141.5 394.2 143.6L392.3 206ZM494.4 206 492.1 154.6Q491.6 144.7 489.4 141.4Q487.2 138.2 482.6 138.2Q479 138.2 472.6 140.1Q466.1 141.9 459.9 145.8L457.1 206H438.6L434.8 122.5H461L460.2 138.4Q464.9 133.1 471 129.1Q477.1 125 483.6 122.8Q490.2 120.5 496.2 120.5Q507.5 120.5 511.6 126.6Q515.6 132.7 515.6 144.2Q515.6 145.2 515.5 146.2Q515.5 147.2 515.5 148.4L513 206ZM612.2 207.9Q589.1 207.9 573.7 205.8Q558.2 203.8 549.2 198.9Q540.2 194.2 536.3 186.4Q532.4 178.6 532.4 167.3Q532.4 152.8 537.8 142.2Q543.2 131.8 552 126.1Q560.8 120.5 570.5 120.5Q578.3 120.5 586.2 122.9Q594.2 125.3 601.1 130.7Q608 136.1 612.4 144.9Q616.7 153.7 617.3 166.4L553.6 173.6Q554.9 181.8 561.1 187.6Q567.4 193.4 580 197.8Q592.6 202.1 612.8 206.2ZM592.2 154.1Q591.5 148.2 588.8 143Q586.1 137.8 581.9 134.5Q577.7 131.3 572.6 131.3Q566.6 131.3 562.2 134.2Q557.9 137 555.5 145Q553.1 153.1 553.1 168.5Q553.1 169.2 553.1 169.9Q553.1 170.6 553.2 171.3ZM640 229.6 661.3 194.9 624.2 127 650.3 120.5 669.5 181.4 706.3 121.1H708.4L665.2 240.3Z';
const THE = 'M193.6 84 191.9 42.8 179 44.4V35L217.4 38.6V39.4L203.3 41.3L201.6 84ZM245.6 84 244.7 62.7Q244.5 58.6 243.6 57.3Q242.7 56 240.7 56Q239.2 56 236.4 56.8Q233.6 57.6 231 59.3L230.2 84H222.6L221 35.6H231.8L231.1 56.5Q233.1 54.2 235.6 52.4Q238.1 50.6 241 49.7Q243.8 48.7 246.4 48.7Q251 48.7 252.7 51.2Q254.4 53.7 254.4 58.5Q254.4 58.9 254.4 59.3Q254.3 59.7 254.3 60.2L253.3 84ZM294.3 84.8Q284.8 84.8 278.4 83.9Q272 83.1 268.3 81.1Q264.6 79.1 262.9 75.9Q261.3 72.7 261.3 68Q261.3 62 263.6 57.6Q265.8 53.3 269.4 51Q273 48.7 277.1 48.7Q280.3 48.7 283.6 49.7Q286.9 50.6 289.7 52.9Q292.6 55.1 294.4 58.7Q296.2 62.4 296.4 67.6L270.1 70.6Q270.6 74 273.2 76.4Q275.8 78.8 281 80.6Q286.2 82.4 294.6 84.1ZM286.1 62.5Q285.8 60.1 284.6 58Q283.5 55.8 281.8 54.5Q280.1 53.1 277.9 53.1Q275.5 53.1 273.7 54.3Q271.9 55.5 270.9 58.8Q269.9 62.1 269.9 68.5Q269.9 68.8 269.9 69.1Q269.9 69.4 269.9 69.7Z';
const ink = (d, fill, w) => `<path d="${d}" transform="translate(5 7)" fill="${K}" stroke="${K}" stroke-width="${w}" stroke-linejoin="round"/><path d="${d}" fill="${fill}" stroke="${K}" stroke-width="${w}" stroke-linejoin="round" paint-order="stroke"/>`;
const title = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 740 262"><g transform="skewX(-6) translate(26 0)">${ink(OURNEY, '#fff8e6', 14)}${ink(THE, '#f0bd62', 11)}<g transform="translate(-20 4) scale(.424)">${J}</g></g></svg>`;

/** Very small sizes: only the keyhole and the light. */
const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#1f4e5a"/><path d="M23 39A18 18 0 1 1 41 39L47 57H17Z" fill="#f9dc96" stroke="${K}" stroke-width="5" stroke-linejoin="round"/><path d="M28 46L30 24H34L36 46Z" fill="#c4553a" stroke="${K}" stroke-width="2.5" stroke-linejoin="round"/><path d="M27 23C27 17 30 14 32 13C34 14 37 17 37 23Z" fill="${K}"/></svg>`;

const svg = (inner, box = '0 0 512 512') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}">${inner}</svg>`;
const full = svg(back + signs + mark);
// Android cuts a maskable icon to a circle or a rounded square, so everything important stays in the middle.
const maskable = svg(`${back}<g transform="translate(256 256) scale(.8) translate(-256 -256)">${signs}${mark}</g>`);
writeFileSync(OUT + 'logo-mark.svg', svg(mark, '48 20 416 472'));
writeFileSync(OUT + 'logo-title.svg', title);
writeFileSync(OUT + 'favicon.svg', favicon);

const browser = await chromium.launch();
for (const [name, size, art] of [['icon-192', 192, full], ['icon-512', 512, full], ['apple-touch-icon', 180, full], ['icon-maskable-512', 512, maskable]]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<style>*{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${art}`);
  await page.screenshot({ path: `${OUT}${name}.png` });
  await page.close();
}
await browser.close();
