const list = document.getElementById("copies");
function render() {
  list.replaceChildren();
  for (const key of Object.keys(localStorage).filter(k => k.startsWith("vk-copy:"))) {
    try {
      const copy = JSON.parse(localStorage.getItem(key));
      const details = document.createElement("details");
      const title = document.createElement("summary");
      const body = document.createElement("p");
      const remove = document.createElement("button");
      title.textContent = copy.title;
      body.textContent = "Saved " + copy.date + "\n\n" + copy.text;
      remove.textContent = "Remove from this device";
      remove.onclick = () => {
        if (confirm("Remove this offline copy?")) { localStorage.removeItem(key); render(); }
      };
      details.append(title,body,remove);
      list.append(details);
    } catch {}
  }
  if (!list.children.length) list.textContent = "No downloads yet. Choose Save offline on a guide or itinerary while online.";
}
try { render(); } catch { list.textContent = "Browser storage is unavailable."; }
