let dosya = document.getElementById("dosya"); //npx.cmd live-server ile  server başlat
let img = document.getElementById("onizleme");
let boyut = document.getElementById("boyut");
let durum = document.getElementById("durum");
let parlaklik_ = document.getElementById("parlaklik")
let parlaklikYorumu_ = document.getElementById("parlaklik-yorumu")
dosya.addEventListener("change", function () {

    let belge = dosya.files[0];

    if (!belge)
        return;

    img.src = URL.createObjectURL(belge);
    img.hidden = false;

    durum.textContent = "Resim yüklendi";

});
function tensorHazirla() {
    let tensor = tf.browser.fromPixels(img);// //Bu fonksiyonun görevi resmi yapay zekâ modelinin kullanabileceği formata hazırlamak. Yani resim → Tensor → Boyutlandırılmış Tensor.
    let ftensor = tf.cast(tensor, 'float32');

    let kucuk = tf.image.resizeBilinear(ftensor, [64, 64]);//resizeBilinear(): Görüntüyü yeniden boyutlandırır. 

    tensor.dispose();//bellek şişmesin diye tensor.dispose(): İlk tensörü siler. ftensor.dispose(): Float32 türündeki tensörü siler.
    ftensor.dispose();

    return kucuk;
}

function parlaklikYorumu(deger) {
    if (deger < 85) return "karanlik"
    else if (deger > 170) return "aydinlik"
    return "normal"
}



////////////////////////////
let kart = document.getElementById("kart")
let sekil = document.getElementById("sekil")
let bellek = document.getElementById("bellek")



img.addEventListener("load", async function () {
    let resim_bilgi = `Genişlik: ${img.naturalWidth}, Yükseklik :${img.naturalHeight}`; //Resmin gerçek genişlik ve yüksekliğini alır. naturalWidth: Gerçek genişlik.

    boyut.textContent = resim_bilgi//Resmin boyut bilgisini HTML'e yazdırır.

    console.log("Resim başarıyla görüntülendi.", resim_bilgi);
    kart.hidden = false
    let tensor = tensorHazirla(); //Yukarıda oluşturduğun fonksiyonu çağırır ve hazırlanan tensörü tensor değişkenine atar.

    sekil.textContent = `[${tensor.shape.join(', ')}]`;//Tensorun boyutlarını ekrana yazdırır.

    //Parlaklık hesaplama
    let ortalama = tensor.mean()
    let parlaklik = Math.round((await ortalama.data())[0]) //ortalama değerini okuyup yuvarlamaktır.
    let parlaklik_yorumu = parlaklikYorumu(parlaklik)

    if (parlaklik_) parlaklik_.textContent = parlaklik;
    if (parlaklikYorumu_) parlaklikYorumu_.textContent = `${parlaklik_yorumu}`;
    ortalama.dispose()

    //rgb kanallarını ort hesapla
    let kanal = renkOrtalama(tensor);// renkOrtalama fonksiyonuna tensor gönderilir.
    // Fonksiyon bize RGB ortalamalarını içeren yeni bir tensor döndürür.
    let renk_ortalama = await kanal.data();// Tensor içerisindeki sayısal verileri JavaScript dizisine aktarır.
    // await kullanılır çünkü data() Promise döndürür.
    kanal.dispose();//// Artık kullanmayacağımız tensorün belleğini temizler.
    //Promise nesnesi, asenkron (zaman alan) bir işlemin henüz tamamlanmamış ama gelecekte tamamlanacak olan sonucunu temsil eden özel bir yer tutucudur
    let red = Math.round(renk_ortalama[0]);// İlk değer kırmızı (Red) kanalının ortalamasıdır.
    // Math.round() sayıyı en yakın tam sayıya yuvarlar.
    let green = Math.round(renk_ortalama[1]);
    let blue = Math.round(renk_ortalama[2]);

    console.log('Renk ortalamaları:', 'R:', red, 'G:', green, 'B:', blue);
    //[R, G, B] ise dizideki değerleri ayrı değişkenlere atar.
    let [R, G, B] = Array.from(renk_ortalama, (x) => Math.round(x));
    console.log("Renk ortalamaları:", "R:", R, "G:", G, "B:", B);// RGB değerlerini tekrar konsola yazdırır.

    rgbCubuk(R, G, B);
    renkYorumu(R, G, B);

    tensor.dispose()
    bellek.textContent = `Tensor sayisi: ${tf.memory().numTensors}`// TensorFlow.js belleğinde kaç tensor bulunduğunu gösterir.
})
//rgb kanallarını ort hesapla 

function renkOrtalama(tensor) {
    let kanal = tf.tidy(() => {// tf.tidy() geçici tensorlerin belleğini otomatik temizler.
        return tensor.mean(0).mean(0);//// mean(0): İlk boyut üzerinden ortalama alır.
        // mean(0): Kalan ilk boyut üzerinden tekrar ortalama alır.
        // Sonuçta RGB kanallarının ortalama değerleri elde edilir.
    });

    return kanal;
}

function rgbCubuk(r, g, b) {
    let rdeger = document.getElementById("r-deger");
    let gdeger = document.getElementById("g-deger");
    let bdeger = document.getElementById("b-deger");

    let rcubuk = document.getElementById("r-cubuk");
    let gcubuk = document.getElementById("g-cubuk");
    let bcubuk = document.getElementById("b-cubuk");

    if (rdeger) rdeger.textContent = r;
    if (gdeger) gdeger.textContent = g;
    if (bdeger) bdeger.textContent = b;

    if (rcubuk) rcubuk.style.width = `${(r / 255) * 100}%`;
    if (gcubuk) gcubuk.style.width = `${(g / 255) * 100}%`;
    if (bcubuk) bcubuk.style.width = `${(b / 255) * 100}%`;
}

function renkYorumu(r, g, b) {
    let renkYorumu_ = document.getElementById("renk-yorum");
    let enBuyuk = Math.max(r, g, b);
    let enKucuk = Math.min(r, g, b);


    if (renkYorumu_) {
        if (enBuyuk - enKucuk < 15) {
            renkYorumu_.textContent = "Gri Tonlarında";
        } else if (r === enBuyuk) {
            renkYorumu_.textContent = "Kırmızı Tonlarında";
        } else if (g === enBuyuk) {
            renkYorumu_.textContent = "Yeşil Tonlarında";
        } else if (b === enBuyuk) {
            renkYorumu_.textContent = "Mavi Tonlarında";
        }
    }
}
function keskinYorumu(deger) {
    let kanal = tf.tidy(() => {
        let tensor = tensorHazirla();
        let gri = tensor.mean(2, true);

        let sag = gri.slice([0, 0, 0], [64, 63, 1]);
        let sol = gri.slice([0, 1, 0], [64, 63, 1]);

        return sag.sub(sol).square().mean().sqrt().dataSync()[0];
    });

    return kanal;
}

function keskinlikHesapla() {
    let keskinlik = keskinYorumu();

    if (keskinlik < 6)
        return "bulanık";
    else if (keskinlik < 14)
        return "keskin";

    return "normal";
}

let keskinlik = keskinYorumu();
let keskinlik_yorumu = keskinlikHesapla();

let keskinlik_ = document.getElementById('keskinlik');
let keskinlikYorumu_ = document.getElementById('keskinlik-yorum');

keskinlik_.textContent = keskinlik.toFixed(2);
keskinlikYorumu_.textContent = `${keskinlik_yorumu}`;

let temizle = document.getElementById('temiz-btn');

temizle.addEventListener('click', function () {
    document.location.reload();
});
// let rgbOrtalama = tensor.mean([0, 1]);
// let rgbDegerleri = await rgbOrtalama.data();

// let red = Math.round(rgbDegerleri[0]);//0: Yükseklik boyunca ortalama al. 1: Genişlik boyunca ortalama al. 2: RGB kanallarını koru, birbirleriyle birleştirme.
// let green = Math.round(rgbDegerleri[1]);
// let blue = Math.round(rgbDegerleri[2]);

// console.log("Kırmızı (R):", red);
// console.log("Yeşil (G):", green);
// console.log("Mavi (B):", blue);
//https://huggingface.co/spaces/townbox/ava
//https://limewire.com/d/iubBc#ndZ0Lg6E3G