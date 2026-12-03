# IDE HUB AI — ChatGPT + Claude

## Menjalankan
1. Pasang Node.js 18+ di komputer/server.
2. Isi environment variables dari `.env.example` di terminal atau panel hosting.
3. Jalankan `node server.js`.
4. Buka `http://localhost:3000`.

Contoh macOS/Linux:
```bash
export OPENAI_API_KEY="API_KEY_KAMU"
export ANTHROPIC_API_KEY="API_KEY_KAMU"
node server.js
```

Contoh PowerShell:
```powershell
$env:OPENAI_API_KEY="API_KEY_KAMU"
$env:ANTHROPIC_API_KEY="API_KEY_KAMU"
node server.js
```

## Integrasi
- Pilih ChatGPT, Claude, atau Gabungkan AI di jendela chat.
- Mode Gabungkan AI meminta jawaban dari kedua provider dan menampilkannya terpisah.
- API key disimpan di environment server, bukan browser.
- Model default dapat diubah dengan `OPENAI_MODEL` dan `ANTHROPIC_MODEL`.

## Penting
API masing-masing penyedia membutuhkan akun API dan billing/kuota yang aktif. Pemakaian API dapat dikenakan biaya.
Jangan pernah mengirim API key melalui chat, menaruhnya di HTML/JavaScript publik, atau mengunggahnya ke repositori publik.
Model default hanyalah contoh; ubah jika model tersebut tidak tersedia pada akun API-mu.
Kode yang dihasilkan AI harus diperiksa dan diuji di Roblox Studio sebelum dipakai di game.
