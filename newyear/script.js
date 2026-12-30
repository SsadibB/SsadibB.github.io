(() => {
  const $ = (id) => document.getElementById(id);
  const testing = new URLSearchParams(location.search).has("test");
  const local = location.protocol === "file:" || ["localhost", "127.0.0.1"].includes(location.hostname);
  let content, pages = [], at = 0, gift = null, albumSeen = false;

  const say = (words) => { $("hint").textContent = words; $("hint").hidden = false; };
  const node = (tag, words) => Object.assign(document.createElement(tag), { textContent: words || "" });

  /* ================= the album of memories ================= */
  function buildPages(photos) {
    const cover = () => [node("h2", "Our memories"), node("p", "For " + content.name), node("p", "Turn the page →")];
    pages = [cover];
    content.memories.forEach((memory, i) => pages.push(() => {
      const frame = node("div"), empty = node("span", "A photo goes here");
      frame.className = "photo";
      frame.append(empty);
      // Locked site: the photos inside the lock. Preview: private/photos/1.jpg to 8.jpg.
      const source = photos ? photos[i] : "private/photos/" + (i + 1) + ".jpg";
      if (source) {
        const image = new Image();
        image.alt = memory.title;
        image.onload = () => empty.replaceWith(image);
        image.src = source;
      }
      return source ? [frame, node("h2", memory.title), node("p", memory.text)] : [node("h2", memory.title), node("p", memory.text)];
    }));
  }

  function showPage(n) {
    at = Math.max(0, Math.min(pages.length - 1, n));
    const page = $("page");
    page.replaceChildren(...pages[at]());
    page.scrollTop = 0;
    page.classList.remove("turn"); void page.offsetWidth; page.classList.add("turn");
    $("count").textContent = (at + 1) + " / " + pages.length;
    $("prev").disabled = at === 0;
    $("next").disabled = at === pages.length - 1;
  }
  const openAlbum = () => { if (!$("album").open) { albumSeen = true; showPage(at); $("album").showModal(); World.chime(); } };
  $("prev").onclick = () => showPage(at - 1);
  $("next").onclick = () => showPage(at + 1);
  $("closeAlbum").onclick = () => $("album").close();
  $("album").addEventListener("close", () => bringRabbit());
  let touchX;
  $("page").ontouchstart = (e) => (touchX = e.touches[0].clientX);
  $("page").ontouchend = (e) => {
    const moved = e.changedTouches[0].clientX - touchX;
    if (Math.abs(moved) > 50) showPage(at + (moved < 0 ? 1 : -1));
  };
  $("albumButton").onclick = openAlbum;

  /* ================= the letter ================= */
  // "# " starts the title, a blank line a new paragraph, **words** are bold.
  function writeLetter(words) {
    $("paper").replaceChildren(...words.trim().split(/\n\s*\n/).map((block) => {
      if (block.startsWith("# ")) return node("h2", block.slice(2));
      const line = node("p");
      block.split("**").forEach((part, i) => line.append(i % 2 ? node("strong", part) : part));
      return line;
    }));
  }
  const openLetter = () => { if (!$("letter").open) { $("letter").showModal(); $("paper").scrollTop = 0; World.chime(); } };
  $("letterButton").onclick = openLetter;
  $("closeLetter").onclick = () => $("letter").close();
  $("letter").addEventListener("close", () => {
    $("letterButton").textContent = "Read the letter";
    $("letterButton").className = "btn quiet";
    World.sendButterflyAway();
    dropAlbum();
  });
  function dropAlbum() {
    World.dropAlbum(() => {
      $("albumButton").hidden = false;
      say("Tap the album. Drag to explore.");
    });
    if (!albumSeen) $("hint").hidden = true;
  }

  /* ================= the rabbit and the gift ================= */
  function bringRabbit() {
    if (!albumSeen || !$("speech").hidden) return;
    say("Look… something is coming through the trees.");
    World.callRabbit(() => {
      $("message").textContent = "“" + (content.sender || "Sadib") + " told me to give you this.”";
      $("speech").hidden = false;
      $("hint").hidden = true;
    });
  }
  const askPermission = () => {
    if (gift) $("permission").showModal();
    else { $("hint").hidden = false; say("Your gift is still being wrapped."); }
  };
  $("openGift").onclick = askPermission;
  $("later").onclick = () => $("permission").close();
  $("allow").onclick = async () => {
    $("permission").close();
    $("hint").hidden = false;
    say("Unwrapping your gift…");
    try {
      // On the locked site the APK has to be unlocked first.
      const link = $("download");
      link.href = typeof gift === "function" ? await gift() : gift;
      link.download = "A gift for you.apk";
      link.hidden = false;
      link.click();
      World.chime();
      say("Your download has started.");
    } catch {
      say("The download did not start. Please try again.");
    }
  };

  /* ================= touching the world ================= */
  $("world").onclick = (e) => {
    if (World.dragged()) return;
    const thing = World.hit(e.clientX, e.clientY);
    if (thing === "letter") openLetter();
    else if (thing === "album") openAlbum();
    else if (thing === "rabbit") { World.jump("rabbit"); askPermission(); }
    else if (thing === "garden") bringRabbit();
    else if (thing) World.jump(thing);
  };
  $("world").onpointermove = (e) => ($("world").style.cursor = World.hit(e.clientX, e.clientY) ? "pointer" : "default");
  $("sound").onclick = () => ($("sound").textContent = World.toggleSound() ? "♪ on" : "♪ off");

  /* ================= countdown and midnight ================= */
  function countdown() {
    const target = testing ? Date.now() + 14000 : new Date(content.newYear).getTime();
    let timer;
    const tick = () => {
      const left = Math.max(0, Math.ceil((target - Date.now()) / 1000));
      const d = Math.floor(left / 86400), h = Math.floor(left / 3600) % 24, m = Math.floor(left / 60) % 60;
      $("countdown").textContent = "New Year in " + d + "d " + h + "h " + m + "m " + (left % 60) + "s";
      if (left > 0) return;
      clearInterval(timer);
      if ($("album").open) $("album").close();
      if ($("letter").open) $("letter").close();
      $("greeting").hidden = true;
      $("hud").hidden = true;
      $("hint").hidden = true;
      $("speech").style.top = "45%";
      $("replay").hidden = false;
      World.celebrate();
    };
    timer = setInterval(tick, 250);
    tick();
  }
  $("replay").onclick = () => World.celebrate();

  /* ================= the greeting ================= */
  // Gold letters arrive one by one, with sparks drifting around them.
  function greet() {
    let n = 0;
    const word = (className, text) => {
      const line = node("p");
      line.className = className;
      line.setAttribute("aria-label", text);
      text.split(" ").forEach((w, i) => {
        if (i) line.append(" ");
        const group = node("span");
        group.className = "word";
        for (const letter of w) {
          const glyph = node("i", letter);
          glyph.style.setProperty("--n", n++);
          group.append(glyph);
        }
        line.append(group);
      });
      return line;
    };
    const sparks = Array.from({ length: 34 }, () => {
      const spark = node("b", "✦");
      spark.style.cssText = "left:" + (Math.random() * 100) + "%;top:" + (Math.random() * 100) + "%;font-size:" + (.5 + Math.random() * 1.1) + "rem;animation-delay:" + (Math.random() * 2.4) + "s";
      return spark;
    });
    $("greeting").replaceChildren(...sparks, word("wish", "Happy New Year"), word("love", "my Love"), word("year", "2027"));
    $("greeting").hidden = false;
  }

  /* ================= beginning ================= */
  function begin(data, photos, giftSource) {
    content = data; gift = data.gift || giftSource; // a web link in the settings wins over a file
    window.heroName = content.name;
    document.querySelector(".name").textContent = content.name;
    buildPages(photos);
    World.startSound();
    $("welcome").hidden = $("gate").hidden = true;
    $("hud").hidden = $("dock").hidden = $("sound").hidden = false;
    countdown();
    writeLetter(content.letter);
    // first the greeting, then the butterfly; the album falls once the letter is read
    greet();
    setTimeout(() => {
      $("greeting").hidden = true;
      World.callButterfly(() => {
        $("letterButton").hidden = false;
        say("A pink butterfly brought you a letter.");
      });
    }, 6500);
  }

  /* ================= the lock ================= */
  const bytes = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));

  async function unlock(phrase) {
    const L = window.LOCKED;
    const material = await crypto.subtle.importKey("raw", new TextEncoder().encode(phrase.trim().toLowerCase()), "PBKDF2", false, ["deriveKey"]);
    const key = await crypto.subtle.deriveKey(
      { name: "PBKDF2", salt: bytes(L.salt), iterations: L.iterations, hash: "SHA-256" },
      material, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
    const open = (iv, data) => crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, data);
    const secret = JSON.parse(new TextDecoder().decode(await open(bytes(L.iv), bytes(L.data))));
    let giftUrl = null;
    if (L.gift) {
      // gift.locked starts with its own 12-byte starting value, then the locked APK.
      giftUrl = async () => {
        const file = new Uint8Array(await (await fetch("gift.locked")).arrayBuffer());
        const apk = await open(file.slice(0, 12), file.slice(12));
        return URL.createObjectURL(new Blob([apk], { type: "application/vnd.android.package-archive" }));
      };
    }
    return { secret, giftUrl };
  }

  $("gate").onsubmit = async (e) => {
    e.preventDefault();
    $("wrong").textContent = "Opening…";
    let result;
    try { result = await unlock($("secret").value); }
    catch { $("wrong").textContent = "That is not our phrase. Try again."; return; }
    begin(result.secret.content, result.secret.photos, result.giftUrl);
  };

  World.start();
  if (window.LOCKED) {
    $("welcome").hidden = true;
    $("gate").hidden = false;
  } else {
    $("enter").onclick = async () => {
      let apk = null;
      if (local) apk = await fetch("private/gift.apk", { method: "HEAD" }).then((r) => (r.ok ? "private/gift.apk" : null)).catch(() => "private/gift.apk");
      begin(window.CONFIG, local ? null : [], apk);
    };
  }
})();
