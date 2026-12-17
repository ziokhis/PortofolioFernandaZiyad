(function () {
  var data = window.PortfolioData;
  var items = data.load(data.itemsKey, data.sampleItems);
  var profile = data.load(data.profileKey, null);
  var filter = "all";
  var grid = document.getElementById("grid");
  var pill = document.getElementById("pill");
  var dialog = document.getElementById("detailDialog");

  if (profile) {
    if (typeof profile.name === "string" && profile.name) {
      document.getElementById("name").innerHTML =
        '<span class="line"><span></span></span><span class="line"><span></span></span>';
      document.querySelector("#name .line span").textContent = profile.name;
    }
    if (typeof profile.bio === "string") {
      document.getElementById("bio").textContent = profile.bio;
    }
  }

  function render() {
    var list = items.filter(function (item) {
      return filter === "all" || item.type === filter;
    });

    if (!list.length) {
      grid.innerHTML = '<div class="empty">Belum ada karya di sini.</div>';
      return;
    }

    grid.innerHTML = list.map(function (item) {
      var image = item.img
        ? '<img src="' + item.img + '" alt="" loading="lazy">'
        : '<div class="placeholder">' + escapeHtml((item.title || "?").charAt(0).toUpperCase()) + "</div>";
      var url = data.safeUrl(item.url || "");
      return '<article class="card"><div class="cover">' + image +
        '</div><div class="card-body"><div class="meta"><span>' +
        (item.type === "project" ? "Project" : "Sertifikat") + "</span><span>" +
        escapeHtml(item.year || "") + "</span></div><h3>" + escapeHtml(item.title || "") +
        "</h3><p>" + escapeHtml(item.desc || "") +
        '</p><div class="card-actions"><button type="button" class="details" data-id="' +
        escapeHtml(item.id) + '">Lihat detail</button>' +
        (url ? '<a href="' + escapeHtml(url) + '" target="_blank" rel="noopener">Lihat karya</a>' : "") +
        "</div></div></article>";
    }).join("");
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"]/g, function (character) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[character];
    });
  }

  function movePill() {
    var selected = document.querySelector('.tab[aria-selected="true"]');
    if (!selected) return;
    pill.style.width = selected.offsetWidth + "px";
    pill.style.transform = "translateX(" + selected.offsetLeft + "px)";
  }

  document.querySelectorAll(".tab").forEach(function (tab) {
    tab.addEventListener("click", function () {
      document.querySelectorAll(".tab").forEach(function (button) {
        button.setAttribute("aria-selected", "false");
      });
      tab.setAttribute("aria-selected", "true");
      filter = tab.dataset.filter;
      movePill();
      render();
    });
  });

  grid.addEventListener("click", function (event) {
    var button = event.target.closest(".details");
    if (!button) return;
    var item = items.find(function (entry) {
      return String(entry.id) === button.dataset.id;
    });
    if (!item) return;

    var image = document.getElementById("detailImage");
    var link = document.getElementById("detailLink");
    var url = data.safeUrl(item.url || "");
    document.getElementById("detailMeta").textContent =
      (item.type === "project" ? "Project" : "Sertifikat") + (item.year ? " · " + item.year : "");
    document.getElementById("detailTitle").textContent = item.title || "";
    document.getElementById("detailDescription").textContent = item.desc || "";
    image.hidden = !item.img;
    if (item.img) image.src = item.img;
    else image.removeAttribute("src");
    link.hidden = !url;
    if (url) link.href = url;
    else link.removeAttribute("href");
    dialog.showModal();
  });

  document.getElementById("detailClose").addEventListener("click", function () {
    dialog.close();
  });
  dialog.addEventListener("click", function (event) {
    if (event.target === dialog) dialog.close();
  });
  window.addEventListener("resize", movePill);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(movePill);
  render();
  movePill();
})();
