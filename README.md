# bun-ss

Boilerplate [Bun](https://bun.com) dengan clean architecture, digunakan sebagai skeleton proyek baru.

## Menjalankan

```bash
bun install
bun run start
```

Output:

```
Hello, World!
```

## Perintah

| Perintah            | Fungsi                |
| ------------------- | --------------------- |
| `bun run start`     | Menjalankan aplikasi  |
| `bun run test`      | Menjalankan test      |
| `bun run typecheck` | Memeriksa tipe        |
| `bun lint`          | Mencari masalah kode  |
| `bun fmt`           | Merapikan format kode |

## Struktur

```
index.ts                  Composition root: merakit semua layer
src/
  domain/                 Aturan bisnis, tanpa dependensi ke layer lain
    greeting.ts
  application/            Use case dan port (interface)
    greet.ts
    greet.test.ts
  infrastructure/         Adapter: implementasi port
    console-output.ts
```

Dependensi hanya mengarah ke dalam: `infrastructure` → `application` → `domain`.

## Mengganti output

1. Buat adapter baru di `src/infrastructure/` yang mengimplementasikan `GreetingOutput` dari `src/application/greet.ts`.
2. Ganti `consoleOutput` di `index.ts` dengan adapter tersebut.

Layer `domain` dan `application` tidak perlu diubah.
