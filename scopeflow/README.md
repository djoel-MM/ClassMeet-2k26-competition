# ScopeFlow — Voice to AI-Ready Scope

Aplikasi berfokus mengubah obrolan suara (atau teks) menjadi spesifikasi terstruktur
untuk AI coding assistant: `SPEC.md`, `PLAN.md`, dan *Quick Prompt* — lengkap dengan
**guardrail** agar AI tidak menambah fitur di luar scope.

## Alur 3 langkah

1. **Capture** (`/capture`) — 4 pertanyaan terpandu. Rekam suara (Web Speech API) atau
   ketik manual; fallback teks selalu tersedia.
2. **Structure** (`/canvas`) — papan scope: Goal & Deadline, Must-Have (P1/P2, Draft/Approved),
   Out of Scope (guardrail), Acceptance Criteria. Semua bisa diedit inline, dipindah antar kolom,
   ditambah, dihapus.
3. **Compile** (`/compile`) — output `SPEC.md` / `PLAN.md` / `Quick Prompt` yang di-generate
   dari scope. Copy, download, reset.

## Menjalankan

```bash
npm install
npm run dev
# buka http://localhost:3000
```

## Fitur utama

- **Voice Recording** — Web Speech API (Chrome/Edge), timer durasi, animasi waveform,
  dan textarea fallback bila mikrofon/ditolak.
- **Scope Canvas** — Must-Have beserta prioritas P1/P2 & status Draft/Approved,
  Out of Scope guardrail, Acceptance Criteria checklist. Interaksi penuh:
  add, delete, inline edit, pindah antar kolom.
- **Compile Output** — `SPEC.md` (terstruktur dengan guardrail), `PLAN.md` (step breakdown),
  `Quick Prompt` (instruksi ringkas untuk chat cepat). Tombol Copy Markdown dan
  Download `.md`.
- **localStorage** — progres auto-save setiap 30 detik, sesiRecent di sidebar, pulih setelah refresh.
- **Dark mode** — support light/dark otomatis dari sistem.

## Deploy

```bash
npm run build
# folder .next siap di-deploy ke Vercel/Netlify/etc (tanpa AI key)
```

## Lisensi

Open source — dirancang untuk demo hackathon dan proyek individu.
