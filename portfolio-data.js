(function () {
  var sampleItems = [
    { id: 1, title: "Website toko online", type: "project", year: "2026", desc: "Contoh project. Hapus atau ganti dengan karya Anda sendiri.", url: "", img: "" },
    { id: 2, title: "Dasar pemrograman web", type: "sertifikat", year: "2025", desc: "Contoh sertifikat dari lembaga pelatihan.", url: "", img: "" },
    { id: 3, title: "Desain antarmuka aplikasi", type: "project", year: "2025", desc: "Contoh project desain dengan prototipe interaktif.", url: "", img: "" }
  ];

  function load(key, fallback) {
    try {
      var value = localStorage.getItem(key);
      return value ? JSON.parse(value) : fallback;
    } catch (error) {
      return fallback;
    }
  }

  function save(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      return false;
    }
  }

  window.PortfolioData = {
    itemsKey: "portfolio:v1",
    pinKey: "portfolio:owner-pin",
    profileKey: "portfolio:profile",
    sampleItems: sampleItems,
    load: load,
    save: save,
    safeUrl: function (url) {
      return /^https?:\/\//i.test(url) ? url : "";
    }
  };
})();
