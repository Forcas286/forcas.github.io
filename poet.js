(() => {
  const form = document.getElementById("poet-form");
  const image = document.getElementById("scene-image");
  const previewCaption = document.getElementById("image-label");
  const input = document.getElementById("photo-input");
  const scene = document.getElementById("scene-select");
  const focus = document.getElementById("focus-select");
  const mood = document.getElementById("mood-select");
  const button = document.getElementById("generate-poem");
  const imageStatus = document.getElementById("image-status");
  const poemStatus = document.getElementById("poem-status");
  const finalPoem = document.getElementById("final-poem");
  const draftPoem = document.getElementById("draft-poem");
  const imageSize = 40;
  // Feature vectors measured from the three included pictures using the same sampling code.
  const references = {
    mountains: [.382, .2112, .1606, .0019],
    moon: [.1397, .9063, 0, 0],
    blossoms: [.5744, .0075, .6406, 0],
  };
  let selectedImage = 0;
  let previewUrl;

  function updateFocus() {
    focus.replaceChildren(...Poet.scenes[scene.value].focus.map((word) => new Option(word, word)));
  }

  function showPoem(element, lines, highlight = false) {
    element.replaceChildren(...lines.map((line, index) => {
      const paragraph = document.createElement("p");
      const punctuation = index % 2 ? "。" : "，";
      if (highlight && index % 2) {
        const rhyme = document.createElement("span");
        rhyme.className = "poem-rhyme";
        rhyme.textContent = line.at(-1);
        paragraph.append(line.slice(0, -1), rhyme, punctuation);
      } else {
        paragraph.textContent = line + punctuation;
      }
      return paragraph;
    }));
  }

  function renderPoem() {
    const { draft, revised, changed } = Poet.generate(scene.value, focus.value, mood.value);
    showPoem(finalPoem, revised.lines, true);
    showPoem(draftPoem, draft.lines);
    document.getElementById("final-length").textContent = "4 句 × 7 字";
    document.getElementById("final-rhyme").textContent = revised.checks.ends.join("、") + " / " + revised.checks.rhyme;
    document.getElementById("final-tone").textContent = "4 句通过";
    const { checks } = draft;
    const draftRhyme = checks.rhyme ? checks.ends.join("、") + "同属" + checks.rhyme : "二、四句韵脚未通过";
    const draftTones = checks.tonePass ? "声律骨架通过" : "声律骨架未通过";
    document.getElementById("draft-checks").textContent =
      "初稿各句 " + checks.lengths.join("、") + " 字，" + draftRhyme + "，" + draftTones + "。";
    document.getElementById("revision-note").textContent = changed.length
      ? "修订时重选了第 " + changed.join("、") + " 句。"
      : "初稿已通过检查，保留四句。";
    poemStatus.textContent = Poet.scenes[scene.value].name + " / 意象「" + focus.value + "」 / " + mood.selectedOptions[0].textContent;
  }

  function setPreview(src, alt, label, objectUrl) {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = objectUrl;
    image.src = src;
    image.alt = alt;
    previewCaption.textContent = label;
  }

  function chooseExample(key) {
    selectedImage++;
    input.value = "";
    button.disabled = false;
    const example = Poet.scenes[key];
    setPreview("poet-images/" + example.image, example.alt, example.label);
    scene.value = key;
    imageStatus.textContent = "使用示例附带的场景标注。导入的图片在浏览器内处理。";
    updateFocus();
    renderPoem();
  }

  async function readPhoto(file) {
    const request = ++selectedImage;
    const url = URL.createObjectURL(file);
    let kept = false;
    button.disabled = true;
    imageStatus.textContent = "正在分析图片的亮度与色彩。";
    try {
      const uploaded = new Image();
      uploaded.src = url;
      await uploaded.decode();
      if (request !== selectedImage) return;
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = imageSize;
      const context = canvas.getContext("2d");
      context.drawImage(uploaded, 0, 0, imageSize, imageSize);
      const features = Poet.imageFeatures(context.getImageData(0, 0, imageSize, imageSize).data);
      const suggestion = Poet.closestScene(features, references);
      setPreview(url, "用于生成诗稿的自选图片", file.name, url);
      kept = true;
      form.querySelectorAll('[name="example"]').forEach((option) => { option.checked = false; });
      scene.value = suggestion.scene;
      updateFocus();
      const description = "平均亮度 " + Math.round(features[0] * 100) + "%，暗部 " + Math.round(features[1] * 100) + "%。";
      imageStatus.textContent = description + (suggestion.weakMatch ? "匹配较弱，" : "") +
        "建议场景为「" + Poet.scenes[suggestion.scene].name + "」，请按画面确认或修改。";
      renderPoem();
    } catch {
      if (request !== selectedImage) return;
      input.value = "";
      imageStatus.textContent = "无法读取这张图片。请换一张 JPEG、PNG 或 WebP 图片，或选择示例。";
    } finally {
      if (!kept) URL.revokeObjectURL(url);
      if (request === selectedImage) button.disabled = false;
    }
  }

  function markChanged() {
    poemStatus.textContent = "选项已更改，点击「生成诗稿」查看结果。";
  }

  input.addEventListener("change", () => {
    if (input.files[0]) void readPhoto(input.files[0]);
  });
  form.addEventListener("change", (event) => {
    const field = event.target;
    if (field.name === "example") chooseExample(field.value);
    if (field === scene) updateFocus();
    if (field === scene || field === focus || field === mood) markChanged();
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    renderPoem();
  });

  const rows = Poet.experiment().map(({ name, count, draft, revised }) => {
    const row = document.createElement("tr");
    const heading = document.createElement("th");
    heading.scope = "row";
    heading.textContent = name;
    row.append(heading);
    for (const measure of ["length", "rhyme", "tone"]) {
      const cell = row.insertCell();
      cell.textContent = draft[measure] + " → " + revised[measure];
      cell.setAttribute("aria-label", "初稿 " + draft[measure] + " 篇，修订稿 " + revised[measure] + " 篇，每组 " + count + " 篇");
    }
    return row;
  });
  document.getElementById("experiment-rows").append(...rows);
  const defaultExample = form.querySelector('[name="example"]:checked');
  chooseExample(defaultExample ? defaultExample.value : scene.value);
})();
