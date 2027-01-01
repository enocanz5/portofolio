document.querySelectorAll("#tahun").forEach((item) => {
    item.textContent = new Date().getFullYear();
});

// hamburger
const tombolMenu = document.getElementById("tombolMenu");
const menu = document.getElementById("menu");

if (tombolMenu && menu) {
    tombolMenu.addEventListener("click", () => {
        menu.classList.toggle("open");

        const terbuka = menu.classList.contains("open");
        tombolMenu.textContent = terbuka ? "✕" : "☰";
        tombolMenu.setAttribute("aria-expanded", terbuka);
    });
}

// mode gelap

const tombolTema = document.getElementById("tombolTema");

if (localStorage.getItem("eno-theme") === "dark") {
    document.body.classList.add("dark");
}

function updateTema() {
    if (tombolTema) {
        tombolTema.textContent =
            document.body.classList.contains("dark")
                ? "Mode terang"
                : "Mode gelap";
    }
}

updateTema();

if (tombolTema) {
    tombolTema.addEventListener("click", () => {
        document.body.classList.toggle("dark");

        const tema = document.body.classList.contains("dark")
            ? "dark"
            : "light";

        localStorage.setItem("eno-theme", tema);
        updateTema();
    });
}


// databaase gambar

let database;

const requestDB = indexedDB.open("enoPortfolio", 1);

requestDB.onupgradeneeded = (event) => {
    database = event.target.result;

    if (!database.objectStoreNames.contains("gambar")) {
        database.createObjectStore("gambar", {
            keyPath: "id"
        });
    }
};

requestDB.onsuccess = (event) => {
    database = event.target.result;
    tampilkanSemuaGaleri();
};

requestDB.onerror = () => {
    console.error("Database gagal dibuka.");
};


// menyimpan gambar

function simpanGambar(data) {
    return new Promise((resolve, reject) => {
        const transaksi = database.transaction(
            "gambar",
            "readwrite"
        );

        transaksi.objectStore("gambar").add(data);

        transaksi.oncomplete = resolve;
        transaksi.onerror = () => reject(transaksi.error);
    });
}

// mengambil gambar

function ambilGambar(jenis) {
    return new Promise((resolve, reject) => {
        const transaksi = database.transaction(
            "gambar",
            "readonly"
        );

        const request = transaksi
            .objectStore("gambar")
            .getAll();

        request.onsuccess = () => {
            const hasil = request.result.filter(
                (item) => item.jenis === jenis
            );

            resolve(hasil);
        };

        request.onerror = () => reject(request.error);
    });
}



// tempat mengahpus gambaR

function hapusGambar(id) {
    return new Promise((resolve, reject) => {
        const transaksi = database.transaction(
            "gambar",
            "readwrite"
        );

        transaksi.objectStore("gambar").delete(id);

        transaksi.oncomplete = resolve;
        transaksi.onerror = () => reject(transaksi.error);
    });
}



// meanmpilkan galeri project dan keahlian

async function tampilkanGaleri(jenis, idGaleri) {
    const galeri = document.getElementById(idGaleri);

    if (!galeri || !database) return;

    const daftarGambar = await ambilGambar(jenis);

    galeri.innerHTML = "";

    if (daftarGambar.length === 0) {
        galeri.innerHTML = `
            <p class="empty-gallery">
                Belum ada gambar. Tambahkan gambar pertamamu di atas.
            </p>
        `;
        return;
    }

    daftarGambar.forEach((data) => {
        const kartu = document.createElement("article");
        kartu.className = "gallery-card";

        const gambar = document.createElement("img");
        gambar.src = data.file;
        gambar.alt = data.judul;

        const isi = document.createElement("div");
        isi.className = "gallery-card-body";

        const judul = document.createElement("h3");
        judul.textContent = data.judul;

        const deskripsi = document.createElement("p");
        deskripsi.textContent =
            data.deskripsi || "Tidak ada deskripsi.";

        const tombolHapus = document.createElement("button");
        tombolHapus.className = "delete-item";
        tombolHapus.textContent = "Hapus";

        tombolHapus.addEventListener("click", async () => {
            if (confirm("Yakin ingin menghapus gambar ini?")) {
                await hapusGambar(data.id);
                tampilkanGaleri(jenis, idGaleri);
            }
        });

        isi.append(judul, deskripsi, tombolHapus);
        kartu.append(gambar, isi);
        galeri.append(kartu);
    });
}


// menampilkan gambar project dan keahlian galer

function tampilkanSemuaGaleri() {
    tampilkanGaleri("project", "projectGallery");
    tampilkanGaleri("keahlian", "skillGallery");
}



//  tempat memvalidasi gambar

function validasiFile(daftarFile, pesan, infoFile) {
    const formatDiizinkan = [
        "jpg",
        "jpeg",
        "png",
        "webp",
        "gif"
    ];

    const fileTidakValid = daftarFile.filter((file) => {
        const ekstensi = file.name.split(".").pop().toLowerCase();

        return !file.type.startsWith("image/") ||
            !formatDiizinkan.includes(ekstensi);
    });

    const fileTerlaluBesar = daftarFile.filter(
        (file) => file.size > 5 * 1024 * 1024
    );

    if (fileTidakValid.length > 0) {
        pesan.textContent =
            "Error: Format tidak didukung. Gunakan JPG, JPEG, PNG, WEBP, atau GIF.";

        pesan.className = "form-message error";
        infoFile.textContent = "File tidak valid.";

        return [];
    }

    if (fileTerlaluBesar.length > 0) {
        pesan.textContent =
            "Error: Ukuran setiap gambar maksimal 5 MB.";

        pesan.className = "form-message error";
        infoFile.textContent = "Ukuran file terlalu besar.";

        return [];
    }

    pesan.textContent = "";
    pesan.className = "form-message";

    infoFile.textContent = daftarFile.length
        ? daftarFile.map((file) => file.name).join(", ")
        : "Belum ada gambar dipilih.";

    return daftarFile;
}



// Upload

document.querySelectorAll(".upload-panel").forEach((panel) => {

    const jenis = panel.dataset.gallery === "projects"
        ? "project"
        : "keahlian";

    const input = panel.querySelector(".file-input");
    const area = panel.querySelector(".drop-zone");
    const judul = panel.querySelector(".item-title");
    const deskripsi = panel.querySelector(".item-description");
    const infoFile = panel.querySelector(".selected-files");
    const tombolSimpan = panel.querySelector(".save-gallery");
    const pesan = panel.querySelector(".form-message");

    const idGaleri = jenis === "project"
        ? "projectGallery"
        : "skillGallery";

    let fileDipilih = [];


    // Memilih gambar dari komputer
    input.addEventListener("change", () => {
        fileDipilih = validasiFile(
            Array.from(input.files),
            pesan,
            infoFile
        );
    });


    // Drag and drop gambar
    area.addEventListener("dragover", (event) => {
        event.preventDefault();
        area.classList.add("drag-over");
    });

    area.addEventListener("dragleave", () => {
        area.classList.remove("drag-over");
    });

    area.addEventListener("drop", (event) => {
        event.preventDefault();
        area.classList.remove("drag-over");

        fileDipilih = validasiFile(
            Array.from(event.dataTransfer.files),
            pesan,
            infoFile
        );
    });


    // Menyimpan gambar
    tombolSimpan.addEventListener("click", async () => {

        if (!database) {
            pesan.textContent =
                "Database belum siap. Refresh halaman.";

            pesan.className = "form-message error";
            return;
        }

        if (fileDipilih.length === 0) {
            pesan.textContent =
                "Pilih gambar terlebih dahulu.";

            pesan.className = "form-message error";
            return;
        }

        tombolSimpan.disabled = true;

        try {
            for (const file of fileDipilih) {

                const reader = new FileReader();

                const hasilGambar = await new Promise(
                    (resolve, reject) => {
                        reader.onload = () => resolve(reader.result);

                        reader.onerror = () => reject(
                            new Error("Gambar gagal dibaca.")
                        );

                        reader.readAsDataURL(file);
                    }
                );

                await simpanGambar({
                    id: Date.now() + Math.random(),
                    jenis: jenis,

                    judul: judul.value.trim() ||
                        file.name.replace(/\.[^/.]+$/, ""),

                    deskripsi: deskripsi.value.trim(),
                    file: hasilGambar
                });
            }

            fileDipilih = [];
            input.value = "";
            judul.value = "";
            deskripsi.value = "";

            infoFile.textContent =
                "Belum ada gambar dipilih.";

            pesan.textContent =
                "Gambar berhasil ditambahkan!";

            pesan.className = "form-message success";

            tampilkanGaleri(jenis, idGaleri);

        } catch (error) {
            pesan.textContent =
                "Gagal menyimpan: " + error.message;

            pesan.className = "form-message error";

        } finally {
            tombolSimpan.disabled = false;
        }
    });
});



/*Validasi Form Kontak */

const contactForm = document.getElementById("contactForm");

if (contactForm) {
    contactForm.addEventListener("submit", function (event) {
        event.preventDefault();

        const nama = document.getElementById("nama");
        const email = document.getElementById("email");
        const pesan = document.getElementById("pesan");

        const namaError = document.getElementById("namaError");
        const emailError = document.getElementById("emailError");
        const pesanError = document.getElementById("pesanError");
        const formSuccess = document.getElementById("formSuccess");

        let valid = true;

        // reset validasi
        [nama, email, pesan].forEach(input => {
            input.classList.remove("error", "valid");
        });

        [namaError, emailError, pesanError].forEach(error => {
            error.textContent = "";
        });

        formSuccess.textContent = "";

        // validasi nama
        if (nama.value.trim() === "") {
            namaError.textContent = "Nama tidak boleh kosong!";
            nama.classList.add("error");
            valid = false;
        } else if (nama.value.trim().length < 3) {
            namaError.textContent = "Nama minimal harus 3 karakter!";
            nama.classList.add("error");
            valid = false;
        } else if (!/^[a-zA-ZÀ-ÿ\s'.-]+$/.test(nama.value.trim())) {
            namaError.textContent = "Nama hanya boleh berisi huruf!";
            nama.classList.add("error");
            valid = false;
        } else {
            nama.classList.add("valid");
        }

        // validasi email
        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (email.value.trim() === "") {
            emailError.textContent = "Email tidak boleh kosong!";
            email.classList.add("error");
            valid = false;
        } else if (!emailPattern.test(email.value.trim())) {
            emailError.textContent = "Format email tidak valid! Contoh: nama@gmail.com";
            email.classList.add("error");
            valid = false;
        } else {
            email.classList.add("valid");
        }

        // validasi pesan
        if (pesan.value.trim() === "") {
            pesanError.textContent = "Pesan tidak boleh kosong!";
            pesan.classList.add("error");
            valid = false;
        } else if (pesan.value.trim().length < 10) {
            pesanError.textContent = "Pesan minimal harus 10 karakter!";
            pesan.classList.add("error");
            valid = false;
        } else {
            pesan.classList.add("valid");
        }

        // hasil validasi
        if (valid) {
            formSuccess.textContent = "Pesan berhasil divalidasi!";
            contactForm.reset();

            [nama, email, pesan].forEach(input => {
                input.classList.remove("valid");
            });
        }
    });
}