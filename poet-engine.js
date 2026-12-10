/* The browser demo and the repeatable experiment share the same generator. */
const Poet = (() => {
  const scenes = {
    mountains: {
      name: "山水",
      focus: ["山", "湖", "云", "霞", "鹭"],
      verses: [
        ["青山倒影浮清渚", "松梢宿雾垂湖面", "层峦照水收云影", "晨霞照破群峰雾", "长空一鹭穿晨雾", "青山倒影在湖水中"],
        ["远岫横斜入画中", "曲岸浮光送晚风", "远岸浮云接碧天"],
        ["欲把闲身随棹去", "静看轻云移石壁", "却向湖心寻旧影", "忽见沙汀飞白鹭"],
        ["渔歌唱破满湖风", "渔舟荡入暮烟中", "松声散入碧云边", "归来袖底有寒烟", "朝霞染上远山巅"],
      ],
    },
    moon: {
      name: "月夜",
      focus: ["月", "舟", "波"],
      verses: [
        ["平湖静纳中宵月", "湖光趁夜浮帘隙", "明河倒映孤舟侧", "夜里湖面一轮明月"],
        ["远渚疏灯照客舟", "夜静寒波入素秋", "小艇微摇碎月明", "曲岸人归只橹声"],
        ["欲问归人何处宿", "却见芦梢栖倦鹭", "只把归心缄作信"],
        ["清辉直到故乡楼", "疏星倒落水中流", "归心不与夜潮平", "微风替我数归程"],
      ],
    },
    blossoms: {
      name: "春花",
      focus: ["花", "枝", "风", "桃"],
      verses: [
        ["疏枝带雨垂檐角", "春枝半倚晴光立", "庭阴散尽樱初绽", "桃花半掩柴门影", "春风细数桃花瓣", "樱树枝头几簇花苞"],
        ["粉蕊轻含一缕霞", "小径香浮过竹篱", "晓露凝珠映绮纱", "细雨无声落嫩枝"],
        ["欲折花枝还放手", "静看游蜂分浅蕊", "只恐东风吹太急"],
        ["微风送瓣入邻家", "归人袖底有余霞", "斜阳又照去年枝", "明朝更待晚开时"],
      ],
    },
    snow: {
      name: "雪景",
      focus: ["雪", "林", "径"],
      verses: [
        ["寒林积雪封山径", "疏林雪后留禽迹", "霜枝俯向无人径", "白雪盖住林中小径"],
        ["雪压寒枝带朔风", "近树微明入望中", "雪霁林梢见远桥"],
        ["却见寒林开一径", "只觉归途鞋渐重", "欲向深林寻旧迹"],
        ["山声尽落雪光中", "孤禽破雪入长空", "炊烟一缕向云飘", "归来袖上雪先消"],
      ],
    },
  };

  const rhymes = {
    "上平一东": "中风空",
    "下平一先": "天边烟巅",
    "下平十一尤": "舟秋楼流",
    "下平八庚": "明声平程",
    "下平六麻": "霞纱家",
    "上平四支": "篱枝时",
    "下平二萧": "桥飘消",
  };

  // Dictionary for this exercise's restricted vocabulary, using the readings in the verses.
  const level = "山湖心梢清天峦云斜浮光横寒声烟边平宵舟河灯波摇秋明归芦栖辉乡楼中流潮风程枝檐春阴初含霞香篱珠纱蜂家余阳年朝开时歌邻人松渔庭晴凝缄轻随闲身何微星来帘峰巅花门林禽桥途长空飘消先晨汀";
  const oblique = "影渚雾面画送晚碧岸把棹去看石壁向旧唱破入底纳月夜隙侧客静素艇橹问处宿见鹭作信到落与替数雨角倚立尽绽蕊缕径竹露绮嫩折放手浅恐太急瓣待只水岫映倦我照上掩雪迹后压朔树望霁远一觉渐重白";
  // Ping-start, first line unrhymed, positions 2/4/6 plus the last character.
  const tonePositions = [1, 3, 5, -1];
  const tonePatterns = ["平仄平仄", "仄平仄平", "仄平仄仄", "平仄平平"];
  const reflecting = /客|归|旧|何处|去年|故乡|袖|归期/g;

  function toneOf(character) {
    if (character && level.includes(character)) return "平";
    if (character && oblique.includes(character)) return "仄";
    return "？";
  }

  function tonePattern(line) {
    return tonePositions.map((position) => toneOf(line.at(position) ?? "")).join("");
  }

  function evaluate(lines, focus) {
    const lengths = lines.map((line) => [...line].length);
    const lengthPass = lines.length === 4 && lengths.every((length) => length === 7);
    const ends = [lines[1]?.at(-1), lines[3]?.at(-1)];
    const rhyme = ends.every(Boolean) && ends[0] !== ends[1]
      ? Object.keys(rhymes).find((key) => ends.every((end) => rhymes[key].includes(end)))
      : undefined;
    const tones = lines.map(tonePattern);
    return {
      lengths,
      lengthPass,
      ends,
      rhyme,
      tones,
      tonePass: lengthPass && tones.every((pattern, line) => pattern === tonePatterns[line]),
      focusPass: Boolean(focus) && lines.some((line) => line.includes(focus)),
    };
  }

  function score(lines, draft, mood) {
    const retained = lines.filter((line, index) => draft[index] === line).length;
    const text = lines.join("");
    const repeated = text.length - new Set(text).size;
    const emotions = (lines.slice(2).join("").match(reflecting) ?? []).length;
    const moodScore = mood === "reflective" ? Math.min(emotions, 2) : -emotions;
    return 1.35 * retained - .95 * repeated + 1.6 * moodScore;
  }

  function generate(sceneKey, focus, mood, random = Math.random) {
    const { verses } = scenes[sceneKey];
    const draft = verses.map((options) => options[Math.floor(random() * options.length)]);
    const candidates = verses.reduce((stanzas, options, index) => {
      const valid = options.filter((line) => line.length === 7 && tonePattern(line) === tonePatterns[index]);
      return stanzas.flatMap((stanza) => valid.map((line) => [...stanza, line]));
    }, [[]]);

    let revised;
    let best = -Infinity;
    for (const lines of candidates) {
      const checks = evaluate(lines, focus);
      if (!checks.rhyme || !checks.focusPass) continue;
      const rank = score(lines, draft, mood) + random() * .8;
      if (rank > best) {
        revised = { lines, checks };
        best = rank;
      }
    }
    if (!revised) throw new Error("没有找到同时满足格律和指定意象的候选。");
    return {
      draft: { lines: draft, checks: evaluate(draft, focus) },
      revised,
      changed: revised.lines.flatMap((line, index) => line !== draft[index] ? [index + 1] : []),
    };
  }

  function seededRandom(seed) {
    let value = seed >>> 0;
    return () => {
      value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
      return value / 4294967296;
    };
  }

  function experiment(rounds = 12) {
    const tally = (results, stage) => ({
      length: results.filter((result) => result[stage].checks.lengthPass).length,
      rhyme: results.filter((result) => result[stage].checks.rhyme).length,
      tone: results.filter((result) => result[stage].checks.tonePass).length,
    });
    return Object.entries(scenes).map(([key, scene], sceneIndex) => {
      const random = seededRandom(2025 + sceneIndex);
      const results = Array.from({ length: rounds }, (_, index) =>
        generate(key, scene.focus[index % scene.focus.length], index % 2 ? "reflective" : "scenic", random)
      );
      return { name: scene.name, count: rounds, draft: tally(results, "draft"), revised: tally(results, "revised") };
    });
  }

  function imageFeatures(pixels) {
    let luminance = 0;
    let dark = 0;
    let green = 0;
    let pink = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      // Treat transparent areas as light background so they do not imitate a night scene.
      const alpha = pixels[i + 3] / 255;
      const r = (pixels[i] * alpha + 255 * (1 - alpha)) / 255;
      const g = (pixels[i + 1] * alpha + 255 * (1 - alpha)) / 255;
      const b = (pixels[i + 2] * alpha + 255 * (1 - alpha)) / 255;
      const light = .213 * r + .715 * g + .072 * b;
      luminance += light;
      dark += Number(light < .25);
      green += Number(g > r + .035 && g > b + .035);
      pink += Number(r > .55 && r > g + .045 && b > g + .015);
    }
    const count = pixels.length / 4;
    return [luminance, dark, green, pink].map((sum) => sum / count);
  }

  function closestScene(features, references) {
    const distance = (reference) => features.reduce((sum, feature, index) => sum + (feature - reference[index]) ** 2, 0);
    const ranked = Object.entries(references)
      .map(([key, samples]) => [key, Math.min(...samples.map(distance))])
      .sort((a, b) => a[1] - b[1]);
    const [[scene, nearest], [, second]] = ranked;
    const weakMatch = nearest > .12 || second - nearest < .02;
    return { scene, weakMatch };
  }

  return { scenes, evaluate, generate, experiment, imageFeatures, closestScene };
})();

if (typeof module !== "undefined") module.exports = Poet;
