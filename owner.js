(function () {
  var data = window.PortfolioData;
  var items = data.load(data.itemsKey, data.sampleItems);
  var isOwner = false;
  var loginForm = document.getElementById("loginForm");
  var loginError = document.getElementById("loginError");
  var itemForm = document.getElementById("itemForm");
  var itemError = document.getElementById("itemError");

  function toHex(buffer) {
    return Array.from(new Uint8Array(buffer)).map(function (byte) {
      return byte.toString(16).padStart(2, "0");
    }).join("");
  }

  function hashPin(pin, salt) {
    return window.crypto.subtle.digest("SHA-256", new TextEncoder().encode(salt + pin)).then(toHex);
  }

  function setOwnerMode(enabled) {
    isOwner = enabled;
    document.getElementById("loginPanel").hidden = enabled;
    document.getElementById("managePanel").hidden = !enabled;
    if (enabled) {
      fillProfile();
      renderItems();
    }
  }

  function fillProfile() {
    var profile = data.load(data.profileKey, null) || {};
    var form = document.getElementById("profileForm");
    form.elements.name.value = profile.name || "Fernanda Ziyad";
    form.elements.bio.value = profile.bio || "Kumpulan project dan sertifikat yang saya kerjakan dan raih.";
  }

  function renderItems() {
    var list = document.getElementById("itemList");
    if (!items.length) {
      list.innerHTML = '<p class="empty">Belum ada karya. Tambahkan karya untuk mulai mengisi portofolio.</p>';
      return;
    }
    list.innerHTML = items.map(function (item) {
      return '<article class="managed-item"><div><h3>' + escapeHtml(item.title || "") +
        '</h3><p>' + (item.type === "project" ? "Project" : "Sertifikat") +
        (item.year ? " · " + escapeHtml(item.year) : "") +
        '</p></div><button class="btn delete-item" type="button" data-id="' +
        escapeHtml(item.id) + '">Hapus</button></article>';
    }).join("");
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"]/g, function (character) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[character];
    });
  }

  function readImage(file) {
    return new Promise(function (resolve, reject) {
      if (!file || !file.size) {
        resolve("");
        return;
      }
      var reader = new FileReader();
      reader.onerror = function () { reject(new Error("Gambar tidak dapat dibaca.")); };
      reader.onload = function () {
        var image = new Image();
        image.onerror = function () { reject(new Error("File yang dipilih bukan gambar yang valid.")); };
        image.onload = function () {
          var width = Math.min(800, image.width);
          var canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = Math.round(image.height * width / image.width);
          var context = canvas.getContext("2d");
          if (!context) {
            reject(new Error("Browser tidak dapat memproses gambar."));
            return;
          }
          context.drawImage(image, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL("image/jpeg", 0.78));
        };
        image.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  loginForm.addEventListener("submit", function (event) {
    event.preventDefault();
    loginError.textContent = "";
    var pin = loginForm.elements.pin.value;
    var stored = data.load(data.pinKey, null);
    var isNewPin = !stored;

    if (pin.length < 8) {
      loginError.textContent = "PIN harus minimal 8 karakter.";
      return;
    }
    if (!window.crypto || !window.crypto.subtle || !window.crypto.getRandomValues || typeof TextEncoder === "undefined") {
      loginError.textContent = "Fitur PIN tidak tersedia. Buka halaman melalui HTTPS atau localhost.";
      return;
    }
    if (isNewPin) {
      var salt = toHex(window.crypto.getRandomValues(new Uint8Array(16)));
      hashPin(pin, salt).then(function (hash) {
        if (!data.save(data.pinKey, { salt: salt, hash: hash })) {
          loginError.textContent = "PIN tidak dapat disimpan di browser ini.";
          return;
        }
        setOwnerMode(true);
      }).catch(function () {
        loginError.textContent = "PIN gagal disimpan oleh browser.";
      });
      return;
    }
    hashPin(pin, stored.salt).then(function (hash) {
      if (hash !== stored.hash) {
        loginError.textContent = "PIN tidak cocok.";
        return;
      }
      setOwnerMode(true);
    }).catch(function () {
      loginError.textContent = "PIN gagal diperiksa oleh browser.";
    });
  });

  document.getElementById("showItemForm").addEventListener("click", function () {
    itemForm.hidden = false;
    itemForm.elements.title.focus();
  });
  document.getElementById("cancelItem").addEventListener("click", function () {
    itemForm.reset();
    itemError.textContent = "";
    itemForm.hidden = true;
  });
  document.getElementById("profileForm").addEventListener("submit", function (event) {
    event.preventDefault();
    var form = event.currentTarget;
    var profile = { name: form.elements.name.value.trim(), bio: form.elements.bio.value.trim() };
    var notice = document.getElementById("profileNotice");
    if (!profile.name) {
      form.elements.name.focus();
      return;
    }
    notice.textContent = data.save(data.profileKey, profile)
      ? "Profil berhasil disimpan."
      : "Profil tidak dapat disimpan. Penyimpanan browser mungkin penuh.";
  });

  itemForm.addEventListener("submit", function (event) {
    event.preventDefault();
    itemError.textContent = "";
    var form = new FormData(itemForm);
    var title = String(form.get("title") || "").trim();
    var url = String(form.get("url") || "").trim();
    if (!title) {
      itemError.textContent = "Judul wajib diisi.";
      return;
    }
    if (url && !data.safeUrl(url)) {
      itemError.textContent = "Tautan harus diawali http:// atau https://";
      return;
    }
    readImage(form.get("img")).then(function (image) {
      var entry = {
        id: Date.now(),
        title: title,
        type: form.get("type"),
        year: String(form.get("year") || "").trim(),
        desc: String(form.get("desc") || "").trim(),
        url: url,
        img: image
      };
      items.unshift(entry);
      if (!data.save(data.itemsKey, items)) {
        items.shift();
        itemError.textContent = "Karya tidak dapat disimpan. Hapus gambar berukuran besar atau kosongkan penyimpanan browser.";
        return;
      }
      itemForm.reset();
      itemForm.hidden = true;
      renderItems();
    }).catch(function (error) {
      itemError.textContent = error.message;
    });
  });

  document.getElementById("itemList").addEventListener("click", function (event) {
    var button = event.target.closest(".delete-item");
    if (!button || !isOwner) return;
    if (!window.confirm("Hapus karya ini dari portofolio?")) return;
    var remaining = items.filter(function (item) {
      return String(item.id) !== button.dataset.id;
    });
    if (!data.save(data.itemsKey, remaining)) {
      window.alert("Karya tidak dapat dihapus. Penyimpanan browser gagal.");
      return;
    }
    items = remaining;
    renderItems();
  });
  document.getElementById("logout").addEventListener("click", function () {
    setOwnerMode(false);
    loginForm.reset();
    loginError.textContent = "";
  });

  var hasPin = Boolean(data.load(data.pinKey, null));
  document.getElementById("loginTitle").textContent = hasPin ? "Masuk sebagai pemilik" : "Buat PIN pemilik";
  document.getElementById("loginMessage").textContent = hasPin
    ? "Masukkan PIN lokal untuk mengelola portofolio."
    : "Buat PIN minimal 8 karakter untuk browser ini.";
  document.getElementById("loginSubmit").textContent = hasPin ? "Masuk" : "Simpan PIN";
  loginForm.elements.pin.autocomplete = hasPin ? "current-password" : "new-password";
})();
