import { S } from "../state.js";

export function vNotes() {
  const sorted = [...S.notes].sort(
    (a, b) => new Date(b.updatedAt) - new Date(a.updatedAt),
  );
  const active = S.notes.find((n) => n.id === S.activeNoteId);
  const isEditing = S.notesEditMode && !!active;
  const body = active?.body || "";
  const title = active?.title || "";
  const derivedTitle = getSuggestedTitle(body);
  const titleValue = title === "Untitled" && derivedTitle ? derivedTitle : title;
  const previewHtml = body
    ? renderMarkdown(body)
    : '<div class="npv-empty">This note is empty.</div>';

  const list = sorted.length
    ? sorted
        .map(
          (n) => `
        <div class="nitem${n.id === S.activeNoteId ? " act" : ""}" onclick="openNote('${n.id}')">
          <div class="ni-t">${escapeHtml(n.title || "Untitled")}</div>
          <div class="ni-p">${escapeHtml(noteExcerpt(n.body || "Empty note"))}</div>
          <div class="ni-d">${new Date(n.updatedAt).toLocaleDateString()}</div>
        </div>`,
        )
        .join("")
    : '<div class="empty"><div class="empty-ico">📝</div><div class="empty-msg">No notes yet.<br>Hit + to start.</div></div>';

  return `
    <div class="nl2">
      <div class="npanel">
        <div class="nph"><span class="nph-t">Notes</span><button class="btn-nn" onclick="newNote()">+</button></div>
        <div class="nlist">${list}</div>
      </div>
      <div class="ned">
        ${
          active
            ? `
        <div class="nedh">
          ${
            isEditing
              ? `
          <input class="nti" id="nti" placeholder="Note title…" value="${escapeAttr(titleValue)}" oninput="handleNoteTitleInput()">
          <input class="ntag" id="ntag" placeholder="tag (e.g. week-3)" value="${escapeAttr(active.tag || "")}">
          <button class="btn-nd" onclick="deleteNote()">DELETE</button>
          <button class="btn-ne" onclick="cancelNoteEdit()">CANCEL</button>
          <button class="btn-sn" onclick="saveNote()">SAVE</button>
          `
              : `
          <div class="ntv">
            <div class="ntv-t">${escapeHtml(titleValue || "Untitled")}</div>
            <div class="ntv-meta">${escapeHtml(active.tag || "No tag")}</div>
          </div>
          <button class="btn-nd" onclick="deleteNote()">DELETE</button>
          <button class="btn-sn" onclick="startNoteEdit()">EDIT</button>
          `
          }
        </div>
        ${
          isEditing
            ? `
        <div class="nlegend">
          <span class="nlegend-k">Legend</span>
          <span class="nlegend-i"><code># Title</code></span>
          <span class="nlegend-i"><code>## Section</code></span>
          <span class="nlegend-i"><code>- list</code></span>
          <span class="nlegend-i"><code>&gt; quote</code></span>
          <span class="nlegend-i"><code>**bold**</code></span>
          <span class="nlegend-i"><code>\`code\`</code></span>
        </div>
        <div class="nbody">
          <textarea
            class="nbi-md"
            id="nbi"
            placeholder="Write markdown here. Example: ## Backend Notes"
            oninput="handleNoteInput()"
            onkeydown="handleNoteEditorKeydown(event)"
          >${escapeHtml(body)}</textarea>
        </div>
        `
            : `
        <div class="nbody">
          <div class="npv" id="npv">${previewHtml}</div>
        </div>
        `
        }
        `
            : `
        <div class="nempty">
          <div class="empty-ico">📝</div>
          <div class="empty-msg">Select a note or create a new one.</div>
        </div>
        `
        }
      </div>
    </div>`;
}

function getSuggestedTitle(body = "") {
  const heading = body.match(/^\s{0,3}#{1,6}\s+(.+)$/m);
  return heading ? heading[1].trim() : "";
}

function noteExcerpt(body = "") {
  return body
    .replace(/^\s{0,3}#{1,6}\s+/gm, "")
    .replace(/[*_`>#-]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 90) || "Empty note";
}

function escapeHtml(value = "") {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function escapeAttr(value = "") {
  return escapeHtml(value);
}

function renderInlineMarkdown(text) {
  let html = escapeHtml(text);
  html = html.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  html = html.replace(/\*(.+?)\*/g, "<em>$1</em>");
  html = html.replace(/`(.+?)`/g, "<code>$1</code>");
  return html;
}

function renderMarkdown(body = "") {
  const lines = body.split("\n");
  const html = [];
  let inList = false;

  const closeList = () => {
    if (inList) {
      html.push("</ul>");
      inList = false;
    }
  };

  for (const line of lines) {
    const trimmed = line.trim();

    if (!trimmed) {
      closeList();
      continue;
    }

    const heading = trimmed.match(/^(#{1,6})\s+(.+)$/);
    if (heading) {
      closeList();
      const level = Math.min(6, heading[1].length);
      html.push(`<h${level}>${renderInlineMarkdown(heading[2])}</h${level}>`);
      continue;
    }

    const quote = trimmed.match(/^>\s+(.+)$/);
    if (quote) {
      closeList();
      html.push(`<blockquote>${renderInlineMarkdown(quote[1])}</blockquote>`);
      continue;
    }

    const listItem = trimmed.match(/^[-*]\s+(.+)$/);
    if (listItem) {
      if (!inList) {
        html.push("<ul>");
        inList = true;
      }
      html.push(`<li>${renderInlineMarkdown(listItem[1])}</li>`);
      continue;
    }

    closeList();
    html.push(`<p>${renderInlineMarkdown(line)}</p>`);
  }

  closeList();
  return html.join("");
}
