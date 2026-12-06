
let MODEL = "Xenova/gelan-c_all";


const { AutoModel, AutoProcessor, RawImage, pipeline } =
    await import("https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2");

let TURKCE = { person: "insan", car: "otomobil", bus: "otobüs", truck: "kamyon", bicycle: "bisiklet", motorcycle: "motosiklet", dog: "köpek", cat: "kedi", chair: "sandalye", bottle: "şişe" };
let RENKLER = ["#EF4444", "#4299E1", "#059669", "#FBBF24", "#7B3AC2", "#ED507A"];

let katman = document.getElementById('katman')
let dosya = document.getElementById("dosya");
let video = document.getElementById("video");
let canvas = document.getElementById("tuval");
let baglam = canvas.getContext("2d", { willReadyFrequently: true })
let kapsayici = document.getElementById("kapsayici")
let btn = document.getElementById('oynat')
let esik = document.getElementById('esik')
let boyut = document.getElementById('boyut')
let boyutDeger = document.getElementById('boyut-deger')


dosya.addEventListener("change", function () {
    const yuklenen = dosya.files[0];
    if (!yuklenen) return;
    btn.disabled = false
    // Video dosyası kontrolü
    if (!yuklenen.type.startsWith("video/")) {
        alert("Lütfen bir video dosyası seçin.");
        return;
    }
    // Eski blob adresini temizle
    if (video.src.startsWith("blob:")) {
        URL.revokeObjectURL(video.src);
    }
    // Yeni video adresi
    video.src = URL.createObjectURL(yuklenen);
    kapsayici.style.overflow = "visible";
    // Videoyu görünür yap
    // video.style.width = "100%";
    // video.style.height = "100%";
    // video.style.opacity = "1";

});

video.onloadedmetadata = () => {
    video.style.position = "absolute";
    const olcek = Math.min(1, 640 / video.videoWidth)
    canvas.width = Math.round(video.videoWidth * olcek)
    canvas.height = Math.round(video.videoHeight * olcek)
    kapsayici.style.width = canvas.width + 'px'
    kapsayici.style.height = canvas.height + 'px'
    //video.load();
    video.play();
}

function kopyala() {
    if (video.readyState >= 2)
        baglam.drawImage(video, 0, 0, canvas.width, canvas.height)
    requestAnimationFrame(kopyala)
}

kopyala()

async function kutuCiz(kutular, w, h) {
    katman.innerHTML = "";
    for (const [xmin, ymin, xmax, ymax, skor, sinif] of kutular) {
        const kutu = document.createElement('div');
        kutu.className = 'kutu';
        kutu.style.borderColor = 'red';
        kutu.style.left = (100 * xmin) / w + "%";
        kutu.style.top = (100 * ymin) / h + "%";
        kutu.style.width = (100 * (xmax - xmin)) / w + "%";
        kutu.style.height = (100 * (ymax - ymin)) / h + "%";

        katman.appendChild(kutu);
    }
}


async function kareIsle() {
    let width = canvas.width
    let height = canvas.height
    let piksel = baglam.getImageData(0, 0, width, height).data;
    let goruntu = new RawImage(piksel, width, height, 4);
    let girdi = await processor(goruntu)
    let cikti = await model(girdi)
    let [w, h] = girdi.reshaped_input_sizes[0].reverse();
    //console.log(w,h)
    let nesneler = cikti.outputs.tolist()
        .filter(([xmin, ymin, xmax, ymax, skor, id]) =>
            (skor > esik.value));


    //console.log(nesneler)
    await kutuCiz(nesneler, w, h)
    //return [nesneler, w, h];
    requestAnimationFrame(kareIsle)
}

btn.addEventListener('click', async () => {
    let text = btn.textContent
    if (text == "Duraklat") {
        video.pause()
        btn.textContent = 'Oynat'
        //let [kutular,w,h] = await kareIsle()
        //kutuCiz(kutular,w,h)
    }
    else {
        video.play()
        btn.textContent = 'Duraklat'
    }
})

boyut.addEventListener('input', () => {
    boyutDeger.textContent = boyut.value;
    if (ozellikCikarici) ozellikCikarici.size = { shortest_edge: Number(boyut.value) };
})

let model = null
let processor = null
let ozellikCikarici = null

async function loadModel() {
    processor = await AutoProcessor.from_pretrained(MODEL)
    // 4.x'te AutoProcessor bu sınıfı image_processor altına koyuyor; feature_extractor undefined.
    ozellikCikarici = processor.image_processor ?? processor.feature_extractor;
    ozellikCikarici.size = { shortest_edge: 64 };
    boyut.disabled = false;
    let durum = document.getElementById("durum");
    let adaptor = "gpu" in navigator ? await navigator.gpu.requestAdapter() : null;
    if (adaptor) {
        let tip = adaptor.features.has("shader-f16") ? "fp16" : "fp32";
        try {
            model = await AutoModel.from_pretrained(MODEL, { device: "webgpu", dtype: tip });
            durum.textContent = "Model hazır: WebGPU (" + tip + ")";
            return;
        } catch (hata) {
            console.warn("WebGPU (" + tip + ") başarısız, WASM'a dönülüyor:", hata);
        }
    }
    model = await AutoModel.from_pretrained(MODEL);
    durum.textContent = "Model hazır: WASM (CPU)";
}

loadModel().then(kareIsle)

