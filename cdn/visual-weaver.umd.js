"use strict";
(() => {
  // src/utils.ts
  function el(tag, attrs = {}, children = []) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v === void 0 || v === false) continue;
      if (k === "class") node.className = v;
      else if (k === "html") node.innerHTML = v;
      else if (k.startsWith("data-") || k.startsWith("aria-")) node.setAttribute(k, String(v));
      else if (v === true) node.setAttribute(k, "");
      else node.setAttribute(k, String(v));
    }
    for (const child of children) {
      if (typeof child === "string") node.appendChild(document.createTextNode(child));
      else node.appendChild(child);
    }
    return node;
  }
  function escapeHtml(str) {
    return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
  }
  function escapeAttr(str) {
    return escapeHtml(str);
  }
  var ALLOWED_TAGS = /* @__PURE__ */ new Set([
    "p",
    "br",
    "b",
    "strong",
    "i",
    "em",
    "u",
    "s",
    "strike",
    "sub",
    "sup",
    "small",
    "mark",
    "h1",
    "h2",
    "h3",
    "h4",
    "h5",
    "h6",
    "blockquote",
    "pre",
    "code",
    "ul",
    "ol",
    "li",
    "dl",
    "dt",
    "dd",
    "a",
    "img",
    "table",
    "thead",
    "tbody",
    "tfoot",
    "tr",
    "th",
    "td",
    "caption",
    "hr",
    "div",
    "span",
    "figure",
    "figcaption",
    "video",
    "source",
    "iframe",
    "font",
    "center"
  ]);
  function sanitizeHtml(html) {
    if (!html) return "";
    const template = document.createElement("template");
    template.innerHTML = html;
    const walker = document.createTreeWalker(template.content, NodeFilter.SHOW_ELEMENT);
    const toRemove = [];
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const tag = node.tagName.toLowerCase();
      if (!ALLOWED_TAGS.has(tag)) {
        toRemove.push(node);
        continue;
      }
      for (const attr of Array.from(node.attributes)) {
        const name = attr.name.toLowerCase();
        const value = attr.value.trim().toLowerCase();
        if (name.startsWith("on") || name === "style" && /expression|javascript:/i.test(attr.value)) {
          node.removeAttribute(attr.name);
        }
        if ((name === "href" || name === "src" || name === "xlink:href") && (value.startsWith("javascript:") || value.startsWith("data:text/html"))) {
          node.removeAttribute(attr.name);
        }
      }
      if (tag === "iframe") {
        const src = node.getAttribute("src") || "";
        node.removeAttribute("srcdoc");
        if (!isAllowedEmbed(src)) {
          toRemove.push(node);
        } else {
          node.setAttribute("loading", "lazy");
          node.setAttribute("allowfullscreen", "");
          node.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
        }
      }
      if (tag === "img") {
        node.setAttribute("loading", "lazy");
        if (!node.hasAttribute("alt")) node.setAttribute("alt", "");
      }
    }
    for (const node of toRemove) {
      const tag = node.tagName.toLowerCase();
      if (tag === "script" || tag === "style" || tag === "object" || tag === "embed" || tag === "form") {
        node.remove();
      } else {
        const parent = node.parentNode;
        if (parent) {
          while (node.firstChild) parent.insertBefore(node.firstChild, node);
          parent.removeChild(node);
        }
      }
    }
    return template.innerHTML;
  }
  function prettyHtml(html) {
    const blockTags = ["p", "div", "h1", "h2", "h3", "h4", "h5", "h6", "ul", "ol", "li", "table", "tr", "blockquote", "pre", "hr", "figure"];
    let formatted = html;
    for (const tag of blockTags) {
      formatted = formatted.replace(new RegExp(`(<${tag}[\\s>])`, "gi"), "\n$1");
      formatted = formatted.replace(new RegExp(`(</${tag}>)`, "gi"), "$1\n");
    }
    return formatted.split("\n").map((line) => line.trim()).filter(Boolean).join("\n");
  }
  function isAllowedEmbed(value) {
    try {
      const url = new URL(value);
      if (url.protocol !== "https:" || url.username || url.password || url.port) return false;
      return (url.hostname === "www.youtube-nocookie.com" || url.hostname === "www.youtube.com") && /^\/embed\/[\w-]{11}$/.test(url.pathname) || url.hostname === "player.vimeo.com" && /^\/video\/\d+$/.test(url.pathname) || url.hostname === "www.facebook.com" && url.pathname === "/plugins/video.php";
    } catch {
      return false;
    }
  }
  function videoEmbedUrl(value) {
    try {
      const url = new URL(value);
      if (!["http:", "https:"].includes(url.protocol) || url.username || url.password || url.port) return null;
      const host = url.hostname.replace(/^www\./, "");
      if (["youtube.com", "m.youtube.com", "youtube-nocookie.com", "youtu.be"].includes(host)) {
        const parts = url.pathname.split("/");
        const id = host === "youtu.be" ? parts[1] : url.pathname === "/watch" ? url.searchParams.get("v") : ["shorts", "embed", "live"].includes(parts[1]) ? parts[2] : null;
        return id && /^[\w-]{11}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${id}` : null;
      }
      if (host === "vimeo.com" || host === "player.vimeo.com") {
        const id = url.pathname.match(/^\/(?:video\/)?(\d+)\/?$/)?.[1];
        return id ? `https://player.vimeo.com/video/${id}` : null;
      }
      if (["facebook.com", "m.facebook.com", "fb.watch"].includes(host) && (host === "fb.watch" || /\/(?:videos|watch|reel|share)(?:\/|$)/.test(url.pathname))) {
        return `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(url.href)}&show_text=false`;
      }
    } catch {
    }
    return null;
  }
  function imageSource(value) {
    if (/^data:image\/(?:png|jpeg|gif|webp|avif|bmp);base64,[a-z0-9+/=]+$/i.test(value)) return value;
    try {
      const url = new URL(value, document.baseURI);
      return ["https:", "http:"].includes(url.protocol) ? url.href : null;
    } catch {
      return null;
    }
  }
  function debounce(fn, wait = 150) {
    let timeout = null;
    return ((...args) => {
      if (timeout) clearTimeout(timeout);
      timeout = setTimeout(() => fn(...args), wait);
    });
  }
  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }
  function isUrl(str) {
    try {
      const u = new URL(str);
      return u.protocol === "http:" || u.protocol === "https:" || u.protocol === "mailto:";
    } catch {
      return false;
    }
  }
  function normalizeHeight(h, fallback) {
    if (h === void 0) return `${fallback}px`;
    if (typeof h === "number") return `${h}px`;
    return h;
  }
  function countWords(text) {
    const trimmed = text.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    return { words, chars: text.length, charsNoSpace: text.replace(/\s/g, "").length };
  }
  function fileToDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  // src/commands.ts
  function exec(cmd, value) {
    try {
      return document.execCommand(cmd, false, value ?? null);
    } catch {
      return false;
    }
  }
  function enableStyleWithCSS() {
    try {
      ;
      document.execCommand("styleWithCSS", false, true);
    } catch {
    }
    try {
      ;
      document.execCommand("defaultParagraphSeparator", false, "p");
    } catch {
    }
  }
  var commands = {
    bold: () => exec("bold"),
    italic: () => exec("italic"),
    underline: () => exec("underline"),
    strikethrough: () => exec("strikeThrough"),
    subscript: () => exec("subscript"),
    superscript: () => exec("superscript"),
    removeFormat: () => {
      exec("removeFormat");
      exec("unlink");
      return true;
    },
    unlink: () => exec("unlink"),
    justifyLeft: () => exec("justifyLeft"),
    justifyCenter: () => exec("justifyCenter"),
    justifyRight: () => exec("justifyRight"),
    justifyFull: () => exec("justifyFull"),
    insertUnorderedList: () => exec("insertUnorderedList"),
    insertOrderedList: () => exec("insertOrderedList"),
    indent: () => exec("indent"),
    outdent: () => exec("outdent"),
    insertHorizontalRule: () => exec("insertHorizontalRule"),
    undo: () => exec("undo"),
    redo: () => exec("redo"),
    selectAll: () => exec("selectAll"),
    formatBlock(tag) {
      const map = {
        p: "p",
        h1: "h1",
        h2: "h2",
        h3: "h3",
        h4: "h4",
        h5: "h5",
        h6: "h6",
        blockquote: "blockquote",
        pre: "pre",
        code: "pre"
      };
      return exec("formatBlock", map[tag] || tag);
    },
    fontName(name) {
      return exec("fontName", name);
    },
    fontSize(size) {
      const px = parseInt(size, 10);
      const scale = px <= 10 ? "1" : px <= 12 ? "2" : px <= 14 ? "3" : px <= 18 ? "4" : px <= 24 ? "5" : px <= 32 ? "6" : "7";
      const ok = exec("fontSize", scale);
      if (ok) {
        const sel = window.getSelection();
        if (sel && sel.rangeCount > 0) {
          const range = sel.getRangeAt(0);
          const container = range.commonAncestorContainer;
          const root = container.nodeType === 1 ? container : container.parentElement;
          if (root) {
            root.querySelectorAll("font[size]").forEach((font) => {
              const span = document.createElement("span");
              span.style.fontSize = size;
              span.innerHTML = font.innerHTML;
              font.replaceWith(span);
            });
          }
        }
      }
      return ok;
    },
    foreColor(color) {
      return exec("foreColor", color);
    },
    backColor(color) {
      if (!exec("hiliteColor", color)) exec("backColor", color);
      return true;
    },
    createLink(url) {
      return exec("createLink", url);
    },
    insertHTML(html) {
      if (document.queryCommandSupported?.("insertHTML")) {
        return exec("insertHTML", html);
      }
      const sel = window.getSelection();
      if (!sel || sel.rangeCount === 0) return false;
      const range = sel.getRangeAt(0);
      range.deleteContents();
      const template = document.createElement("template");
      template.innerHTML = html;
      const frag = template.content;
      const last = frag.lastChild;
      range.insertNode(frag);
      if (last) {
        range.setStartAfter(last);
        range.collapse(true);
        sel.removeAllRanges();
        sel.addRange(range);
      }
      return true;
    },
    insertImage(url, alt = "") {
      return exec("insertImage", url);
    },
    insertText(text) {
      return exec("insertText", text);
    },
    queryState(cmd) {
      try {
        return document.queryCommandState(cmd);
      } catch {
        return false;
      }
    },
    queryValue(cmd) {
      try {
        return document.queryCommandValue(cmd) || "";
      } catch {
        return "";
      }
    }
  };
  var FONT_SIZES = ["10px", "12px", "14px", "16px", "18px", "20px", "24px", "28px", "32px", "36px"];
  var FONT_NAMES = [
    "Arial",
    "Arial Black",
    "Comic Sans MS",
    "Courier New",
    "Georgia",
    "Helvetica",
    "Impact",
    "Times New Roman",
    "Trebuchet MS",
    "Verdana"
  ];
  var DEFAULT_COLORS = [
    "#000000",
    "#434343",
    "#666666",
    "#999999",
    "#cccccc",
    "#eeeeee",
    "#f3f3f3",
    "#ffffff",
    "#f44336",
    "#e91e63",
    "#9c27b0",
    "#673ab7",
    "#3f51b5",
    "#2196f3",
    "#03a9f4",
    "#00bcd4",
    "#009688",
    "#4caf50",
    "#8bc34a",
    "#cddc39",
    "#ffeb3b",
    "#ffc107",
    "#ff9800",
    "#ff5722",
    "#795548",
    "#607d8b"
  ];

  // src/icons.ts
  function svg(paths, extra = "") {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${paths}</svg>`;
  }
  var icons = {
    bold: svg('<path d="M6 4h8a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6z"/><path d="M6 12h9a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6z"/>'),
    italic: svg('<line x1="19" y1="4" x2="10" y2="4"/><line x1="14" y1="20" x2="5" y2="20"/><line x1="15" y1="4" x2="9" y2="20"/>'),
    underline: svg('<path d="M6 3v7a6 6 0 0 0 12 0V3"/><line x1="4" y1="21" x2="20" y2="21"/>'),
    strikethrough: svg('<path d="M16 4H9a3 3 0 0 0-2.83 4"/><path d="M14 12a4 4 0 0 1 0 8H6"/><line x1="4" y1="12" x2="20" y2="12"/>'),
    subscript: svg('<path d="M5 4h9"/><path d="M9 4v16"/><path d="M13 16l4 4"/><path d="M17 16l-4 4"/>'),
    reference: svg('<path d="M5 4h14v16l-7-4-7 4z"/><path d="m10 8 2-1v6m-2 0h4"/>'),
    superscript: svg('<path d="M5 4h9"/><path d="M9 4v16"/><path d="M13 8l4-4"/><path d="M17 8l-4-4"/>'),
    clear: svg('<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>'),
    alignLeft: svg('<line x1="17" y1="10" x2="3" y2="10"/><line x1="21" y1="6" x2="3" y2="6"/><line x1="21" y1="14" x2="3" y2="14"/><line x1="17" y1="18" x2="3" y2="18"/>'),
    alignCenter: svg('<line x1="18" y1="10" x2="6" y2="10"/><line x1="21" y1="6" x2="3" y2="6"/><line x1="21" y1="14" x2="3" y2="14"/><line x1="18" y1="18" x2="6" y2="18"/>'),
    alignRight: svg('<line x1="21" y1="10" x2="7" y2="10"/><line x1="21" y1="6" x2="3" y2="6"/><line x1="21" y1="14" x2="3" y2="14"/><line x1="21" y1="18" x2="7" y2="18"/>'),
    alignJustify: svg('<line x1="21" y1="10" x2="3" y2="10"/><line x1="21" y1="6" x2="3" y2="6"/><line x1="21" y1="14" x2="3" y2="14"/><line x1="21" y1="18" x2="3" y2="18"/>'),
    ul: svg('<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>'),
    ol: svg('<line x1="10" y1="6" x2="21" y2="6"/><line x1="10" y1="12" x2="21" y2="12"/><line x1="10" y1="18" x2="21" y2="18"/><path d="M4 6h1v4"/><path d="M4 10h2"/><path d="M6 18H4c0-1 2-2 2-3s-1-1.5-2-1"/>'),
    indent: svg('<polyline points="11 17 6 12 11 7"/><polyline points="18 17 13 12 18 7"/>'),
    outdent: svg('<polyline points="13 17 18 12 13 7"/><polyline points="6 17 11 12 6 7"/>'),
    link: svg('<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>'),
    unlink: svg('<line x1="18.84" y1="5.16" x2="5.16" y2="18.84"/><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>'),
    image: svg('<rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>'),
    video: svg('<polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/>'),
    table: svg('<rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/><line x1="9" y1="3" x2="9" y2="21"/><line x1="15" y1="3" x2="15" y2="21"/>'),
    hr: svg('<line x1="3" y1="12" x2="21" y2="12"/><line x1="7" y1="12" x2="7.01" y2="12"/><line x1="12" y1="12" x2="12.01" y2="12"/><line x1="17" y1="12" x2="17.01" y2="12"/>'),
    blockquote: svg('<path d="M3 21c3 0 7-1 7-8V5c0-1.25-.756-2.017-2-2H4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2 1 0 1 0 1 1v1c0 1-1 2-2 2s-1 .008-1 1.031V20c0 1 0 1 1 1z"/><path d="M15 21c3 0 7-1 7-8V5c0-1.25-.757-2.017-2-2h-4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2h.75c0 2.25.25 4-2.75 4v3c0 1 0 1 1 1z"/>'),
    code: svg('<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>'),
    undo: svg('<polyline points="9 14 4 9 9 4"/><path d="M20 20v-7a4 4 0 0 0-4-4H4"/>'),
    redo: svg('<polyline points="15 14 20 9 15 4"/><path d="M4 20v-7a4 4 0 0 1 4-4h12"/>'),
    codeview: svg('<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>'),
    fullscreen: svg('<path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/>'),
    exitFullscreen: svg('<path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3"/>'),
    font: svg('<polyline points="4 7 4 4 20 4 20 7"/><line x1="9" y1="20" x2="15" y2="20"/><line x1="12" y1="4" x2="12" y2="20"/>'),
    color: svg('<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="4" fill="currentColor" stroke="none"/>'),
    fontsize: svg('<path d="M4 7V4h16v3"/><path d="M9 20h6"/><path d="M12 4v16"/>'),
    style: svg('<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>'),
    align: svg('<line x1="21" y1="10" x2="3" y2="10"/><line x1="21" y1="6" x2="3" y2="6"/><line x1="21" y1="14" x2="3" y2="14"/><line x1="21" y1="18" x2="3" y2="18"/>'),
    help: svg('<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/>'),
    close: svg('<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>'),
    check: svg('<polyline points="20 6 9 17 4 12"/>'),
    chevronDown: svg('<polyline points="6 9 12 15 18 9"/>'),
    plus: svg('<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>'),
    minus: svg('<line x1="5" y1="12" x2="19" y2="12"/>'),
    upload: svg('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>'),
    external: svg('<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>'),
    eye: svg('<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>'),
    lock: svg('<rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>')
  };
  function getIcon(name) {
    return icons[name] || icons.help;
  }

  // src/toolbar.ts
  var DEFAULT_TOOLBAR = [
    ["undo", "redo"],
    ["style", "font", "fontsize", "color"],
    ["bold", "italic", "underline", "strikethrough", "subscript", "superscript", "reference", "clear"],
    ["align", "ul", "ol", "indent", "outdent"],
    ["link", "image", "video", "table", "hr"],
    ["blockquote", "code"],
    ["codeview", "fullscreen"]
  ];
  var FLOATING_TOOLBAR = [
    "bold",
    "italic",
    "underline",
    "strikethrough",
    "link",
    "reference",
    "color",
    "fontsize",
    "style"
  ];
  var LITE_TOOLBAR = [
    ["undo", "redo"],
    ["bold", "italic", "underline"],
    ["ul", "ol"],
    ["link", "clear"]
  ];
  var LITE_FLOATING_TOOLBAR = ["bold", "italic", "underline", "link"];
  var BUTTON_DEFS = {
    bold: { icon: "bold", label: "Bold", title: "Bold (Ctrl+B)", shortcut: "Ctrl+B" },
    italic: { icon: "italic", label: "Italic", title: "Italic (Ctrl+I)", shortcut: "Ctrl+I" },
    underline: { icon: "underline", label: "Underline", title: "Underline (Ctrl+U)", shortcut: "Ctrl+U" },
    strikethrough: { icon: "strikethrough", label: "Strikethrough", title: "Strikethrough" },
    subscript: { icon: "subscript", label: "Subscript", title: "Subscript" },
    reference: { icon: "reference", label: "Insert reference", title: "Insert citation and reference" },
    superscript: { icon: "superscript", label: "Superscript", title: "Superscript" },
    clear: { icon: "clear", label: "Clear formatting", title: "Clear formatting" },
    ul: { icon: "ul", label: "Bulleted list", title: "Bulleted list" },
    ol: { icon: "ol", label: "Numbered list", title: "Numbered list" },
    indent: { icon: "indent", label: "Indent", title: "Indent (Tab)" },
    outdent: { icon: "outdent", label: "Outdent", title: "Outdent (Shift+Tab)" },
    link: { icon: "link", label: "Insert link", title: "Insert link (Ctrl+K)" },
    unlink: { icon: "unlink", label: "Remove link", title: "Remove link" },
    image: { icon: "image", label: "Insert image", title: "Insert image" },
    video: { icon: "video", label: "Insert video", title: "Insert video (YouTube/Vimeo)" },
    table: { icon: "table", label: "Insert table", title: "Insert table" },
    hr: { icon: "hr", label: "Horizontal line", title: "Horizontal line" },
    blockquote: { icon: "blockquote", label: "Blockquote", title: "Blockquote" },
    code: { icon: "code", label: "Code block", title: "Code block" },
    undo: { icon: "undo", label: "Undo", title: "Undo (Ctrl+Z)" },
    redo: { icon: "redo", label: "Redo", title: "Redo (Ctrl+Y)" },
    codeview: { icon: "codeview", label: "Code view", title: "Code view (HTML)" },
    fullscreen: { icon: "fullscreen", label: "Fullscreen", title: "Fullscreen" },
    help: { icon: "help", label: "Help", title: "Help & shortcuts" }
  };
  function makeButton(name, cb) {
    const def = BUTTON_DEFS[name] || { icon: name, label: name, title: name };
    const btn = el("button", {
      type: "button",
      class: "visual-weaver-btn",
      "data-command": name,
      "aria-label": def.label,
      title: def.title
    });
    btn.innerHTML = getIcon(def.icon);
    btn.addEventListener("mousedown", (e) => e.preventDefault());
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      handleButton(name, cb);
    });
    return btn;
  }
  function handleButton(name, cb) {
    switch (name) {
      case "link":
      case "image":
      case "video":
      case "table":
      case "reference":
        cb.onOpenModal(name);
        break;
      case "codeview":
        cb.onToggleCodeView();
        break;
      case "fullscreen":
        cb.onToggleFullscreen();
        break;
      case "help":
        cb.onHelp();
        break;
      case "hr":
        cb.onCommand("insertHorizontalRule");
        break;
      case "blockquote":
        cb.onCommand("formatBlock", "blockquote");
        break;
      case "code":
        cb.onCommand("formatBlock", "pre");
        break;
      case "clear":
        cb.onCommand("removeFormat");
        break;
      case "strikethrough":
        cb.onCommand("strikeThrough");
        break;
      default:
        cb.onCommand(name);
        break;
    }
  }
  function makeDropdown(name, cb) {
    const opts = cb.getOptions();
    const wrap = el("div", { class: "visual-weaver-dropdown", "data-dropdown": name });
    const def = BUTTON_DEFS[name] || { icon: name, label: name, title: name };
    const toggle = el("button", {
      type: "button",
      class: "visual-weaver-btn visual-weaver-dropdown-toggle",
      "aria-haspopup": "true",
      "aria-expanded": "false",
      title: def.title || name
    });
    toggle.innerHTML = `${getIcon(def.icon)}<span class="visual-weaver-caret">${getIcon("chevronDown")}</span>`;
    toggle.addEventListener("mousedown", (e) => e.preventDefault());
    toggle.addEventListener("click", (e) => {
      e.stopPropagation();
      const isOpen = wrap.classList.contains("visual-weaver-open");
      closeAllDropdowns();
      if (!isOpen) {
        wrap.classList.add("visual-weaver-open");
        toggle.setAttribute("aria-expanded", "true");
      }
    });
    const menu = el("div", { class: "visual-weaver-dropdown-menu", role: "menu" });
    if (name === "style") {
      const styles = [
        ["p", "Paragraph", "p"],
        ["h1", "Heading 1", "h1"],
        ["h2", "Heading 2", "h2"],
        ["h3", "Heading 3", "h3"],
        ["h4", "Heading 4", "h4"],
        ["h5", "Heading 5", "h5"],
        ["h6", "Heading 6", "h6"],
        ["blockquote", "Blockquote", "blockquote"],
        ["pre", "Code", "pre"]
      ];
      for (const [value, label, tag] of styles) {
        const item = el("button", { type: "button", class: "visual-weaver-dropdown-item", role: "menuitem", "data-value": value });
        item.innerHTML = `<${tag} style="margin:0;font-size:${tag === "p" ? "14px" : tag === "h1" ? "22px" : tag === "h2" ? "19px" : "16px"};font-weight:600">${label}</${tag}>`;
        item.addEventListener("mousedown", (e) => e.preventDefault());
        item.addEventListener("click", () => {
          cb.onCommand("formatBlock", value);
          closeAllDropdowns();
        });
        menu.appendChild(item);
      }
    } else if (name === "font") {
      const fonts = opts.fontNames || FONT_NAMES;
      for (const font of fonts) {
        const item = el("button", { type: "button", class: "visual-weaver-dropdown-item", role: "menuitem", "data-value": font });
        item.style.fontFamily = font;
        item.textContent = font;
        item.addEventListener("mousedown", (e) => e.preventDefault());
        item.addEventListener("click", () => {
          cb.onCommand("fontName", font);
          closeAllDropdowns();
        });
        menu.appendChild(item);
      }
    } else if (name === "fontsize") {
      const sizes = opts.fontSizes || FONT_SIZES;
      for (const size of sizes) {
        const item = el("button", { type: "button", class: "visual-weaver-dropdown-item", role: "menuitem", "data-value": size });
        item.innerHTML = `<span style="font-size:${size}">${size}</span>`;
        item.addEventListener("mousedown", (e) => e.preventDefault());
        item.addEventListener("click", () => {
          cb.onCommand("fontSize", size);
          closeAllDropdowns();
        });
        menu.appendChild(item);
      }
    } else if (name === "color") {
      const colors = opts.colors || DEFAULT_COLORS;
      const bgColors = opts.backgroundColors || DEFAULT_COLORS;
      const label = el("div", { class: "visual-weaver-color-label" }, ["Text color"]);
      menu.appendChild(label);
      const grid2 = el("div", { class: "visual-weaver-color-grid" });
      for (const color of colors) {
        const swatch = el("button", { type: "button", class: "visual-weaver-color-swatch", title: color, "data-value": color });
        swatch.style.background = color;
        swatch.addEventListener("mousedown", (e) => e.preventDefault());
        swatch.addEventListener("click", () => {
          cb.onCommand("foreColor", color);
          closeAllDropdowns();
        });
        grid2.appendChild(swatch);
      }
      menu.appendChild(grid2);
      const label2 = el("div", { class: "visual-weaver-color-label" }, ["Highlight"]);
      menu.appendChild(label2);
      const grid22 = el("div", { class: "visual-weaver-color-grid" });
      for (const color of bgColors) {
        const swatch = el("button", { type: "button", class: "visual-weaver-color-swatch", title: color, "data-value": color });
        swatch.style.background = color;
        swatch.addEventListener("mousedown", (e) => e.preventDefault());
        swatch.addEventListener("click", () => {
          cb.onCommand("backColor", color);
          closeAllDropdowns();
        });
        grid22.appendChild(swatch);
      }
      menu.appendChild(grid22);
      const customRow = el("div", { class: "visual-weaver-custom-color" });
      const input = el("input", { type: "color", class: "visual-weaver-color-input" });
      input.value = "#000000";
      input.addEventListener("mousedown", (e) => e.preventDefault());
      input.addEventListener("change", () => {
        cb.onCommand("foreColor", input.value);
        closeAllDropdowns();
      });
      customRow.appendChild(input);
      customRow.appendChild(el("span", {}, ["Custom color"]));
      menu.appendChild(customRow);
    } else if (name === "align") {
      const aligns = [
        ["justifyLeft", "alignLeft", "Align left"],
        ["justifyCenter", "alignCenter", "Align center"],
        ["justifyRight", "alignRight", "Align right"],
        ["justifyFull", "alignJustify", "Justify"]
      ];
      for (const [cmd, icon, label] of aligns) {
        const item = el("button", { type: "button", class: "visual-weaver-dropdown-item", role: "menuitem", "data-value": cmd });
        item.innerHTML = `${getIcon(icon)}<span>${label}</span>`;
        item.addEventListener("mousedown", (e) => e.preventDefault());
        item.addEventListener("click", () => {
          cb.onCommand(cmd);
          closeAllDropdowns();
        });
        menu.appendChild(item);
      }
    }
    wrap.appendChild(toggle);
    wrap.appendChild(menu);
    return wrap;
  }
  function closeAllDropdowns(root = document) {
    root.querySelectorAll(".visual-weaver-dropdown.visual-weaver-open").forEach((d) => {
      d.classList.remove("visual-weaver-open");
      const t = d.querySelector(".visual-weaver-dropdown-toggle");
      if (t) t.setAttribute("aria-expanded", "false");
    });
  }
  function buildToolbar(cb, groups) {
    const toolbar = el("div", { class: "visual-weaver-toolbar", role: "toolbar", "aria-label": "Formatting toolbar" });
    const dropdownNames = /* @__PURE__ */ new Set(["style", "font", "fontsize", "color", "align"]);
    groups.forEach((group, gi) => {
      const groupEl = el("div", { class: "visual-weaver-toolbar-group" });
      for (const name of group) {
        if (dropdownNames.has(name)) {
          groupEl.appendChild(makeDropdown(name, cb));
        } else {
          groupEl.appendChild(makeButton(name, cb));
        }
      }
      toolbar.appendChild(groupEl);
      if (gi < groups.length - 1) {
        toolbar.appendChild(el("div", { class: "visual-weaver-toolbar-divider", "aria-hidden": "true" }));
      }
    });
    document.addEventListener("click", (e) => {
      if (!e.target.closest(".visual-weaver-dropdown")) closeAllDropdowns();
    });
    return toolbar;
  }
  function buildFloatingToolbar(cb, buttons) {
    const toolbar = el("div", { class: "visual-weaver-floating-toolbar", role: "toolbar", "aria-label": "Floating formatting toolbar" });
    const dropdownNames = /* @__PURE__ */ new Set(["style", "font", "fontsize", "color", "align"]);
    for (const name of buttons) {
      if (dropdownNames.has(name)) toolbar.appendChild(makeDropdown(name, cb));
      else toolbar.appendChild(makeButton(name, cb));
    }
    return toolbar;
  }
  function updateActiveStates(root) {
    const map = {
      bold: "bold",
      italic: "italic",
      underline: "underline",
      strikethrough: "strikeThrough",
      subscript: "subscript",
      superscript: "superscript",
      ul: "insertUnorderedList",
      ol: "insertOrderedList"
    };
    for (const [btnName, cmd] of Object.entries(map)) {
      const btn = root.querySelector(`[data-command="${btnName}"]`);
      if (!btn) continue;
      let active = false;
      try {
        active = document.queryCommandState(cmd);
      } catch {
        active = false;
      }
      btn.classList.toggle("visual-weaver-active", active);
      btn.setAttribute("aria-pressed", String(active));
    }
    const selection = window.getSelection();
    const anchor = selection?.anchorNode;
    const element = anchor instanceof Element ? anchor : anchor?.parentElement;
    for (const [name, tag] of [["blockquote", "blockquote"], ["code", "pre"]]) {
      const active = !!element?.closest(tag);
      root.querySelectorAll(`[data-command="${name}"]`).forEach((btn) => {
        btn.classList.toggle("visual-weaver-active", active);
        btn.setAttribute("aria-pressed", String(active));
      });
    }
    const alignMap = {
      justifyLeft: "justifyLeft",
      justifyCenter: "justifyCenter",
      justifyRight: "justifyRight",
      justifyFull: "justifyFull"
    };
    for (const [cmd] of Object.entries(alignMap)) {
      try {
        if (document.queryCommandState(cmd)) {
          root.querySelectorAll('.visual-weaver-dropdown[data-dropdown="align"] .visual-weaver-dropdown-item').forEach((item) => {
            item.classList.toggle("visual-weaver-active", item.dataset.value === cmd);
          });
        }
      } catch {
      }
    }
  }

  // src/floating.ts
  var FloatingToolbarController = class {
    constructor(toolbar, root, editable) {
      this.visible = false;
      this.raf = 0;
      this.toolbar = toolbar;
      this.root = root;
      this.editable = editable;
      this.toolbar.style.display = "none";
      this.toolbar.setAttribute("aria-hidden", "true");
    }
    show() {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
        this.hide();
        return;
      }
      const range = sel.getRangeAt(0);
      if (!this.editable.contains(range.commonAncestorContainer)) {
        this.hide();
        return;
      }
      const rect = range.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) {
        this.hide();
        return;
      }
      const rootRect = this.root.getBoundingClientRect();
      const container = this.editable.getBoundingClientRect();
      const topEdge = Math.max(0, rootRect.top, container.top);
      const bottomEdge = Math.min(window.innerHeight, rootRect.bottom, container.bottom);
      if (rect.bottom <= topEdge || rect.top >= bottomEdge || rect.right <= Math.max(0, container.left) || rect.left >= Math.min(window.innerWidth, container.right)) {
        this.hide();
        return;
      }
      this.toolbar.style.display = "flex";
      this.visible = true;
      const width = this.toolbar.offsetWidth;
      const height = this.toolbar.offsetHeight;
      const above = rect.top - topEdge - 8;
      const below = bottomEdge - rect.bottom - 8;
      if (above < height && below < height) {
        this.hide();
        return;
      }
      const placeAbove = above >= height && (below < height || above >= below);
      const top = placeAbove ? rect.top - height - 8 : rect.bottom + 8;
      const left = clamp(rect.left + rect.width / 2 - width / 2, Math.max(0, rootRect.left) + 4, Math.min(window.innerWidth, rootRect.right) - width - 4);
      this.toolbar.classList.toggle("visual-weaver-floating-above", placeAbove);
      this.toolbar.style.left = `${left - rootRect.left + this.root.scrollLeft}px`;
      this.toolbar.style.top = `${top - rootRect.top + this.root.scrollTop}px`;
      this.toolbar.setAttribute("aria-hidden", "false");
      this.visible = true;
    }
    hide() {
      if (!this.visible) return;
      this.toolbar.style.display = "none";
      this.toolbar.setAttribute("aria-hidden", "true");
      this.visible = false;
    }
    isVisible() {
      return this.visible;
    }
    scheduleShow() {
      cancelAnimationFrame(this.raf);
      this.raf = requestAnimationFrame(() => this.show());
    }
    destroy() {
      cancelAnimationFrame(this.raf);
      this.hide();
    }
  };

  // src/modals.ts
  var ModalManager = class {
    constructor(cb) {
      this.overlay = null;
      this.lastFocus = null;
      this.cb = cb;
    }
    open(type, selectedText = "") {
      this.close();
      this.lastFocus = document.activeElement;
      const overlay = el("div", { class: "visual-weaver-modal-overlay", role: "dialog", "aria-modal": "true" });
      const dialog = el("div", { class: "visual-weaver-modal" });
      const header = el("div", { class: "visual-weaver-modal-header" });
      const titles = {
        link: "Insert link",
        image: "Insert image",
        video: "Insert video",
        table: "Insert table",
        reference: "Insert reference",
        help: "Help & keyboard shortcuts"
      };
      header.appendChild(el("h3", { class: "visual-weaver-modal-title" }, [titles[type]]));
      const closeBtn = el("button", { type: "button", class: "visual-weaver-modal-close", "aria-label": "Close" });
      closeBtn.innerHTML = getIcon("close");
      closeBtn.addEventListener("click", () => this.close());
      header.appendChild(closeBtn);
      dialog.appendChild(header);
      const body = el("div", { class: "visual-weaver-modal-body" });
      dialog.appendChild(body);
      if (type === "link") this.buildLinkForm(body, selectedText);
      else if (type === "image") this.buildImageForm(body);
      else if (type === "video") this.buildVideoForm(body);
      else if (type === "table") this.buildTableForm(body);
      else if (type === "reference") this.buildReferenceForm(body, selectedText);
      else if (type === "help") this.buildHelp(body);
      overlay.appendChild(dialog);
      overlay.addEventListener("mousedown", (e) => {
        if (e.target === overlay) this.close();
      });
      overlay.addEventListener("keydown", (e) => {
        if (e.key === "Escape") this.close();
      });
      document.body.appendChild(overlay);
      this.overlay = overlay;
      const firstInput = overlay.querySelector("input, select, button:not(.visual-weaver-modal-close)");
      firstInput?.focus();
    }
    close() {
      const restoreFocus = this.overlay?.contains(document.activeElement);
      if (this.overlay) {
        this.overlay.remove();
        this.overlay = null;
      }
      if (restoreFocus && this.lastFocus && document.contains(this.lastFocus)) {
        this.lastFocus.focus();
      }
      this.lastFocus = null;
    }
    isOpen() {
      return !!this.overlay;
    }
    footer(body, onSubmit, submitLabel = "Insert") {
      const footer = el("div", { class: "visual-weaver-modal-footer" });
      const cancel = el("button", { type: "button", class: "visual-weaver-btn-secondary" }, ["Cancel"]);
      cancel.addEventListener("click", () => this.close());
      const submit = el("button", { type: "button", class: "visual-weaver-btn-primary" }, [submitLabel]);
      submit.addEventListener("click", onSubmit);
      footer.appendChild(cancel);
      footer.appendChild(submit);
      body.appendChild(footer);
      return submit;
    }
    field(label, input) {
      const wrap = el("div", { class: "visual-weaver-field" });
      wrap.appendChild(el("label", { class: "visual-weaver-field-label" }, [label, input]));
      return wrap;
    }
    buildReferenceForm(body, number) {
      const num = el("input", { type: "text", inputmode: "numeric", class: "visual-weaver-input" });
      num.value = number;
      const citation = el("input", { type: "text", class: "visual-weaver-input", placeholder: "A Brief History of Time \u2014 Stephen Hawking" });
      const url = el("input", { type: "url", class: "visual-weaver-input", placeholder: "https://example.com/source" });
      const error = el("p", { class: "visual-weaver-error", role: "alert" });
      error.hidden = true;
      body.append(this.field("Reference number", num), this.field("Reference text", citation), this.field("Source URL (optional)", url), error);
      const submit = () => {
        const message = this.cb.onInsertReference(num.value.trim(), citation.value.trim(), url.value.trim());
        if (!message) {
          this.close();
          return;
        }
        error.textContent = message;
        error.hidden = false;
      };
      this.footer(body, submit, "Insert reference");
      body.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && e.target instanceof HTMLInputElement) {
          e.preventDefault();
          submit();
        }
      });
    }
    buildLinkForm(body, selectedText) {
      const urlInput = el("input", { type: "url", class: "visual-weaver-input", placeholder: "https://example.com" });
      const textInput = el("input", { type: "text", class: "visual-weaver-input", placeholder: "Link text" });
      textInput.value = selectedText;
      const checkWrap = el("label", { class: "visual-weaver-check" });
      const check = el("input", { type: "checkbox" });
      check.checked = true;
      checkWrap.appendChild(check);
      checkWrap.appendChild(el("span", {}, ["Open in new tab"]));
      body.appendChild(this.field("URL", urlInput));
      body.appendChild(this.field("Text", textInput));
      body.appendChild(checkWrap);
      const error = el("div", { class: "visual-weaver-error", style: "display:none" });
      body.appendChild(error);
      const submit = () => {
        let url = urlInput.value.trim();
        if (!url) {
          error.textContent = "Please enter a URL.";
          error.style.display = "block";
          return;
        }
        if (!/^https?:\/\//i.test(url) && !/^mailto:/i.test(url)) url = `https://${url}`;
        if (!isUrl(url)) {
          error.textContent = "That URL does not look valid.";
          error.style.display = "block";
          return;
        }
        this.cb.onInsertLink(url, textInput.value.trim() || url, check.checked);
        this.close();
      };
      urlInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") submit();
      });
      this.footer(body, submit, "Insert link");
    }
    buildImageForm(body) {
      const input = (type, placeholder) => el("input", { type, class: "visual-weaver-input", placeholder });
      const url = input("text", "https://example.com/image.jpg");
      const alt = input("text", "Describe the image");
      const caption = input("text", "Optional visible caption");
      const file = input("file", "");
      file.accept = "image/*";
      const preview = el("div", { class: "visual-weaver-preview" });
      const status = el("p", { class: "visual-weaver-status", role: "status" });
      body.append(this.field("Image URL", url), this.field("Alt text", alt), this.field("Caption", caption), this.field("Or upload a file", file), preview, status);
      let verified = null;
      let request = 0;
      const submit = this.footer(body, () => {
        if (!verified || submit.disabled) return;
        this.cb.onInsertImage(verified, alt.value.trim(), caption.value.trim());
        this.close();
      }, "Insert image");
      submit.disabled = true;
      const clear = (text) => {
        verified = null;
        submit.disabled = true;
        preview.replaceChildren();
        status.textContent = text;
        return ++request;
      };
      const show = () => {
        const candidate = url.value.trim();
        const source = candidate && imageSource(candidate);
        const id = clear(source ? "Loading image preview\u2026" : "Enter a valid image URL or choose a file.");
        if (!source) return;
        const img = el("img", { alt: "Image preview" });
        img.onload = () => {
          if (id !== request || !body.isConnected || !img.naturalWidth) return;
          verified = source;
          submit.disabled = false;
          status.textContent = "Image preview ready.";
        };
        img.onerror = () => {
          if (id === request) clear("Image preview unavailable. Check the URL or choose another file.");
        };
        preview.append(img);
        img.src = source;
      };
      url.addEventListener("input", show);
      file.addEventListener("change", async () => {
        const selected = file.files?.[0];
        if (!selected) return;
        url.value = "";
        const id = clear("Preparing image preview\u2026");
        try {
          const source = this.cb.onUploadImage ? await this.cb.onUploadImage(selected) : await fileToDataUrl(selected);
          if (id !== request || !body.isConnected) return;
          url.value = source;
          show();
        } catch {
          if (id === request) clear("Could not prepare the image. Try another file or URL.");
        }
      });
    }
    buildVideoForm(body) {
      const url = el("input", { type: "url", class: "visual-weaver-input", placeholder: "Public YouTube, Vimeo or Facebook URL" });
      const load = el("button", { type: "button", class: "visual-weaver-btn-secondary" }, ["Load preview"]);
      const preview = el("div", { class: "visual-weaver-preview" });
      const status = el("p", { class: "visual-weaver-status", role: "status" }, ["Load the preview and verify that the video plays before inserting."]);
      const confirm = el("input", { type: "checkbox" });
      confirm.disabled = true;
      const label = el("label", { class: "visual-weaver-check" }, [confirm, "I verified that this preview plays"]);
      body.append(this.field("Video URL", url), load, preview, status, label);
      let candidate = "";
      const submit = this.footer(body, () => {
        if (submit.disabled || !candidate || candidate !== url.value.trim()) return;
        this.cb.onInsertVideo(candidate);
        this.close();
      }, "Insert video");
      const reset = () => {
        candidate = "";
        confirm.checked = false;
        confirm.disabled = true;
        submit.disabled = true;
        preview.replaceChildren();
      };
      reset();
      url.addEventListener("input", () => {
        reset();
        status.textContent = "Load the preview to continue.";
      });
      load.addEventListener("click", () => {
        reset();
        const original = url.value.trim();
        const embed = videoEmbedUrl(original);
        if (!embed) {
          status.textContent = "Enter a supported public video URL.";
          return;
        }
        const frame = el("iframe", { title: "Video preview", allowfullscreen: "", referrerpolicy: "strict-origin-when-cross-origin" });
        status.textContent = "Loading video preview\u2026";
        const timeout = window.setTimeout(() => {
          if (frame.isConnected) {
            reset();
            status.textContent = "Video preview timed out. Try loading it again.";
          }
        }, 15e3);
        frame.addEventListener("load", () => {
          window.clearTimeout(timeout);
          if (!frame.isConnected) return;
          candidate = original;
          confirm.disabled = false;
          status.textContent = "Try playing the video. If it is blocked or unavailable, leave the box unchecked.";
        });
        frame.addEventListener("error", () => {
          window.clearTimeout(timeout);
          if (frame.isConnected) {
            reset();
            status.textContent = "Video preview unavailable.";
          }
        });
        frame.src = embed;
        preview.append(frame);
      });
      confirm.addEventListener("change", () => {
        submit.disabled = !candidate || !confirm.checked || confirm.disabled;
      });
      url.addEventListener("keydown", (e) => {
        if (e.key === "Enter") load.click();
      });
    }
    buildTableForm(body) {
      const rowsInput = el("input", { type: "number", class: "visual-weaver-input", min: "1", max: "20", value: "3" });
      const colsInput = el("input", { type: "number", class: "visual-weaver-input", min: "1", max: "10", value: "3" });
      const headCheck = el("input", { type: "checkbox" });
      headCheck.checked = true;
      const checkWrap = el("label", { class: "visual-weaver-check" });
      checkWrap.appendChild(headCheck);
      checkWrap.appendChild(el("span", {}, ["First row is header"]));
      const sizeFields = el("div", { class: "visual-weaver-table-size-fields" }, [this.field("Rows", rowsInput), this.field("Columns", colsInput)]);
      const grid2 = el("div", { class: "visual-weaver-table-picker", role: "group", "aria-label": "Choose table size visually" });
      const hint = el("p", { class: "visual-weaver-hint" }, ["Choose a size below or enter the dimensions above."]);
      const status = el("p", { class: "visual-weaver-status visual-weaver-table-picker-status", role: "status" });
      const maxRows = 8, maxCols = 10;
      const cells = [];
      let focusIndex = 0;
      const read = (input) => Math.min(Number(input.max), Math.max(1, Math.trunc(input.valueAsNumber) || 1));
      const setTab = (index) => {
        const flat = cells.flat();
        flat[focusIndex].tabIndex = -1;
        focusIndex = index;
        flat[index].tabIndex = 0;
      };
      const paint = (previewRows, previewCols) => {
        const rows = read(rowsInput), cols = read(colsInput);
        const r = previewRows ?? rows, c = previewCols ?? cols;
        status.textContent = `${r} rows \xD7 ${c} columns${previewRows ? " (preview)" : ""}`;
        cells.forEach((line, y) => line.forEach((button, x) => {
          button.classList.toggle("visual-weaver-table-picker-filled", y < r && x < c);
          button.setAttribute("aria-pressed", String(y + 1 === rows && x + 1 === cols));
        }));
      };
      for (let y = 0; y < maxRows; y++) {
        const line = [];
        cells.push(line);
        for (let x = 0; x < maxCols; x++) {
          const button = el("button", { type: "button", "aria-label": `${y + 1} ${y === 0 ? "row" : "rows"} by ${x + 1} ${x === 0 ? "column" : "columns"}` });
          button.tabIndex = -1;
          button.addEventListener("pointerenter", () => paint(y + 1, x + 1));
          button.addEventListener("focus", () => {
            setTab(y * maxCols + x);
            paint(y + 1, x + 1);
          });
          button.addEventListener("click", () => {
            rowsInput.value = String(y + 1);
            colsInput.value = String(x + 1);
            setTab(y * maxCols + x);
            paint();
          });
          button.addEventListener("keydown", (event) => {
            const moves = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
            const move = moves[event.key];
            if (!move) return;
            event.preventDefault();
            cells[Math.min(maxRows - 1, Math.max(0, y + move[0]))][Math.min(maxCols - 1, Math.max(0, x + move[1]))].focus();
          });
          line.push(button);
          grid2.append(button);
        }
      }
      const sync = () => {
        setTab((Math.min(maxRows, read(rowsInput)) - 1) * maxCols + Math.min(maxCols, read(colsInput)) - 1);
        paint();
      };
      for (const input of [rowsInput, colsInput]) input.addEventListener("input", sync);
      grid2.addEventListener("pointerleave", () => paint());
      grid2.addEventListener("focusout", (event) => {
        if (!grid2.contains(event.relatedTarget)) paint();
      });
      body.append(sizeFields, hint, grid2, status, checkWrap);
      sync();
      const submit = () => {
        this.cb.onInsertTable(read(rowsInput), read(colsInput), headCheck.checked);
        this.close();
      };
      this.footer(body, submit, "Insert table");
    }
    buildHelp(body) {
      const rows = [
        ["Ctrl / Cmd + B", "Bold"],
        ["Ctrl / Cmd + I", "Italic"],
        ["Ctrl / Cmd + U", "Underline"],
        ["Ctrl / Cmd + Shift + X", "Strikethrough"],
        ["Ctrl / Cmd + Shift + .", "Superscript"],
        ["Ctrl / Cmd + Shift + ,", "Subscript"],
        ["Ctrl / Cmd + K", "Insert link"],
        ["Ctrl / Cmd + Z / Y", "Undo / Redo"],
        ["Enter", "New paragraph"],
        ["Select text", "Floating toolbar appears (in floating/both mode)"]
      ];
      const table = el("table", { class: "visual-weaver-help-table" });
      for (const [key, desc] of rows) {
        const tr = el("tr");
        tr.appendChild(el("td", {}, [key]));
        tr.appendChild(el("td", {}, [desc]));
        table.appendChild(tr);
      }
      body.appendChild(table);
      body.appendChild(el("p", { class: "visual-weaver-hint" }, ["Visual Weaver is free & open source (MIT). Zero dependencies. Works with CDN, React, Vue, Next, Nuxt, WordPress and Python."]));
    }
  };

  // src/table-grid.ts
  function grid(table) {
    const rows = Array.from(table.rows);
    const slots = rows.map(() => []);
    const positions = /* @__PURE__ */ new Map();
    rows.forEach((row, r) => {
      let limit = r + 1;
      while (limit < rows.length && rows[limit].parentElement === row.parentElement) limit++;
      let c = 0;
      for (const cell of Array.from(row.cells)) {
        while (slots[r][c]) c++;
        const end = cell.rowSpan === 0 ? limit : Math.min(limit, r + cell.rowSpan);
        positions.set(cell, { row: r, end, col: c });
        for (let y = r; y < end; y++) for (let x = c; x < c + cell.colSpan; x++) slots[y][x] = cell;
        c += cell.colSpan;
      }
    });
    return { rows, slots, positions, width: Math.max(1, ...slots.map((row) => row.length)) };
  }
  function blank(header) {
    const cell = document.createElement(header ? "th" : "td");
    cell.append(document.createElement("br"));
    return cell;
  }
  function addTableRow(table, cell) {
    const { rows, slots, positions, width } = grid(table);
    const current = positions.get(cell);
    if (!current) return null;
    const row = rows[current.row];
    const at = current.row + 1;
    const covered = /* @__PURE__ */ new Set();
    for (const [item, pos] of positions) {
      if (pos.row >= at || rows[pos.row].parentElement !== row.parentElement) continue;
      if (pos.end <= at && item.rowSpan !== 0) continue;
      if (item.rowSpan !== 0) item.rowSpan++;
      for (let col = pos.col; col < pos.col + item.colSpan; col++) covered.add(col);
    }
    const newRow = document.createElement("tr");
    let focus = null;
    for (let col = 0; col < width; col++) {
      if (covered.has(col)) continue;
      const added = blank(row.parentElement?.tagName === "THEAD" || slots[current.row][col]?.tagName === "TH");
      newRow.append(added);
      if (!focus || col === current.col) focus = added;
    }
    row.after(newRow);
    return focus ?? cell;
  }
  function addTableColumn(table, cell) {
    const { rows, slots, positions } = grid(table);
    const current = positions.get(cell);
    if (!current) return null;
    const at = current.col + cell.colSpan;
    const extended = /* @__PURE__ */ new Set();
    let focus = null;
    rows.forEach((row, r) => {
      const left = slots[r][at - 1];
      if (left && slots[r][at] === left) {
        if (!extended.has(left)) {
          left.colSpan++;
          extended.add(left);
        }
        return;
      }
      const before = Array.from(row.cells).find((item) => (positions.get(item)?.col ?? 0) >= at);
      const added = blank(row.parentElement?.tagName === "THEAD" || left?.tagName === "TH");
      row.insertBefore(added, before ?? null);
      if (r === current.row) focus = added;
    });
    return focus ?? cell;
  }

  // src/resize.ts
  function resizeHandle(label, read, apply, finish, vertical = false) {
    const button = el("button", { type: "button", "aria-label": label, title: `${label} \xB7 drag or use arrow keys` }, [vertical ? "\u283F" : "\u2194"]);
    button.addEventListener("pointerdown", (event) => {
      if (event.button !== 0) return;
      event.preventDefault();
      button.focus({ preventScroll: true });
      const start = vertical ? event.clientY : event.clientX;
      const size = read();
      let changed = false;
      button.setPointerCapture(event.pointerId);
      const move = (e) => {
        if (e.pointerId !== event.pointerId) return;
        const delta = (vertical ? e.clientY : e.clientX) - start;
        if (!delta && !changed) return;
        changed = true;
        apply(size + delta);
      };
      const end = (e) => {
        if (e.pointerId !== event.pointerId) return;
        button.removeEventListener("pointermove", move);
        button.removeEventListener("lostpointercapture", end);
        if (changed) finish();
      };
      button.addEventListener("pointermove", move);
      button.addEventListener("lostpointercapture", end);
    });
    button.addEventListener("keydown", (event) => {
      const [less, more] = vertical ? ["ArrowUp", "ArrowDown"] : ["ArrowLeft", "ArrowRight"];
      if (event.key !== less && event.key !== more) return;
      event.preventDefault();
      apply(read() + (event.key === more ? 16 : -16));
      finish();
    });
    return button;
  }
  var ObjectControls = class {
    constructor(editable, root, changed) {
      this.editable = editable;
      this.root = root;
      this.changed = changed;
      this.ui = el("div", { class: "visual-weaver-object-tools", role: "group", "aria-label": "Selected object" });
      this.outline = el("div", { class: "visual-weaver-object-outline", "aria-hidden": "true" });
      this.label = el("span");
      this.object = null;
      this.cell = null;
      this.plus = el("div", { class: "visual-weaver-table-tools", role: "group", "aria-label": "Table insertion" });
      this.rowButton = this.plusButton("Add row below", "row");
      this.columnButton = this.plusButton("Add column after", "column");
      this.resize = resizeHandle("Resize selected object", () => this.object?.getBoundingClientRect().width || 0, (width) => {
        if (!this.object) return;
        const style = getComputedStyle(this.editable);
        const available = Math.max(32, this.editable.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight));
        const previousRect = this.object.getBoundingClientRect();
        this.object.style.width = `${Math.round(Math.max(32, Math.min(width, available)))}px`;
        if (this.object instanceof HTMLImageElement) this.object.style.height = "auto";
        else if (this.object instanceof HTMLTableElement) this.object.style.tableLayout = "fixed";
        else if (!this.object.matches(".visual-weaver-video-wrap")) {
          const rect = previousRect;
          if (!this.object.style.aspectRatio && rect.width && rect.height) this.object.style.aspectRatio = `${rect.width} / ${rect.height}`;
          this.object.style.height = "auto";
        }
        this.refresh();
      }, changed);
      const remove = el("button", { type: "button" }, ["Delete"]);
      remove.addEventListener("click", () => this.remove());
      this.ui.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
          this.clear();
          this.editable.focus();
        }
        if (event.key === "Delete" || event.key === "Backspace") {
          event.preventDefault();
          this.remove();
        }
      });
      this.ui.append(this.label, this.resize, remove);
      this.plus.append(this.rowButton, this.columnButton);
      this.root.append(this.outline, this.plus);
      this.plus.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
          this.clear();
          this.editable.focus();
        }
      });
      this.clear();
    }
    plusButton(label, direction) {
      const button = el("button", { type: "button", class: `visual-weaver-table-plus visual-weaver-table-plus-${direction}`, "aria-label": label, title: label }, ["+"]);
      button.addEventListener("pointerdown", (event) => event.preventDefault());
      button.addEventListener("click", () => this.add(direction));
      return button;
    }
    add(direction) {
      if (!this.cell || !this.editable.contains(this.cell) || !this.editable.isContentEditable) return;
      const table = this.cell.closest("table");
      if (!table) return;
      const next = direction === "row" ? addTableRow(table, this.cell) : addTableColumn(table, this.cell);
      if (!next) return;
      this.editable.focus({ preventScroll: true });
      const range = document.createRange();
      range.selectNodeContents(next);
      range.collapse(true);
      const selection = window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(range);
      this.select(next);
      next.scrollIntoView({ block: "nearest", inline: "nearest" });
      this.changed();
    }
    setActiveCell(target) {
      const next = target instanceof Element ? target.closest("td,th") : null;
      if (!next || !this.editable.contains(next) || !this.editable.isContentEditable || this.cell === next) return;
      this.cell = next;
      this.placePlus();
    }
    select(target, focus = false, point) {
      let object = target instanceof Element ? target.closest("img, iframe, video, .visual-weaver-video-wrap, table") : null;
      if (point && (!object || object.tagName === "TABLE")) {
        const media = Array.from(this.editable.querySelectorAll("iframe,video")).find((node) => {
          const box = node.getBoundingClientRect();
          return point.x >= box.left && point.x < box.right && point.y >= box.top && point.y < box.bottom;
        });
        if (media) object = media;
      }
      if (!object || !this.editable.contains(object) || !this.editable.isContentEditable) {
        this.clear();
        return false;
      }
      const wrapper = object.closest(".visual-weaver-video-wrap");
      this.object = wrapper && this.editable.contains(wrapper) ? wrapper : object;
      const isTable = this.object.tagName === "TABLE";
      this.label.textContent = isTable ? "Table selected" : this.object.tagName === "IMG" ? "Image selected" : "Video selected";
      this.cell = null;
      if (isTable) this.setActiveCell(target);
      this.refresh();
      if ((focus || !!point && !isTable) && !this.ui.hidden) this.resize.focus({ preventScroll: true });
      return true;
    }
    clear() {
      this.object = null;
      this.cell = null;
      this.ui.hidden = true;
      this.outline.hidden = true;
      this.plus.hidden = true;
    }
    placePlus() {
      const cell = this.cell;
      if (!cell || !this.editable.contains(cell) || !this.editable.isContentEditable) {
        this.plus.hidden = true;
        return;
      }
      const table = cell.closest("table");
      if (!table) {
        this.plus.hidden = true;
        return;
      }
      const area = this.editable.getBoundingClientRect(), rect = cell.getBoundingClientRect(), tableBox = table.getBoundingClientRect();
      if (rect.right <= area.left || rect.left >= area.right || rect.bottom <= area.top || rect.top >= area.bottom) {
        this.plus.hidden = true;
        return;
      }
      const root = this.root.getBoundingClientRect();
      const x = root.left + this.root.clientLeft, y = root.top + this.root.clientTop;
      const clamp2 = (n, min, max) => Math.min(Math.max(n, min), Math.max(min, max));
      this.plus.hidden = false;
      const rowX = clamp2(tableBox.right + 2, area.left, area.right - this.rowButton.offsetWidth - 3);
      const rowY = clamp2((rect.top + rect.bottom - this.rowButton.offsetHeight) / 2, area.top + 2, area.bottom - this.rowButton.offsetHeight - 2);
      const colX = clamp2((rect.left + rect.right - this.columnButton.offsetWidth) / 2, area.left + 2, area.right - this.columnButton.offsetWidth - 2);
      const colY = clamp2(rect.bottom - this.columnButton.offsetHeight / 2, area.top + 2, area.bottom - this.columnButton.offsetHeight - 2);
      Object.assign(this.rowButton.style, { left: `${rowX - x}px`, top: `${rowY - y}px` });
      Object.assign(this.columnButton.style, { left: `${colX - x}px`, top: `${colY - y}px` });
    }
    refresh() {
      this.placePlus();
      if (!this.object || !this.editable.contains(this.object)) {
        this.object = null;
        this.ui.hidden = true;
        this.outline.hidden = true;
        return;
      }
      const item = this.object.getBoundingClientRect();
      const area = this.editable.getBoundingClientRect();
      const root = this.root.getBoundingClientRect();
      const top = Math.max(item.top, area.top), bottom = Math.min(item.bottom, area.bottom);
      const left = Math.max(item.left, area.left), right = Math.min(item.right, area.right);
      const x = root.left + this.root.clientLeft, y = root.top + this.root.clientTop;
      this.outline.hidden = this.ui.hidden = bottom <= top || right <= left;
      if (this.ui.hidden) return;
      Object.assign(this.outline.style, { top: `${top - y}px`, left: `${left - x}px`, width: `${right - left}px`, height: `${bottom - top}px` });
      const buttonTop = top - this.ui.offsetHeight - 3 >= area.top ? top - this.ui.offsetHeight - 3 : Math.min(bottom + 3, area.bottom - this.ui.offsetHeight);
      Object.assign(this.ui.style, { top: `${buttonTop - y}px`, left: `${Math.max(area.left + 3, right - this.ui.offsetWidth) - x}px` });
    }
    remove() {
      if (!this.object || !this.editable.contains(this.object) || !this.editable.isContentEditable) {
        this.clear();
        return;
      }
      const figure = this.object instanceof HTMLImageElement ? this.object.closest("figure") : null;
      const object = figure && this.editable.contains(figure) ? figure : this.object;
      this.clear();
      this.editable.focus();
      const range = document.createRange();
      range.selectNode(object);
      const selection = window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(range);
      if (!document.execCommand("delete") || this.editable.contains(object)) object.remove();
      this.changed();
    }
  };

  // src/editor.ts
  var instanceId = 0;
  var VisualWeaver = class _VisualWeaver {
    constructor(target, options = {}) {
      this.originalTextarea = null;
      this.toolbarEl = null;
      this.floatingEl = null;
      this.floatingCtrl = null;
      this.codeViewEl = null;
      this.footerEl = null;
      this.wordCountEl = null;
      this.savedRange = null;
      this.isCodeView = false;
      this.isFullscreen = false;
      this.isDestroyed = false;
      this.listeners = [];
      this.eventHandlers = /* @__PURE__ */ new Map();
      const elTarget = typeof target === "string" ? document.querySelector(target) : target;
      if (!elTarget) throw new Error(`VisualWeaver: target not found \u2014 ${String(target)}`);
      this.target = elTarget;
      this.id = ++instanceId;
      const merged = { ...options, ...options.callbacks || {} };
      if (!merged.onImageUpload && options.callbacks?.onImageUpload) {
        merged.onImageUpload = options.callbacks.onImageUpload;
      }
      const lite = merged.variant === "lite";
      this.options = {
        variant: "full",
        height: 300,
        placeholder: "Write something\u2026",
        mode: lite ? "top" : "both",
        toolbar: lite ? LITE_TOOLBAR : DEFAULT_TOOLBAR,
        floatingToolbar: lite ? LITE_FLOATING_TOOLBAR : FLOATING_TOOLBAR,
        theme: "light",
        spellcheck: true,
        wordCount: true,
        codeView: !lite,
        fullscreen: !lite,
        sanitize: true,
        pasteHTML: true,
        ...merged
      };
      enableStyleWithCSS();
      if (this.target.tagName === "TEXTAREA") {
        this.originalTextarea = this.target;
        if (!this.options.value && this.originalTextarea.value) {
          this.options.value = this.originalTextarea.value;
        }
      }
      this.root = el("div", {
        class: `visual-weaver visual-weaver-${this.id} ${this.options.className || ""}`,
        "data-theme": this.options.theme || "light"
      });
      this.root.style.setProperty("--visual-weaver-height", normalizeHeight(this.options.height, 300));
      const toolbarCb = {
        onCommand: (name, value) => this.execCommand(name, value),
        onOpenModal: (type) => this.openModal(type),
        onToggleCodeView: () => this.toggleCodeView(),
        onToggleFullscreen: () => this.toggleFullscreen(),
        onHelp: () => this.modals.open("help"),
        getOptions: () => this.options,
        isCodeView: () => this.isCodeView,
        isFullscreen: () => this.isFullscreen,
        refreshActiveStates: () => this.refreshStates()
      };
      const mode = this.options.mode || "both";
      if (mode === "top" || mode === "both") {
        this.toolbarEl = buildToolbar(toolbarCb, this.options.toolbar || DEFAULT_TOOLBAR);
        this.root.appendChild(this.toolbarEl);
      }
      const editorWrap = el("div", { class: "visual-weaver-wrap" });
      this.editable = el("div", {
        class: "visual-weaver-editable",
        contenteditable: this.options.readonly || this.options.disabled ? "false" : "true",
        role: "textbox",
        "aria-multiline": "true",
        "aria-label": "Rich text editor",
        "data-placeholder": this.options.placeholder || "",
        spellcheck: this.options.spellcheck ? "true" : "false"
      });
      if (this.options.autofocus) this.editable.setAttribute("data-autofocus", "true");
      const initial = this.options.value ?? (this.originalTextarea?.value || "");
      this.editable.innerHTML = initial ? this.options.sanitize ? sanitizeHtml(initial) : initial : "";
      editorWrap.appendChild(this.editable);
      if (this.options.codeView) {
        this.codeViewEl = el("textarea", {
          class: "visual-weaver-codeview",
          "aria-label": "HTML code view",
          spellcheck: "false"
        });
        this.codeViewEl.style.display = "none";
        editorWrap.appendChild(this.codeViewEl);
      }
      this.root.appendChild(editorWrap);
      this.objects = new ObjectControls(this.editable, this.root, () => this.emitChange());
      this.root.append(this.objects.ui);
      if (this.options.wordCount) {
        this.footerEl = el("div", { class: "visual-weaver-footer" });
        this.wordCountEl = el("span", { class: "visual-weaver-wordcount" }, ["0 words"]);
        this.footerEl.appendChild(this.wordCountEl);
        const hint = el("span", { class: "visual-weaver-footer-hint" }, ["Visual Weaver \xB7 ", el("a", { href: "https://kehem.com", target: "_blank", rel: "noopener noreferrer" }, ["KEHEM IT"])]);
        this.footerEl.appendChild(hint);
        this.root.appendChild(this.footerEl);
      }
      const grip = resizeHandle("Resize editor height", () => (this.isCodeView ? this.codeViewEl : this.editable)?.offsetHeight || 300, (height) => {
        if (!this.isFullscreen) {
          this.root.style.setProperty("--visual-weaver-height", `${Math.max(120, Math.min(1200, Math.round(height)))}px`);
          this.root.classList.add("visual-weaver-user-resized");
          this.floatingCtrl?.hide();
          this.objects.refresh();
        }
      }, () => {
      }, true);
      grip.className = "visual-weaver-grip";
      this.root.append(grip);
      if (mode === "floating" || mode === "both") {
        this.floatingEl = buildFloatingToolbar(toolbarCb, this.options.floatingToolbar || FLOATING_TOOLBAR);
        this.root.appendChild(this.floatingEl);
        this.floatingCtrl = new FloatingToolbarController(this.floatingEl, this.root, this.editable);
      }
      this.modals = new ModalManager({
        onInsertLink: (url, text, targetBlank) => this.insertLink(url, text, targetBlank),
        onInsertImage: (url, alt, caption) => this.insertImage(url, alt, caption),
        onInsertVideo: (url) => this.insertVideo(url),
        onInsertReference: (number, text, url) => this.insertReference(number, text, url),
        onInsertTable: (rows, cols, header) => this.insertTable(rows, cols, header),
        onUploadImage: (file) => this.resolveImageUpload(file)
      });
      if (this.originalTextarea) {
        this.originalTextarea.style.display = "none";
        this.originalTextarea.parentNode?.insertBefore(this.root, this.originalTextarea.nextSibling);
      } else {
        if (this.options.value === void 0 && this.target.innerHTML) {
          this.editable.innerHTML = this.options.sanitize ? sanitizeHtml(this.target.innerHTML) : this.target.innerHTML;
        }
        this.target.replaceChildren();
        this.target.appendChild(this.root);
      }
      this.bindEvents();
      this.updateWordCount();
      this.refreshStates();
      if (this.options.autofocus) {
        setTimeout(() => this.focus(), 50);
      }
      this.emit("ready", this);
      this.options.onReady?.(this);
    }
    // ---------- Public API ----------
    /** Get current HTML */
    getValue() {
      if (this.isCodeView && this.codeViewEl) return this.codeViewEl.value;
      return this.editable.innerHTML;
    }
    /** Get plain text */
    getText() {
      return this.editable.innerText || this.editable.textContent || "";
    }
    /** Set HTML content */
    setValue(html) {
      this.objects.clear();
      const clean = this.options.sanitize ? sanitizeHtml(html) : html;
      this.editable.innerHTML = clean || "<p><br></p>";
      if (this.codeViewEl) this.codeViewEl.value = prettyHtml(clean);
      this.syncTextarea();
      this.updateWordCount();
      this.emitChange();
      return this;
    }
    /** Alias for getValue (Summernote compat: code()) */
    code(html) {
      if (html !== void 0) return this.setValue(html);
      return this.getValue();
    }
    /** Alias (Summernote compat: isEmpty()) */
    isEmpty() {
      const text = this.getText().trim();
      return text.length === 0;
    }
    focus() {
      this.editable.focus();
      const sel = window.getSelection();
      if (sel && sel.rangeCount === 0) {
        const range = document.createRange();
        range.selectNodeContents(this.editable);
        range.collapse(false);
        sel.removeAllRanges();
        sel.addRange(range);
      }
      return this;
    }
    blur() {
      this.editable.blur();
      return this;
    }
    /** Execute a formatting command */
    execCommand(name, value) {
      if (this.isDestroyed || this.isCodeView || !this.editable.isContentEditable) return false;
      this.restoreSelection();
      let result = false;
      switch (name) {
        case "bold":
          result = commands.bold();
          break;
        case "italic":
          result = commands.italic();
          break;
        case "underline":
          result = commands.underline();
          break;
        case "strikeThrough":
          result = commands.strikethrough();
          break;
        case "subscript":
          result = commands.subscript();
          break;
        case "superscript":
          result = commands.superscript();
          break;
        case "removeFormat":
          result = commands.removeFormat();
          break;
        case "unlink":
          result = commands.unlink();
          break;
        case "justifyLeft":
          result = commands.justifyLeft();
          break;
        case "justifyCenter":
          result = commands.justifyCenter();
          break;
        case "justifyRight":
          result = commands.justifyRight();
          break;
        case "justifyFull":
          result = commands.justifyFull();
          break;
        case "insertUnorderedList":
          result = commands.insertUnorderedList();
          break;
        case "insertOrderedList":
          result = commands.insertOrderedList();
          break;
        case "indent":
          result = commands.indent();
          break;
        case "outdent":
          result = commands.outdent();
          break;
        case "insertHorizontalRule":
          result = commands.insertHorizontalRule();
          break;
        case "undo":
          result = commands.undo();
          break;
        case "redo":
          result = commands.redo();
          break;
        case "formatBlock":
          result = this.toggleBlock(value || "p");
          break;
        case "fontName":
          result = commands.fontName(value || "Arial");
          break;
        case "fontSize":
          result = commands.fontSize(value || "16px");
          break;
        case "foreColor":
          result = commands.foreColor(value || "#000000");
          break;
        case "backColor":
          result = commands.backColor(value || "#ffff00");
          break;
        case "createLink":
          result = commands.createLink(value || "#");
          break;
        case "insertHTML":
          result = commands.insertHTML(value || "");
          break;
        case "insertImage":
          result = commands.insertImage(value || "");
          break;
        case "insertText":
          result = commands.insertText(value || "");
          break;
        default:
          try {
            result = document.execCommand(name, false, value ?? null);
          } catch {
            result = false;
          }
      }
      this.saveSelection();
      this.objects.refresh();
      this.refreshStates();
      this.emitChange();
      return result;
    }
    /** Alias */
    exec(name, value) {
      return this.execCommand(name, value);
    }
    insertHTML(html) {
      if (this.isDestroyed || this.isCodeView || !this.editable.isContentEditable) return this;
      this.restoreSelection();
      commands.insertHTML(this.options.sanitize ? sanitizeHtml(html) : html);
      this.emitChange();
      return this;
    }
    insertImage(url, alt = "", caption = "") {
      const source = imageSource(url);
      if (!source || this.isCodeView || !this.editable.isContentEditable) return this;
      const img = `<img src="${escapeAttr(source)}" alt="${escapeAttr(alt)}">`;
      return this.insertHTML(caption ? `<figure class="visual-weaver-image-figure">${img}<figcaption class="visual-weaver-image-caption">${escapeAttr(caption)}</figcaption></figure><p><br></p>` : img);
    }
    insertLink(url, text, targetBlank = true) {
      this.restoreSelection();
      const sel = window.getSelection();
      const selected = sel ? sel.toString() : "";
      const linkText = text || selected || url;
      if (selected && selected === linkText) {
        commands.createLink(url);
        if (targetBlank) this.setCurrentLinkTarget("_blank");
      } else {
        const html = `<a href="${escapeAttr(url)}"${targetBlank ? ' target="_blank" rel="noopener noreferrer"' : ""}>${escapeAttr(linkText)}</a>&nbsp;`;
        commands.insertHTML(html);
      }
      this.emitChange();
      this.options.onLinkInsert?.(url, linkText, this);
      return this;
    }
    insertVideo(url) {
      this.restoreSelection();
      const embedUrl = videoEmbedUrl(url);
      if (!embedUrl) return this;
      const html = `<div class="visual-weaver-video-wrap"><iframe src="${escapeAttr(embedUrl)}" width="100%" height="315" frameborder="0" allowfullscreen loading="lazy" referrerpolicy="strict-origin-when-cross-origin" title="Embedded video"></iframe></div><p><br></p>`;
      commands.insertHTML(this.options.sanitize ? sanitizeHtml(html) : html);
      this.emitChange();
      this.options.onVideoInsert?.(url, this);
      return this;
    }
    /** Add a numbered citation at the selection and a matching entry at the end. Returns an error message on failure. */
    insertReference(number, text, url = "") {
      if (this.isDestroyed || this.isCodeView || !this.editable.isContentEditable) return "Switch to visual editing first.";
      if (!/^[1-9]\d{0,5}$/.test(number)) return "Enter a positive reference number (up to six digits).";
      if (!text.trim()) return "Enter the reference text.";
      let source = "";
      if (url) {
        try {
          const parsed = new URL(url);
          if (!["http:", "https:"].includes(parsed.protocol) || parsed.username || parsed.password) throw new Error();
          source = parsed.href;
        } catch {
          return "Enter a valid http or https source URL.";
        }
      }
      const references = this.editable.querySelector(":scope > .visual-weaver-references");
      const list = references?.querySelector(":scope > ol");
      if (list?.querySelector(`li[value="${number}"]`)) return `Reference ${number} already exists. Choose a different number.`;
      this.restoreSelection();
      const selection = window.getSelection();
      const range = selection?.rangeCount ? selection.getRangeAt(0) : null;
      if (!range || !this.editable.contains(range.commonAncestorContainer)) return "Place the cursor inside the article.";
      for (const node of [range.startContainer, range.endContainer]) {
        const element = node instanceof Element ? node : node.parentElement;
        if (element?.closest("a, .visual-weaver-references")) return "Place the citation in the article, outside existing links and references.";
      }
      if (!range.collapsed && range.toString().trim() !== number) {
        selection.collapse(range.endContainer, range.endOffset);
      }
      const key = `visual-weaver-ref-${globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`}`;
      const marker = el("sup", { class: "visual-weaver-reference-marker", id: `${key}-cite` }, [el("a", { href: `#${key}`, "aria-label": `Go to reference ${number}` }, [number])]);
      commands.insertHTML(marker.outerHTML);
      if (!this.editable.querySelector(`#${key}-cite`)) return "The browser could not insert the citation at this position.";
      const backlink = el("a", { class: "visual-weaver-reference-backlink", href: `#${key}-cite`, "aria-label": `Back to citation ${number}`, title: `Back to citation ${number}` }, ["\u2693\uFE0E"]);
      const entry = el("li", { id: key, value: number }, [source ? el("a", { href: source }, [text.trim()]) : text.trim(), " ", backlink]);
      const section = references ?? el("div", { class: "visual-weaver-references" }, [el("h2", {}, ["References:"]), el("hr")]);
      const entries = list ?? el("ol");
      if (!list) section.append(entries);
      const next = Array.from(entries.children).find((item) => Number(item.getAttribute("value")) > Number(number));
      entries.insertBefore(entry, next ?? null);
      if (this.editable.lastElementChild !== section) this.editable.append(section);
      this.saveSelection();
      this.emitChange();
      return null;
    }
    insertTable(rows = 3, cols = 3, header = true) {
      this.restoreSelection();
      let html = '<table class="visual-weaver-table"><tbody>';
      for (let r = 0; r < rows; r++) {
        html += "<tr>";
        for (let c = 0; c < cols; c++) {
          const tag = r === 0 && header ? "th" : "td";
          html += `<${tag}>&nbsp;</${tag}>`;
        }
        html += "</tr>";
      }
      html += "</tbody></table><p><br></p>";
      commands.insertHTML(this.options.sanitize ? sanitizeHtml(html) : html);
      this.emitChange();
      return this;
    }
    /** Upload image file via callback or imageUploadUrl, then insert */
    async uploadImage(file) {
      const url = await this.resolveImageUpload(file);
      if (!this.isDestroyed && url) this.insertImage(url);
      return url;
    }
    async resolveImageUpload(file) {
      if (this.options.onImageUpload) return this.options.onImageUpload(file, this);
      if (!this.options.imageUploadUrl) return fileToDataUrl(file);
      const form = new FormData();
      form.append(this.options.imageUploadField || "file", file);
      const res = await fetch(this.options.imageUploadUrl, { method: "POST", body: form });
      if (!res.ok) throw new Error(`Upload failed: ${res.status}`);
      const data = await res.json();
      const url = data.url || data.src || data.path;
      if (typeof url !== "string" || !url) throw new Error("Missing image URL");
      return url;
    }
    toggleCodeView() {
      if (!this.codeViewEl) return this;
      this.objects.clear();
      this.isCodeView = !this.isCodeView;
      if (this.isCodeView) {
        this.codeViewEl.value = prettyHtml(this.editable.innerHTML);
        this.codeViewEl.style.display = "block";
        this.editable.style.display = "none";
        this.codeViewEl.focus();
        this.floatingCtrl?.hide();
      } else {
        const html = this.codeViewEl.value;
        this.editable.innerHTML = this.options.sanitize ? sanitizeHtml(html) : html;
        this.codeViewEl.style.display = "none";
        this.editable.style.display = "block";
        this.focus();
        this.emitChange();
      }
      this.refreshStates();
      return this;
    }
    toggleFullscreen() {
      this.isFullscreen = !this.isFullscreen;
      this.root.classList.toggle("visual-weaver-fullscreen", this.isFullscreen);
      this.objects.refresh();
      if (this.isFullscreen) {
        document.body.style.overflow = "hidden";
      } else {
        document.body.style.overflow = "";
      }
      const btn = this.root.querySelector('[data-command="fullscreen"]');
      if (btn) btn.innerHTML = getIcon(this.isFullscreen ? "exitFullscreen" : "fullscreen");
      this.options.onFullscreen?.(this.isFullscreen, this);
      this.emit("fullscreen", this.isFullscreen);
      return this;
    }
    setOptions(opts) {
      this.options = { ...this.options, ...opts };
      if (opts.height !== void 0) {
        this.root.style.setProperty("--visual-weaver-height", normalizeHeight(opts.height, 300));
      }
      if (opts.placeholder !== void 0) {
        this.editable.setAttribute("data-placeholder", opts.placeholder);
      }
      if (opts.readonly !== void 0 || opts.disabled !== void 0) {
        const ro = opts.readonly || opts.disabled;
        this.editable.contentEditable = ro ? "false" : "true";
        if (ro) this.objects.clear();
        this.root.classList.toggle("visual-weaver-readonly", !!ro);
      }
      if (opts.theme !== void 0) {
        this.root.setAttribute("data-theme", opts.theme);
      }
      return this;
    }
    enable() {
      this.editable.contentEditable = "true";
      this.root.classList.remove("visual-weaver-readonly", "visual-weaver-disabled");
      return this;
    }
    disable() {
      this.editable.contentEditable = "false";
      this.objects.clear();
      this.root.classList.add("visual-weaver-disabled");
      return this;
    }
    setReadonly(readonly) {
      this.editable.contentEditable = readonly ? "false" : "true";
      if (readonly) this.objects.clear();
      this.root.classList.toggle("visual-weaver-readonly", readonly);
      return this;
    }
    getSelection() {
      const sel = window.getSelection();
      if (!sel || sel.rangeCount === 0) return { range: null, node: null, offset: 0, text: "", isCollapsed: true };
      const range = sel.getRangeAt(0);
      return {
        range: range.cloneRange(),
        node: range.commonAncestorContainer,
        offset: range.startOffset,
        text: sel.toString(),
        isCollapsed: sel.isCollapsed
      };
    }
    saveSelection() {
      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0) {
        const range = sel.getRangeAt(0);
        if (this.editable.contains(range.commonAncestorContainer)) {
          this.savedRange = range.cloneRange();
        }
      }
    }
    restoreSelection() {
      const current = window.getSelection();
      if (document.activeElement === this.editable && current?.rangeCount && this.editable.contains(current.getRangeAt(0).commonAncestorContainer)) return;
      this.editable.focus();
      if (!this.savedRange || !this.editable.contains(this.savedRange.commonAncestorContainer)) return;
      const sel = window.getSelection();
      if (!sel) return;
      sel.removeAllRanges();
      try {
        sel.addRange(this.savedRange);
      } catch {
      }
    }
    wordCount() {
      return countWords(this.getText());
    }
    on(event, handler) {
      if (!this.eventHandlers.has(event)) this.eventHandlers.set(event, /* @__PURE__ */ new Set());
      this.eventHandlers.get(event).add(handler);
      return this;
    }
    off(event, handler) {
      if (!handler) {
        this.eventHandlers.delete(event);
      } else {
        this.eventHandlers.get(event)?.delete(handler);
      }
      return this;
    }
    emit(event, ...args) {
      this.eventHandlers.get(event)?.forEach((fn) => {
        try {
          fn(...args);
        } catch {
        }
      });
    }
    destroy() {
      if (this.isDestroyed) return;
      this.isDestroyed = true;
      for (const { target, type, handler, options } of this.listeners) {
        target.removeEventListener(type, handler, options);
      }
      this.listeners = [];
      this.modals.close();
      this.floatingCtrl?.destroy();
      closeAllDropdowns(this.root);
      this.root.remove();
      if (this.originalTextarea) {
        this.originalTextarea.style.display = "";
      }
      document.body.style.overflow = "";
      this.eventHandlers.clear();
    }
    // ---------- Internals ----------
    addListener(target, type, handler, options) {
      target.addEventListener(type, handler, options);
      this.listeners.push({ target, type, handler, options });
    }
    bindEvents() {
      const debouncedChange = debounce(() => this.emitChange(), 120);
      const debouncedSelection = debounce(() => {
        this.saveSelection();
        this.refreshStates();
        this.options.onSelectionChange?.(this);
        this.emit("selectionChange", this);
        if (this.floatingCtrl && !this.isCodeView) this.floatingCtrl.scheduleShow();
      }, 80);
      this.addListener(this.editable, "input", () => {
        this.objects.refresh();
        this.syncTextarea();
        this.updateWordCount();
        debouncedChange();
        this.options.onInput?.(this.getValue(), this.getText(), this);
        this.emit("input", this.getValue(), this.getText());
        this.refreshStates();
      });
      this.addListener(this.editable, "focus", () => {
        this.options.onFocus?.(this);
        this.emit("focus", this);
      });
      this.addListener(this.editable, "blur", () => {
        this.options.onBlur?.(this);
        this.emit("blur", this);
        setTimeout(() => this.floatingCtrl?.hide(), 150);
      });
      if (this.options.variant !== "lite") this.addListener(this.editable, "pointermove", (e) => this.objects.setActiveCell(e.target));
      this.addListener(this.editable, "keyup", () => debouncedSelection());
      this.addListener(this.editable, "mouseup", () => debouncedSelection());
      this.addListener(this.editable, "keydown", (e) => this.handleKeydown(e));
      this.addListener(this.editable, "paste", (e) => {
        if (!this.options.pasteHTML) return;
        const clipboard = e.clipboardData;
        if (!clipboard) return;
        const html = clipboard.getData("text/html");
        if (html) {
          e.preventDefault();
          const clean = this.options.sanitize ? sanitizeHtml(html) : html;
          this.restoreSelection();
          commands.insertHTML(clean);
          this.emitChange();
        }
      });
      this.addListener(this.editable, "dragover", (e) => e.preventDefault());
      this.addListener(this.editable, "drop", async (e) => {
        e.preventDefault();
        const files = e.dataTransfer?.files;
        if (this.options.variant === "lite" || !files || files.length === 0) return;
        for (const file of Array.from(files)) {
          if (file.type.startsWith("image/")) {
            try {
              await this.uploadImage(file);
            } catch {
            }
          }
        }
      });
      this.addListener(this.editable, "click", (e) => {
        const target = e.target;
        const anchor = target.closest("a");
        if (anchor) {
          e.preventDefault();
          const hash = anchor.getAttribute("href") || "";
          if (anchor.closest(".visual-weaver-reference-marker, .visual-weaver-reference-backlink") && /^#visual-weaver-ref-[a-z0-9-]+$/i.test(hash)) {
            const destination = this.editable.querySelector(hash);
            if (destination) {
              destination.scrollIntoView({ block: "nearest" });
              const jump = document.createRange();
              jump.selectNodeContents(destination);
              jump.collapse(true);
              const selection = window.getSelection();
              selection?.removeAllRanges();
              selection?.addRange(jump);
              this.saveSelection();
            }
          }
        }
        if (this.options.variant !== "lite") this.objects.select(target, false, { x: e.clientX, y: e.clientY });
      });
      if (this.codeViewEl) {
        this.addListener(this.codeViewEl, "input", () => {
        });
      }
      this.addListener(document, "selectionchange", () => {
        const sel = window.getSelection();
        if (this.options.variant !== "lite" && sel?.isCollapsed && document.activeElement === this.editable) {
          const node = sel.anchorNode;
          this.objects.setActiveCell(node instanceof Element ? node : node?.parentElement ?? null);
        }
        if (!sel || sel.isCollapsed || !this.editable.contains(sel.anchorNode) || !this.editable.contains(sel.focusNode)) {
          this.floatingCtrl?.hide();
          if (sel && this.editable.contains(sel.anchorNode)) this.saveSelection();
          return;
        }
        if (sel.anchorNode && this.editable.contains(sel.anchorNode)) {
          debouncedSelection();
        }
      });
      this.addListener(window, "resize", () => {
        this.objects.refresh();
        this.floatingCtrl?.scheduleShow();
      });
      this.addListener(this.editable, "scroll", () => {
        this.objects.refresh();
        this.floatingCtrl?.scheduleShow();
      }, { passive: true });
      this.addListener(window, "scroll", () => this.floatingCtrl?.scheduleShow(), { capture: true, passive: true });
      this.addListener(document, "keydown", (e) => {
        if (e.key === "Escape" && this.isFullscreen) {
          this.toggleFullscreen();
        }
      });
    }
    handleKeydown(e) {
      const mod = (e.ctrlKey || e.metaKey) && !e.altKey;
      if (this.options.variant !== "lite" && e.altKey && e.key === "Enter") {
        const anchor = window.getSelection()?.anchorNode;
        if (this.objects.select(anchor instanceof Element ? anchor : anchor?.parentElement ?? null, true)) e.preventDefault();
        return;
      }
      if (e.key === "Escape") this.objects.clear();
      if (this.options.variant !== "lite" && mod && e.shiftKey) {
        const command = e.code === "KeyX" || e.key.toLowerCase() === "x" ? "strikeThrough" : e.code === "Period" || e.key === ">" ? "superscript" : e.code === "Comma" || e.key === "<" ? "subscript" : null;
        if (command) {
          e.preventDefault();
          this.execCommand(command);
          return;
        }
      }
      if (mod && e.key.toLowerCase() === "b") {
        e.preventDefault();
        this.execCommand("bold");
      } else if (mod && e.key.toLowerCase() === "i") {
        e.preventDefault();
        this.execCommand("italic");
      } else if (mod && e.key.toLowerCase() === "u") {
        e.preventDefault();
        this.execCommand("underline");
      } else if (mod && e.key.toLowerCase() === "k") {
        e.preventDefault();
        this.openModal("link");
      } else if (mod && e.key.toLowerCase() === "s") {
        e.preventDefault();
        this.emitChange();
      }
    }
    toggleBlock(value) {
      const tag = value.replace(/[<>]/g, "").toLowerCase();
      const selection = window.getSelection();
      if (!selection?.rangeCount) return commands.formatBlock(tag);
      const range = selection.getRangeAt(0);
      const start = range.startContainer;
      const element = start instanceof Element ? start : start.parentElement;
      const block = /^(blockquote|pre|h[1-6])$/.test(tag) ? element?.closest(tag) : null;
      if (!block || !this.editable.contains(block) || !block.contains(range.endContainer)) return commands.formatBlock(tag);
      if (tag !== "blockquote") return commands.formatBlock("p");
      const end = range.endContainer, startOffset = range.startOffset, endOffset = range.endOffset;
      const fragment = document.createDocumentFragment();
      let paragraph = null;
      for (const child of Array.from(block.childNodes)) {
        if (child instanceof Element && /^(P|DIV|H[1-6]|UL|OL|PRE|TABLE|FIGURE|BLOCKQUOTE)$/.test(child.tagName)) {
          paragraph = null;
          fragment.append(child);
        } else {
          if (!paragraph) {
            paragraph = el("p");
            fragment.append(paragraph);
          }
          paragraph.append(child);
        }
      }
      if (!fragment.firstChild) fragment.append(el("p", {}, [el("br")]));
      const replacement = fragment.firstChild;
      block.replaceWith(fragment);
      const next = document.createRange();
      if (this.editable.contains(start) && this.editable.contains(end)) {
        next.setStart(start, startOffset);
        next.setEnd(end, endOffset);
      } else {
        next.selectNodeContents(replacement);
        next.collapse(false);
      }
      selection.removeAllRanges();
      selection.addRange(next);
      return true;
    }
    openModal(type) {
      this.saveSelection();
      const sel = window.getSelection();
      const selectedText = this.savedRange?.toString() || "";
      if (type === "reference") {
        if (this.isCodeView || !this.editable.isContentEditable) return;
        const used = new Set(Array.from(this.editable.querySelectorAll(".visual-weaver-references li[value]"), (item) => item.getAttribute("value")));
        let next = 1;
        while (used.has(String(next))) next++;
        this.modals.open(type, /^[1-9]\d{0,5}$/.test(selectedText.trim()) ? selectedText.trim() : String(next));
        return;
      }
      this.modals.open(type, sel ? sel.toString() : selectedText);
    }
    setCurrentLinkTarget(target) {
      const sel = window.getSelection();
      if (!sel || sel.rangeCount === 0) return;
      const node = sel.anchorNode;
      const elNode = node?.nodeType === 1 ? node : node?.parentElement;
      const link = elNode?.closest?.("a");
      if (link) {
        link.setAttribute("target", target);
        link.setAttribute("rel", "noopener noreferrer");
      }
    }
    refreshStates() {
      if (this.isDestroyed) return;
      updateActiveStates(this.root);
      if (this.floatingEl) updateActiveStates(this.floatingEl);
      const codeBtn = this.root.querySelector('[data-command="codeview"]');
      if (codeBtn) {
        codeBtn.classList.toggle("visual-weaver-active", this.isCodeView);
        codeBtn.setAttribute("aria-pressed", String(this.isCodeView));
      }
    }
    updateWordCount() {
      if (!this.wordCountEl) return;
      const { words, chars } = this.wordCount();
      this.wordCountEl.textContent = `${words} word${words === 1 ? "" : "s"} \xB7 ${chars} char${chars === 1 ? "" : "s"}`;
    }
    syncTextarea() {
      if (this.originalTextarea) {
        this.originalTextarea.value = this.getValue();
        this.originalTextarea.dispatchEvent(new Event("input", { bubbles: true }));
        this.originalTextarea.dispatchEvent(new Event("change", { bubbles: true }));
      }
    }
    emitChange() {
      if (this.isDestroyed) return;
      const html = this.getValue();
      const text = this.getText();
      this.syncTextarea();
      this.updateWordCount();
      this.options.onChange?.(html, text, this);
      this.emit("change", html, text);
    }
    // ---------- Static helpers ----------
    /** Create editor (alias for constructor) */
    static create(target, options) {
      return new _VisualWeaver(target, options);
    }
    /** Initialize all elements matching selector */
    static initAll(selector = ".visual-weaver-init", options = {}) {
      const nodes = document.querySelectorAll(selector);
      return Array.from(nodes).map((n) => new _VisualWeaver(n, options));
    }
    /** Summernote-compatible init: $(selector).visualWeaver(options) style helper */
    static init(selector, options = {}) {
      return _VisualWeaver.initAll(selector, options);
    }
  };

  // src/index.ts
  var index_default = VisualWeaver;
  if (typeof window !== "undefined" && typeof document !== "undefined") {
    window.VisualWeaver = VisualWeaver;
  }
})();
