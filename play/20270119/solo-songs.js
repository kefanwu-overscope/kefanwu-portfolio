// The five solos of the rhythm game: every note with its string and fret, and what the band plays under them. Data and a small reader of it; no sound
// here (solo-band.js), no rules (solo-core.js). What each arrangement takes from the old work and what is ours: tools/studio-play-20270119/solo-music.md.
// Four composers dead for more than a century, taken from the composition; the blues is our own. Nothing here comes from anybody's recording or cover.
//
// THE SOLO is written in bars ( | ), pitches as they sound (a4 = 440 Hz, open strings e2 a2 d3 g3 b3 e4), one after the other:
//   :4 :8 :16 :4. :8t   from here on quarters, eighths, sixteenths, dotted, triplets (:6 :12 are the long and the short step of a shuffle)
//   -  a rest     ,  a new phrase begins     x4  four times     ( ... )x3  the whole group three times     =1-4+12  bars 1 to 4 again, 12 semitones up
//   g5+e5+c5   struck together     h p  hammered on, pulled off     /  the finger slides there     ^2  bent up two semitones
//   ~  shaken     *  accent     !6  how hard from here on, 0 to 9     .5  only this share of each note sounds ( . all of it)     @9  the hand near fret 9
// The string and the fret are found by finger(): the way over the neck that costs a hand least.
// THE CHORDS: one bar between two | , as many as there are words. THE BAND: [bars, drums, bass, guitar, pad], names from PATTERNS, one for each bar, over and over.

const OPEN = [40, 45, 50, 55, 59, 64], TONE = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };

/* ---------- the songs ---------- */

// B minor, 4/4. The theme and its answer in F sharp as Grieg has them, an octave higher each time, then the two groups against each other; faster all the way.
const MOUNTAIN = {
  key: 'mountain', name: 'In the Hall of the Mountain King', composer: 'Edvard Grieg', words: 'Creeps in on tiptoe, ends at a run.', level: 1, keyName: 'B minor', beats: 4,
  tempo: [[0, 112], [32, 118], [64, 146], [96, 186], [128, 226], [152, 226]], ring: 2.6, voice: 'low',
  sections: [['On tiptoe', 8], ['Closer', 8], ['They have seen you', 8], ['Run', 8], ['Out', 6]],
  solo: `!5 .5 , :8 b2 c#3 d3 e3 f#3 d3 :4 f#3 | :8 e#3 c#3 :4 e#3 :8 e3 c3 :4 e3 | :8 b2 c#3 d3 e3 f#3 d3 f#3 b3 | a3 f#3 d3 f#3 :4 a3 -
    | , :8 f#3 g#3 a#3 b3 c#4 a#3 :4 c#4 | :8 d4 a#3 :4 d4 :8 c#4 a#3 :4 c#4 | :8 f#3 g#3 a#3 b3 c#4 a#3 :4 c#4 | :8 d4 a#3 :4 d4 c#4 -
    | !6 .6 =1-8+12 | !7 .8 =1-8+24
    | !8 .9 =1-1+24 | =2-2+12 | =3-3+24 | =4-4+12 | =5-5+24 | =6-6+12 | =7-7+24 | =8-8+12
    | !9 , :4 f#5+d5+b4* - f#5+d5+b4* - | . , :8 b3 c#4 d4 e4 f#4 g4 a#4 b4 | .8 , :4 b5+f#5+d5* - b5+f#5+d5* - | . , :8 b4 c#5 d5 e5 f#5 g5 a#5 b5
    | .8 , :4 b5+f#5+d5* b5+f#5+d5 b5+f#5+d5* - | . , :1 f#4+d4+b3+f#3+b2*~`,
  chords: `Bm | Bm | Bm | D | F# | F# | F# | F# | Bm | C#/B C/B | Bm | D | F# | F# | F# | F# | =9-16 | =9-16 | Bm | F#7 | Bm | F#7 | Bm | Bm`,
  parts: [
    [4, 'tick', 'pizz', 'none', 'none'], [4, 'tick tick tick rise', 'pizz', 'none', 'off2'],
    [8, 'light light light fill8', 'pizz', 'off', 'off3'],
    [8, 'march march march fill', 'eighth', 'chop', 'off4'],
    [8, 'crash drive drive build', 'eighth', 'chop', 'hold5'],
    [6, 'gaps drive gaps build three end', 'gaps eighth gaps eighth three one', 'gaps none gaps none three whole', 'gaps5 hold4 gaps5 hold4 three5 hold5'],
  ],
};

// A, 4/4, shuffle: every beat a long and a short step. Twelve bars twice and one to end on. All of it our own.
const BLUES = {
  key: 'blues', name: 'Late Shift Shuffle', composer: 'Our own', words: 'Twelve bars twice: say something, then answer it.', level: 2, keyName: 'A', beats: 4,
  tempo: [[0, 104], [92, 104], [96, 92], [100, 84]], ring: 2.6, voice: 'mid',
  sections: [['First twelve', 12], ['Second twelve', 11], ['Last word', 2]],
  solo: `!7 , :4 - :6 e4 :12 g4 :4 a4~ :6 c5^1 :12 a4 | :6 g4 :12 e4 :2 /f#4~ :4 - | , :4 - :6 a4 :12 c5 :4 e5~ :6 c5^1 :12 a4 | :6 g4 :12 pe4 :2 /a4~ :4 -
    | !7 , :6 a4 :12 c5 :6 d5 :12 f#5 :4 e5 :6 d5 :12 pc5 | :6 a4 :12 f#4 :2 d4~ :4 - | , :12 e4 hg4 a4 c5 a4 g4 :6 a4 :12 pg4 :4 e4~ | :6 g4^2 :12 e4 :2 /a4~ :4 -
    | , :6 b4 :12 d5 :4 e5~ :6 g#5* :12 e5 :6 d5 :12 b4 | , :6 a4 :12 c5 :4 d5~ :6 f#5* :12 d5 :6 c5 :12 a4 | , :12 a4 e4 g4 a4 e4 f#4 a4 e4 f4 :4 e4~ | :6 e4 :12 g#4 :4 b4~ :12 - c5 hc#5 e5 d5 b4
    | !8 , @12 :2 g5^2*~ :6 e5 :12 g5 :6 e5 :12 c5 | @ :4 d5 :6 f#5 :12 d5 :2 /a5~ | , :12 a5 pg5 e5 g5 pe5 d5 e5 pd5 c5 d5 pc5 a4 | :6 c5^1 :12 a4 :6 g4 :12 e4 :2 /a4~
    | !9 , :6 a5+f#5* :12 a5+f#5 :6 a5+f#5 :12 g5+e5 :2 f#5+d5~ | , !8 :12 c5 d5 f#5 a5 f#5 d5 c5 a4 f#4 :4 d4~ | , @12 :6 e5 :12 g5^2 :6 e5 :12 g5^2 :6 e5 :12 c5 :4 a4 | @ :12 a4 c5 hc#5 e5 g5 a5 :2 /c6^1~
    | !9 , :4 b5*~ :6 g#5 :12 e5 :12 d5 b4 g#4 :6 e4 :12 g#4 | , :4 a5*~ :6 f#5 :12 d5 :12 c5 a4 f#4 :6 d4 :12 e4 | !8 , :12 a4 e4 g4 a4 e4 f#4 a4 e4 f4 :4 e4~
    | , :12 e4 g4 hg#4 b4 d5 b4 :6 c5^1 :12 a4 :4 g#4+d4* | :1 e4+c#4+g3+e3+a2*~`,
  chords: 'A7 | D7 | A7 | A7 | D7 | D7 | A7 | A7 | E7 | D7 | A7 | E7 | =1-10 | A7 | E7 | A7',
  parts: [
    [12, 'shuffle shuffle shuffle shufflefill', 'walk', 'boogie', 'hold2'],
    [11, 'shufflecrash shuffle2 shuffle2 shufflefill', 'walk', 'boogie', 'hold4'],
    [2, 'shufflestop end', 'walk one', 'boogie whole', 'hold4 hold5'],
  ],
};

// C sharp minor, 4/4. Bars 1 to 10, 15 to 22 and 29 of the movement, 13 and 14 before the stop, then its end (196 to 200): right hand note for note, left hand to the bass.
const MOONLIGHT = {
  key: 'moonlight', name: 'Moonlight Sonata, third movement', composer: 'Ludwig van Beethoven', words: 'A storm of broken chords, and one song in the middle of it.', level: 3, keyName: 'C sharp minor', beats: 4,
  tempo: [[0, 136], [44, 136], [46, 104], [48, 100], [48, 136], [70, 136], [72, 126], [104, 126], [108, 136], [130, 136], [133, 104], [136, 96]], ring: 2.8, voice: 'high',
  sections: [['Storm', 8], ['Before the gate', 4], ['Storm again', 6], ['Song', 9], ['Last wave', 7]],
  solo: `!7 , :16 - g#2 c#3 e3 g#3 c#3 e3 g#3 c#4 e3 g#3 c#4 e4 g#3 c#4 e4 | !8 g#4 c#4 e4 g#4 c#5 e4 g#4 c#5 e5 g#4 c#5 e5 !9 :8 g#5+e5+c#5+g#4* g#5+e5+c#5+g#4*
    | !7 , :16 - g#2 b#2 d#3 g#3 b#2 d#3 g#3 b#3 d#3 g#3 b#3 d#4 g#3 b#3 d#4 | !8 g#4 b#3 d#4 g#4 b#4 d#4 g#4 b#4 d#5 g#4 b#4 d#5 !9 :8 g#5+d#5+b#4+g#4* g#5+d#5+b#4+g#4*
    | !7 , :16 - c#3 e#3 g#3 c#4 e#3 g#3 c#4 e#4 g#3 c#4 e#4 g#4 c#4 e#4 g#4 | !8 c#5 e#4 g#4 c#5 e#5 g#4 c#5 e#5 g#5 c#5 e#5 g#5 !9 :8 c#6+g#5+e#5* c#6+g#5+e#5*
    | !7 , :16 - c#3 f#3 a3 c#4 c#4 f#4 a4 c#5 c#5 f#5 a5 !9 :8 c#6+f#5+c#5* c#6+f#5+c#5* | !8 , :16 - c#3 e3 g3 c#4 c#4 e4 g4 c#5 c#5 e5 g5 !9 :8 c#6+g5+c#5* c#6+g5+c#5*
    | !9 , :8 b#5+g#5* !8 :16 g#4 g#5 g#4 g#5 a#4 g#5 b#4* g#5 c#5 g#5 d#5 g#5 b#4 g#5 | d#5* g#5 c#5 g#5 f#5* g#5 e5 g#5 d#5* g#5 c#5 g#5 b#4 g#5 a4 g5 | , (g#4* g#5 a4 g5)x4 | !9 :4 g#5+g#4* :2. g#3~
    | !7 =1-1 | !8 :16 g#4 c#4 e4 g#4 c#5 e4 g#4 c#5 e5 e5 g#5 c#6 !9 :8 c#6+g#5+e5* c#6+g#5+e5* | !7 , :16 - e3 g3 c#4 e4 g3 c#4 e4 g4 c#4 e4 g4 c#5 e4 g4 c#5 | !8 e5 g4 c#5 e5 g5 c#5 e5 g5 c#6 e5 g5 c#6 !9 :8 c#6+g5+e5* c#6+g5+e5*
    | !7 , :16 - d#3 a#3 c#4 d#4 a#3 c#4 d#4 a#4 c#4 d#4 a#4 c#5 d#4 a#4 c#5 | !8 d#5* a#4 c#5 d#5 a#5* c#5 d#5 a#5 c#6* a#5 d#5 c#5 a#5 d#5 c#5 a#4
    | !7 , :4 b4~ :2 /d#5~ :8. b4 :16 g#4 | :4 g#4~ :4. g4~ :8 g4 :8. d#5 :16 g4 | :4 a#4~ :4. g#4~ :8 g#4 :8. d#5 :16 g#4 | :4 b4~ :4. a#4~ :8 a#4 :8. d#5 :16 a#4
    | !8 , :8 b4+b3 :4 d#5+d#4* d#5+d#4 :8 d#5+d#4 b4+b3 g#4+g#3 | g#4+g#3 :4 g4+g3* g4+g3 :8 g4+g3 d#5+d#4 g4+g3 | a#4+a#3 :4 g#4+g#3* g#4+g#3 :8 g#4+g#3 d#5+d#4 g#4+g#3 | b4+b3 :4 a#4+a#3* a#4+a#3 :8 a#4+a#3 d#5+d#4 a#4+a#3
    | !9 , :2 b#4+b#3~ c#5+c#4~
    | !7 =1-2 | !9 , :16 e4 c#5 :4. g#5*~ :16 f#4 b#4 :4. g#5*~ | , :16 g#5* e4 g#4 c#5 e5 g#4 c#5 e5 g#5 c#5 e5 g#5 c#6 e5 g#5 c#6 | g#5* c#6 g#5 e5 c#6* g#5 e5 c#5 g#5* e5 c#5 g#4 e5* c#5 g#4 e4 | c#5* g#4 e4 c#4 g#4* e4 c#4 g#3 e4* c#4 g#3 e3 c#4* g#3 e3 g#3
    | , :4 c#3* - :2 c#5+g#4+e4+c#4+g#3+c#3*~`,
  chords: `C#m | C#m | G#/B# | G#/B# | C#7/B | C#7/B | F#m/A | A7 | G#7 | G#7 C#m/G# G#7 G#7 | G#7 | G# | C#m | C#m | A#o | A#o | D#7/G | D#7/G | G#m | D#7/A# | G#m/B | D#7/G | G#m | D#7/A# | G#m/B | D#7/G | G#7/F# C#m/E
    | C#m | C#m | C#m G#7/C# | C#m | C#m | C#m | C#m`,
  parts: [
    [6, 'storm stormhit', 'broken brokenhit', 'none lasttwo', 'hold2 lasttwo6'],
    [2, 'stormhit', 'brokenhit', 'lasttwo', 'lasttwo6'],
    [4, 'storm storm build stop', 'eighth eighth eighth one', 'chug chug chug whole', 'hold3 hold4 hold5 hold3'],
    [6, 'storm stormhit storm stormhit drive build', 'broken brokenhit broken brokenhit eighth eighth', 'none lasttwo none lasttwo chug chug', 'hold2 lasttwo6 hold2 lasttwo6 hold4 hold5'],
    [9, 'soft soft soft soft soft soft soft soft build', 'halfs', 'picked', 'hold4 hold4 hold4 hold4 hold5 hold5 hold5 hold5 hold6'],
    [7, 'storm stormhit gaps drive drive build lastone', 'broken brokenhit gaps eighth eighth eighth gaps', 'none lasttwo gaps chug chug chug lastone', 'hold2 lasttwo6 hold5 hold4 hold5 hold5 lastone6'],
  ],
};

// G minor, 3/4, after the first violin and the solo violin: bars 1 to 4, 6 to 17, 29, 30, 32 to 35, 37 to 40, 55 to 64, 93 to 100, and the last bars. Each bar is Vivaldi's own.
const SUMMER = {
  key: 'summer', name: 'Summer, the storm', composer: 'Antonio Vivaldi', words: 'Hail on one note, then everything comes down.', level: 4, keyName: 'G minor', beats: 3,
  tempo: [[0, 140], [142, 140], [147, 112], [150, 90]], ring: 2.8, voice: 'high',
  sections: [['Hail', 8], ['It comes down', 8], ['Up again', 10], ['Alone in the rain', 10], ['Thunder', 8], ['The last gust', 6]],
  solo: `!7 , :16 g4* g3x11 | f4* g3x11 | !8 eb4* g3x11 | d4* g3x7 :8 g3 - | !7 , :16 d5* d4x11 | c5* d4x11 | !8 bb4* d4x11 | a4* d4x7 :8 d4 -
    | , :16 - d5 c5 bb4 a4 g4 f#4 e4 d4 c4 bb3 a3 | g3*x12 | , g3* g5 f5 eb5 d5 c5 bb4 a4 g4 f4 eb4 d4 | c4*x12 | , c4* bb5 a5 g5 f5 eb5 d5 c5 bb4 a4 g4 f4 | eb4*x12 | , eb4* d6 c6 bb5 a5 g5 f#5 e5 d5 c5 bb4 a4 | g4*x12
    | , (bb5* g5 d5 bb4)x3 | (d5* bb4 g4 d4)x3 | , !7 (g4 b4)x6 | (g4 c5)x6 | !8 (g4 c#5)x6 | (a4 d5)x6 | (a4 c#5)x6 | , d5* d4 e4 f4 g4 a4 b4 c#5 d5 a4 b4 c#5 | !9 d5* e5 f5 g5 a5 d5 e5 f5 g5 a5 b5 c#6 | :4 d6*~ - -
    | !8 , :8 d4* d4 d4 d5 f5 a5 | bb5* d4 d4 d5 g5 bb5 | bb5* e4 e4 e5 g5 bb5 | a5* f4 f4 c5 f5 a5 | a5* d4 d4 d5 f5 a5 | g5* eb4 eb4 bb4 eb5 g5 | g5* c4 c4 c5 eb5 g5 | g5* d4 d4 b4 d5 g5 | f5* d4 d4 b4 d5 f5 | , :16 eb5* eb4 f4 g4 ab4 b4 c5 d5 :8 eb5~ -
    | !7 , :16 f#4*x12 | (d5* f4x3)x3 | !8 e4*x12 | (c5* eb4x3)x3 | , d4*x4 f#4* d4x3 a4* d4x3 | bb4* d4x3 c5* d4x3 d5* d4x3 | !9 eb5* d4x3 f#5* d4x3 g5* d4x3 | a5* d4x3 bb5* d4x3 c6* d4x3
    | , (g5* d5 bb4 g4)x3 | f#4*x12 | , g4*x4 bb4*x4 d5*x4 | g5*x4 bb5*x4 g5*x4 | d5*x4 bb4*x4 g4*x4 | , :2. g4+d4+bb3+g3+d3+g2*~`,
  chords: `Gm | Gm7 | Eb/G | Gm | D | D7 | Gm/D | D | D7 | Gm | Gm | Cm | Cm | Eb | Eb | Gm | Gm | Gm | G7 | Cm | A7 | Dm | A7 | Dm | Dm | Dm
    | Dm | Gm | C7 | F | Dm/Bb | Eb | Cm/Ab | G/B | G7 | Cm | D/F# | Dm/F | C/E | Cm/Eb | D7 | D7 | D7 | D7 | Gm | D/F# | Gm | Gm | Gm | Gm`,
  parts: [
    [8, 'hail hail hail roll3', 'beat3', 'chug3', 'hold3 hold3 hold4 hold4'],
    [8, 'fall3 drive3 fall3 drive3 fall3 drive3 fall3 roll3', 'eighth3', 'chug3', 'hold4'],
    [9, 'fall3 drive3 rain3 rain3 drive3 drive3 drive3 roll3 build3', 'eighth3', 'chug3', 'hold3 hold3 hold3 hold3 hold4 hold4 hold4 hold5 hold5'], [1, 'end3', 'stop3', 'stop3', 'stop5'],
    [10, 'rain3 rain3 rain3 rain3 rain3 rain3 drive3 drive3 drive3 roll3', 'fall3', 'none none none none none none chug3', 'hold3'],
    [8, 'fall3 drive3 drive3 drive3 drive3 drive3 roll3 build3', 'eighth3', 'chug3', 'hold4 hold4 hold4 hold4 hold5'],
    [6, 'fall3 drive3 drive3 drive3 build3 end3', 'eighth3 eighth3 eighth3 eighth3 eighth3 one3', 'chug3 chug3 chug3 chug3 chug3 whole', 'hold5 hold5 hold5 hold5 hold5 hold6'],
  ],
};

// A minor, 2/4. Paganini's theme with its repeat, his variations 1 (the high bars an octave lower), 2 (without its grace notes) and 3 (octaves), and the end in A major.
const CAPRICE = {
  key: 'caprice', name: 'Caprice No. 24', composer: 'Niccolò Paganini', words: 'One small theme, three ways to make it harder.', level: 5, keyName: 'A minor', beats: 2,
  tempo: [[0, 126], [80, 126], [82, 104], [102, 104], [104, 94], [116, 94], [118, 84], [120, 80]], ring: 2.8, voice: 'high',
  sections: [['Theme', 16], ['Broken chords', 12], ['Slurs', 12], ['Octaves', 12], ['Finale', 8]],
  solo: `!7 , :8 a4* :16 - a4 a4 c5 b4 a4 | :8 e5* :16 - e4 e4 g#4 f#4 e4 | :8 a4* :16 - a4 a4 c5 b4 a4 | :4 e5*~ :8 e4 - | !8 =1-4
    | , :8 /a5*~ :16 - a5 a5 bb5 a5 g5 | :8 f5* :16 - d5 d5 f5 e5 d5 | , :8 /g5*~ :16 - g5 g5 a5 g5 f5 | :8 e5* :16 - c5 c5 e5 d5 c5 | , :8 f5* :16 - b4 b4 d5 c5 b4 | :8 e5* :16 - a4 a4 c5 b4 a4 | , :8 f4* :16 - d#5 e4* e5 d5 b4 | :4 a4*~ :8 a3 -
    | !7 , :8t e5* c5 a4 e4 c4 a3 | b4* g#4 e4 b3 g#3 e3 | e5* c5 a4 e4 c4 a3 | :4 e5*~ :8 e4 - | , :8t a5* e5 c#5 a4 e4 c#4 | a3* d4 f4 a4 d5 f5 | g5* d5 b4 g4 d4 b3 | g3* c4 e4 g4 c5 e5 | , b5* g#5 f5 d5 b4 g#4 | a5* e5 c5 a4 e4 c4 | , b4* d5 f5 e4* e5 g#4 | :4 a4*~ :8 a3 -
    | !8 , :16 a4* pg#4 ha4 pg#4 a4* b4 c5 d5 | e5* pd#5 he5 pd#5 e5* d5 c5 b4 | a4* pg#4 ha4 pg#4 a4* b4 c5 d5 | e5* pd#5 he5 pd#5 :8 e5* e4 | , :16 a5* pg#5 ha5 pg#5 a5* g5 f5 e5 | d5* pc#5 hd5 pc#5 d5* e5 f5 d5 | g5* pf#5 hg5 pf#5 g5* f5 e5 d5 | c5* pb4 hc5 pb4 c5* d5 e5 c5
    | , f5* pe5 hf5 pe5 f5* d5 c5 b4 | e5* pd#5 he5 pd#5 e5* c5 b4 a4 | , b4* pa#4 hb4 pa#4 b4* f5 e5 g#4 | a4* pg#4 ha4 pg#4 :8 a4* -
    | !8 , :4. c5+c4*~ :8 a4+a3 | g#4+g#3 b4+b3 :4 e5+e4~ | , :4. c5+c4*~ :8 a4+a3 | b4+b3 d#5+d#4 f5+f4* e5+e4 | , :4. a5+a4*~ :8 c#5+c#4 | d5+d4 e5+e4 f5+f4 f#5+f#4 | :4. g5+g4*~ :8 b4+b3 | c5+c4 d5+d4 d#5+d#4 e5+e4
    | , :4. f5+f4*~ :8 b4+b3 | :4. e5+e4*~ :8 a4+a3 | , b4+b3 f5+f4* e5+e4 g#4+g#3 | :4 b4+b3~ :8 a4+a3* -
    | !8 , :16t a3* c4 e4 a4 c5 e5 a5* e5 c5 a4 e4 c4 | a3* c#4 e4 a4 c#5 e5 a5* e5 c#5 a4 e4 c#4 | d4* f4 a4 d5 f5 a5 :16 d6* a5 f5 d5 | g#4* b4 d5 f5 g#5* f5 d5 b4
    | !9 , :16t a3* c#4 e4 a4 c#5 e5 a5* e5 c#5 a4 e4 c#4 | a3* c#4 e4 a4 c#5 e5 a5* c#6 a5 e5 c#5 a4 | , a5* hb5 pa5 b5* pa5 hb5 a5* hb5 pa5 - - - | :2 a4+e4+c#4+a3+e3+a2*~`,
  chords: `Am | E7 | Am | E | =1-4 | A7 | Dm | G7 | C | Bo | Am | F7 E7 | Am | =1-4 | A7 | Dm | G7 | C | G#o | Am | Bo E7 | Am | =1-4 | A7 | Dm | G7 | C | Bo | Am | E7 | Am | =1-4 | A7 | Dm | G7 | C | Bo | Am | Bo E7 | Am
    | Am | A7 | Dm | G#o | A | A | A | A`,
  parts: [
    [16, 'trot trot trot trot trot trot trot trot2', 'oompah', 'after', 'none none none none none none none none hold2'],
    [12, 'trot2', 'oompah', 'after', 'hold2'],
    [12, 'drive2 drive2 drive2 roll2', 'eighth2', 'chug2', 'hold3'],
    [12, 'slow2 slow2 slow2 slow2 slow2 slow2 slow2 slow2 slow2 slow2 slow2 roll2', 'one', 'picked2', 'hold5'],
    [8, 'crash2 drive2 drive2 roll2 crash2 drive2 build2 end2', 'eighth2 eighth2 eighth2 eighth2 eighth2 eighth2 eighth2 one', 'chug2 chug2 chug2 chug2 chug2 chug2 none whole', 'hold5'],
  ],
};

const SOURCES = [MOUNTAIN, BLUES, MOONLIGHT, SUMMER, CAPRICE];

/* ---------- what the band's patterns are ---------- */

// A pattern is spread evenly over the bar, as many steps as letters. 1 to 9 are strengths, a dot goes on or is silent.
// Drums, one lane a word: k kick, s snare, r rim, h hat, o open hat, y ride, c crash, t m f toms from high to low.
// Bass: 1 the bass note, p its partner in the chord (above), 3 5 6 7 8 steps of the chord, L a semitone under the next bass note.
// Guitar: R a chord that rings, C one cut short, m palm on the strings, a b the shuffle's fifth and sixth, 1 2 3 4 one tone of the chord from below.
// Pad: H held for the chord, S short; the digit is its strength.
export const PATTERNS = {
  drums: {
    none: '', tick: 'h3...3...3...3...', rise: 'h3...3...3.3.3.3. f............4567 k............5...',
    light: 'k7.......6....... r....5.......5... h4...3...4...3...', fill8: 'k7.......6....... r....5........... h4...3...4....... s........4.4.5.67 f..............78',
    march: 'k9.......8....... s....7.......7..3 h5...4...5...4...', fill: 'k9.......8....... s....8.....567... h6.4.6.4.6....... t............8... m.............78. f...............9',
    drive: 'k9...5.5.8...5.5. s....9.......9..3 h6.5.6.5.6.5.6.5.', crash: 'k9.....5.8....... s....8.......8... h..4.6.4.6.4.6.4. c8...............', build: 'k9...9...9...9... s5.5.5.5.66677889 h6...6...6...6...',
    gaps: 'k9.......9....... s9.......9....... c7.......6.......', three: 'k9...9...9....... s9...9...9....... c7.......7.......', end: 'k9............... c9............... f9...............', lastone: 'k9.......9....... s9............... c........9....... f9.......9.......',
    storm: 'k8.......7....... h5.3.5.3.5.3.5.3. s...............3', stormhit: 'k7...........9.9. s............9.9. c............8... h5.3.5.3.5.3.....', stop: 'k9............... c6............... h........3...3...',
    soft: 'k6...........4... r........5....... y4.2.3.2.4.2.3.2.',
    shuffle: 'k8.....7..... s...7.....7.. h6..4.36..4.3', shufflefill: 'k8.....7..... s...7..567... h6..4.36..... t.........78. f...........9',
    shufflecrash: 'k9.....8..... s...8.....8.. h...5.46..5.4 c7...........', shuffle2: 'k9.....8....5 s...8.2...8.2 y6..5.46..5.4', shufflestop: 'k9.....8..8.. s...8.....8.. h6..5.46..... c.........7..',
    hail: 'k9..... h6.4.5.4.5.4.', fall3: 'k9........... c8........... s........7... h..5.4.5.4.5.', roll3: 'k8.......8... s4.4.5.5.6677 f........7.8.', drive3: 'k9.....6..... s....8...8..3 h6.4.6.4.6.4.', build3: 'k9...9...9... s555566667788 h6...6...6...', rain3: 'k6........... r........4... y4.2.3.2.3.2.', end3: 'k9........... c9........... f9...........',
    trot: 'k7....... r....6... h4.3.4.33', trot2: 'k8....5.. s....7... h5.4.5.44', drive2: 'k9..6.6.. s....9..3 h6.5.6.5.', roll2: 'k9....... s5.566789 h6.......', slow2: 'k6....... r....5... y4...3...', crash2: 'k9..6.6.. s....9... h..5.6.5. c8.......', build2: 'k9...9... s55667788', end2: 'k9....... c9....... f9.......',
  },
  bass: { none: '', pizz: '1...p...1...p...', eighth: '1.1.1.1.1.1.1.1.', one: '1...............', halfs: '1.......p.......', gaps: '1.......1.......', three: '1...1...1.......', broken: '1.p.1.p.1.p.1.p.', brokenhit: '1.p.1.p.1.p.1.1.',
    walk: '1..3..5..6..', beat3: '1.1.1.1.1.1.', eighth3: '1.1.1.1.p.1.', one3: '1.......p...', stop3: '1...........', fall3: '1.8.5.3.1...', oompah: '1...p...', eighth2: '1.1.1.1.' },
  guitar: { none: '', whole: 'R...............', off: '....C.......C...', chop: '....C.......C...', gaps: 'C.......C.......', three: 'C...C...C.......', chug: 'm.m.m.m.m.m.m.m.', lasttwo: '............C.C.', lastone: 'C.......R.......', picked: '1.2.3.4.3.2.3.2.',
    boogie: 'a.ab.ba.ab.b', chug3: 'm.m.m.m.m.m.', hit3: 'C...m.m.C...', stop3: 'C...........', chug2: 'm.m.C.m.', after: '....C...', picked2: '1.2.3.4.' },
  pad: { none: '', off: '....S.......S...', hold: 'H', gaps: 'S.......S.......', three: 'S...S...S.......', lasttwo: '............S.S.', lastone: 'S.......H.......', stop: 'S...........' },
};

/* ---------- reading them ---------- */

const NOTE = /^([hp/]?)([a-g][#b]?\d)((?:\+[a-g][#b]?\d)*)(\^[12])?([~*]*)(?:x(\d+))?$/, EPS = 1e-6;
const lengthOf = (word) => { const [, n, more] = /^:(\d+)([.t]?)$/.exec(word); return 4 / n * (more === '.' ? 1.5 : more === 't' ? 2 / 3 : 1); };
const midiOf = (name) => { const [, letter, sign, octave] = /^([a-g])([#b]?)(\d)$/.exec(name); return 12 * (+octave + 1) + TONE[letter] + (sign === '#' ? 1 : sign === 'b' ? -1 : 0); };

// seconds from beat 0 to a beat: the tempo goes in straight lines (in beats) from point to point
export function clockOf(points) {
  const spans = []; let at = 0;
  points.forEach(([beat, bpm], i) => { const next = points[i + 1], k = next && next[0] > beat ? (next[1] - bpm) / (next[0] - beat) : 0; spans.push({ beat, bpm, k, at }); if (next) at += k ? 60 / k * Math.log(next[1] / bpm) : 60 / bpm * (next[0] - beat); });
  return (beat) => { let one = spans[0]; for (const s of spans) if (s.beat <= beat) one = s; const d = beat - one.beat; return one.at + (one.k && d > 0 ? 60 / one.k * Math.log(1 + one.k * d / one.bpm) : 60 / one.bpm * d); };
}
// the bars of a text as { text, up }, with =1-4+12 written out (its own marks for strength, length and hand left behind)
function barsOf(text) {
  const out = [];
  for (const bar of text.split('|').map((b) => b.trim())) {
    const again = /^(.*?)=(\d+)-(\d+)(?:\+(\d+))?$/.exec(bar); if (!again) { out.push({ text: bar, up: 0 }); continue; }
    const copies = out.slice(again[2] - 1, +again[3]).map((b) => ({ text: b.text.replace(/(^|\s)([!@]\d*|\.\d?)(?=\s)/g, ' ').trim(), up: b.up + +(again[4] || 0) })); copies[0].text = `${again[1]} ${copies[0].text}`; out.push(...copies);
  }
  return out.map((b) => ({ ...b, text: b.text.replace(/\(([^)]*)\)x(\d+)/g, (all, group, n) => Array(+n).fill(group).join(' ')) }));
}

// Where a hand can take these pitches (the leading one first, downward): [{ string, fret, also, hand }], hand = the fret under the first finger.
function grips(pitches) {
  const found = [];
  const go = (k, below, list) => {
    if (k === pitches.length) {
      const down = list.map(([, f]) => f).filter(Boolean), low = down.length ? Math.min(...down) : 0, high = down.length ? Math.max(...down) : 0;
      if (high - low > (low > 9 ? 4 : 3)) return;
      for (let hand = down.length ? Math.max(1, high - 4) : 1; hand <= (down.length ? low : 19); hand++) found.push({ string: list[0][0], fret: list[0][1], also: list.length > 1 ? list.slice(1) : null, hand });
      return;
    }
    for (let s = below; s >= 0; s--) { const f = pitches[k] - OPEN[s]; if (f >= 0 && f <= 22) go(k + 1, s - 1, [...list, [s, f]]); }
  };
  go(0, 5, []); return found;
}
// The cheapest way over the neck through all notes. A hand moves about 40 frets a second at most; slurs stay on their string; bends lie under a strong finger.
export const REACH = 40;
function finger(notes) {
  let before = null; const trail = [];
  notes.forEach((n, i) => {
    const last = notes[i - 1], dt = last ? n.at - last.at : 9, legato = n.slur && last, same = last && last.midi === n.midi, places = grips(n.pitches); if (!places.length) throw new Error(`no hand reaches ${n.pitches} at beat ${n.beat}`);
    const row = places.map((p) => {
      const d = p.fret - p.hand; let cost = 0.03 * Math.abs(p.hand - 6) + (p.fret ? (d > 3 ? 0.9 : 0.04 * d) : (n.long > 0.45 || n.bent || n.shaken ? 9 : p.hand > 5 ? 2 : 0.35)) + (n.hint ? 0.35 * Math.abs(p.hand - n.hint) : 0);
      if (n.bent) cost += (p.string < 2 ? 9 : 0) + (d < 1 ? 1 : 0) + (p.fret < 5 ? 2 : 0) + (p.fret > 19 ? 1 : 0);
      let least = 0, from = -1;
      if (before) { least = Infinity; before.forEach((b, j) => {
        const move = Math.abs(p.hand - b.p.hand), over = Math.abs(p.string - b.p.string);
        const step = b.cost + (move ? 0.45 + 0.22 * move : 0) + (move > 1 + REACH * dt ? 60 + move : 0) + (over > 1 ? 0.18 * (over - 1) : 0) + (over && p.fret && p.fret === b.p.fret ? 0.12 : 0) + (over && same ? 0.7 : 0) + (legato && over ? 200 : 0) + (n.how === '/' && over ? 0.8 : 0);
        if (step < least) { least = step; from = j; }
      }); }
      return { p, cost: cost + least, from };
    });
    trail.push(row); before = row;
  });
  let k = before.reduce((best, r, i) => (r.cost < before[best].cost ? i : best), 0);
  for (let i = notes.length - 1; i >= 0; i--) { const { p, from } = trail[i][k]; Object.assign(notes[i], { string: p.string, fret: p.fret, also: p.also, hand: p.hand }); k = from; }
}

function readSolo(source, clock) {
  const notes = []; let beat = 0, long = 1, hint = 0, hard = 0.7, share = 1, phrase = true, last = null;
  barsOf(source.solo).forEach(({ text, up }, number) => {
    const from = beat;
    for (const word of text.split(/\s+/).filter(Boolean)) {
      if (word[0] === ':') { long = lengthOf(word); continue; }
      if (word[0] === '@') { hint = +word.slice(1); continue; }
      if (word[0] === '!') { hard = word[1] / 10; continue; }
      if (word[0] === '.') { share = word[1] ? word[1] / 10 : 1; continue; }
      if (word === ',') { phrase = true; continue; }
      if (word === '-') { beat += long; last = null; continue; }
      const m = NOTE.exec(word); if (!m) throw new Error(`${source.key}, bar ${number + 1}: '${word}'?`);
      const [, how, name, more, bend, marks, times] = m, pitches = [name, ...more.split('+').slice(1)].map((one) => midiOf(one) + up);
      for (let k = 0; k < (times || 1); k++) {
        const onBeat = Math.abs(beat - Math.round(beat)) < EPS, slur = (how === 'h' || how === 'p') && last;
        const n = { i: notes.length, beat, beats: long, held: long * share, pitches, midi: pitches[0], strength: Math.min(1, hard + (marks.includes('*') && !k ? 0.12 : onBeat ? 0.04 : 0)), accent: marks.includes('*') && !k, phrase: phrase && !k, how, slur, hint, bent: bend ? +bend[1] : 0, shaken: marks.includes('~') };
        notes.push(n); last = n; phrase = false; beat += long;
      }
    }
    if (Math.abs(beat - from - source.beats) > EPS) throw new Error(`${source.key}, bar ${number + 1} has ${beat - from} beats: ${text}`);
  });
  for (const n of notes) { n.at = clock(n.beat); n.long = clock(n.beat + n.held) - n.at; }
  finger(notes);
  return { beats: beat, notes: notes.map((n, i) => {
    const L = n.long, before = notes[i - 1], near = before && before.string === n.string && Math.abs(n.beat - before.beat - before.beats) < EPS, move = near ? n.fret - before.fret : 0;
    // how it is reached. Sliding: a short note's finger carries the sound along; after a long one, or from elsewhere, the pick strikes and the finger comes from two frets below
    let how = 'pick', glide = 0; if (n.slur && move) how = move > 0 ? 'hammer' : 'pull'; else if (n.how === '/') { if (near && move && Math.abs(move) < 8 && before.beats < 1) how = 'slide'; else glide = near && move && Math.abs(move) < 8 ? before.fret : Math.max(1, n.fret - 2); }
    return { i, at: n.at, long: L, string: n.string, fret: n.fret, beat: n.beat, beats: n.beats, midi: n.midi, strength: n.strength, tile: 3, accent: n.accent, phrase: n.phrase, how, also: n.also, hand: n.hand, glide,
      bend: n.bent ? [[0.03, 0], [Math.min(0.2, 0.45 * L), n.bent]] : null, vib: n.shaken && L > 0.3 ? { from: Math.min(0.3, 0.4 * L), depth: 0.38, rate: 5.4 } : null };
  }) };
}

// Which notes carry the tune (1), which also stand between them (2), and all the others (3): the weightiest first, none nearer than a hand of that level can go.
function weigh(notes, beatsInBar) {
  const heavy = (n) => { const on = (every) => Math.abs(n.beat / every - Math.round(n.beat / every)) < EPS; return (on(beatsInBar) ? 4 : 0) + (n.phrase ? 3 : 0) + (n.accent ? 3 : 0) + (n.also ? 2 : 0) + 2 * Math.min(2, n.beats) + (on(1) ? 2 : on(0.5) ? 1 : 0) + (n.how === 'pick' ? 0.5 : 0); };
  const order = [...notes].sort((a, b) => heavy(b) - heavy(a) || a.i - b.i);
  for (const [level, gap] of [[2, 0.19], [1, 0.37]]) for (const n of order) { if (n.tile > level + 1) continue; let free = true; for (const way of [-1, 1]) for (let j = n.i + way; notes[j] && Math.abs(notes[j].at - n.at) < gap; j += way) if (notes[j].tile <= level) free = false; if (free) n.tile = level; }
}

// '| D A7/C# | Bm |' to [{ beat, beats, name, root, bass (0 to 11), tones }]
export const CHORD = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], o: [0, 3, 6, 9], 5: [0, 7] };
function readChords(source) {
  const pc = (name) => (TONE[name[0].toLowerCase()] + (name[1] === '#' ? 1 : name[1] === 'b' ? 11 : 0)) % 12;
  return barsOf(source.chords).flatMap(({ text }, bar) => { const words = text.split(/\s+/).filter(Boolean); return words.map((name, i) => { const [, root, kind, low] = /^([A-G][#b]?)(m7|m|7|o|5|)(?:\/([A-G][#b]?))?$/.exec(name); return { beat: source.beats * (bar + i / words.length), beats: source.beats / words.length, name, root: pc(root), bass: pc(low || root), tones: CHORD[kind] }; }); });
}

const barsIn = (source) => source.sections.reduce((sum, [, n]) => sum + n, 0), secondsOf = (source, clock = clockOf(source.tempo)) => clock(barsIn(source) * source.beats) + source.ring;
export const SONGS = SOURCES.map((s) => ({ key: s.key, name: s.name, composer: s.composer, words: s.words, level: s.level, bpm: s.tempo[0][1], seconds: secondsOf(s) }));

const built = new Map();
export function song(key) {
  if (built.has(key)) return built.get(key);
  const source = SOURCES.find((s) => s.key === key); if (!source) throw new Error(`no such song: ${key}`);
  const { beats: inBar } = source, clock = clockOf(source.tempo), count = barsIn(source), { notes, beats } = readSolo(source, clock), chords = readChords(source); weigh(notes, inBar);
  const bars = Array.from({ length: count + 1 }, (_, i) => clock(i * inBar)), sections = []; let bar = 0;
  for (const [name, n] of source.sections) { sections.push({ name, bar, at: bars[bar], bars: n }); bar += n; }
  for (const [what, n] of [['solo', beats / inBar], ['chords', (chords.at(-1).beat + chords.at(-1).beats) / inBar], ['parts', source.parts.reduce((sum, p) => sum + p[0], 0)]]) if (Math.abs(n - count) > EPS) throw new Error(`${key}: ${count} bars, but ${n} of ${what}`);
  // four strokes of the sticks (six before a bar of three), and never less than two seconds until the first bar
  const beat = 60 / source.tempo[0][1], sticks = inBar === 3 ? 6 : 4, click = Array.from({ length: sticks }, (_, i) => (i - sticks) * beat);
  const made = { key, name: source.name, composer: source.composer, words: source.words, level: source.level, keyName: source.keyName, bpm: source.tempo[0][1], beatsInBar: inBar, bars, sections, lead: Math.max(2, sticks * beat), click, seconds: secondsOf(source, clock), notes, tempo: source.tempo,
    band: { voice: source.voice, parts: source.parts, chords: chords.map((c) => ({ ...c, at: clock(c.beat), long: clock(c.beat + c.beats) - clock(c.beat) })) } };
  built.set(key, made); return made;
}
export const KEYS = SOURCES.map((s) => s.key);
