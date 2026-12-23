/**
 * KONFIGURASI UTAMA
 */
const SPREADSHEET_ID = ''; 
const FOLDER_ID = ''; 

/**
 * Fungsi untuk menampilkan halaman utama
 */
function doGet() {
  return HtmlService.createTemplateFromFile("form")
      .evaluate()
      .setTitle("Pendaftaran Kursus Komputer")
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
      .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/**
 * Fungsi utama untuk menyimpan data ke Sheet dan membuat PDF
 */
function simpanData(formData) {
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    let sheet = ss.getSheetByName("Data");
    
    // Jika sheet "Data" belum ada, buat baru
    if (!sheet) {
      sheet = ss.insertSheet("Data");
    }

    // Jika sheet masih kosong (baris 1 kosong), buat Header
    if (sheet.getLastRow() === 0) {
      const headers = [
        "Timestamp", "Nama Lengkap", "Tempat Lahir", "Tanggal Lahir", 
        "Agama", "Alamat", "Status", "No WhatsApp", "Program", "Jadwal Terpilih"
      ];
      sheet.appendRow(headers);
      
      sheet.getRange(1, 1, 1, headers.length)
           .setFontWeight("bold")
           .setBackground("#e6f2ff")
           .setHorizontalAlignment("center");
    }

    // Menyusun baris data
    const row = [
      new Date(),
      formData.namaLengkap,
      formData.tempatLahir,
      formData.tanggalLahir,
      formData.agama,
      formData.alamat,
      formData.status,
      "'" + formData.noWa, // Force string agar 0 di depan tidak hilang
      formData.program,
      formData.jadwal
    ];

    // 1. Simpan ke Google Sheets
    sheet.appendRow(row);

    // 2. Proses Pembuatan PDF
    const urlPDF = buatPDF(formData);
    
    // 3. Kembalikan respon sukses ke Client (HTML)
    return { 
      status: "success",
      urlPDF: urlPDF 
    };

  } catch (error) {
    return {
      status: "error",
      message: error.toString()
    };
  }
}

/**
 * Fungsi untuk mengolah template HTML menjadi PDF
 */
function buatPDF(data) {
  // 1. Ambil file template.html
  const htmlTemplate = HtmlService.createTemplateFromFile('template');

  // 2. Ambil gambar QR tanda tangan dari Drive dan ubah ke base64
  const QR_FILE_ID = '1jWHbo9P3nnkQqZsfmE71Ph8_EkZczWH5';
  const qrBlob = DriveApp.getFileById(QR_FILE_ID).getBlob();
  htmlTemplate.qrTtd = 'data:' + qrBlob.getContentType() + ';base64,' + Utilities.base64Encode(qrBlob.getBytes());
  
  // 3. Mapping data dari form ke dalam variabel di template.html
  htmlTemplate.namaLengkap = data.namaLengkap;
  htmlTemplate.tempatLahir = data.tempatLahir;
  htmlTemplate.tanggalLahir = data.tanggalLahir;
  htmlTemplate.agama = data.agama;
  htmlTemplate.alamat = data.alamat;
  htmlTemplate.status = data.status;
  htmlTemplate.noWa = data.noWa;
  htmlTemplate.program = data.program;
  htmlTemplate.jadwal = data.jadwal;
  htmlTemplate.tanggalCetak = Utilities.formatDate(new Date(), "GMT+7", "dd-MM-yyyy HH:mm");

  // 4. Evaluasi template menjadi HTML murni
  const finalHtml = htmlTemplate.evaluate().getContent();
  
  // 5. Konversi HTML ke PDF Blob
  const blob = Utilities.newBlob(finalHtml, MimeType.HTML)
                .getAs(MimeType.PDF)
                .setName("Bukti_" + data.namaLengkap.replace(/\s+/g, '_') + ".pdf");
  
  // 6. Simpan ke Folder Drive yang ditentukan
  const folder = DriveApp.getFolderById(FOLDER_ID);
  const file = folder.createFile(blob);
  
  // 7. Atur akses agar bisa dilihat melalui link oleh siapa saja
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  
  return file.getUrl();
}