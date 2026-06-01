<div align="center">

# 🧹 clean-pnpm

**Scan a folder, find Node projects that aren't cleanly on pnpm, and fix them — automatically.**

Removes `node_modules`, reinstalls with **pnpm**, and deletes leftover `package-lock.json` / `yarn.lock` files. Cross-platform. One click to run.

[![CI](https://github.com/binh-dev-k2/clean-npm-tool/actions/workflows/ci.yml/badge.svg)](https://github.com/binh-dev-k2/clean-npm-tool/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/binh-dev-k2/clean-npm-tool?label=download)](https://github.com/binh-dev-k2/clean-npm-tool/releases/latest)
[![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-blue)](#-download--run)
[![License](https://img.shields.io/badge/license-MIT-green)](#-license)

[English](#english) · [Tiếng Việt](#tiếng-việt)

</div>

---

<a name="english"></a>

## 🇬🇧 English

### What it does

If you mix package managers across many projects, you end up with messy
`node_modules` and stray lock files. **clean-pnpm** walks a root folder you choose,
finds every Node project, and normalizes the ones that need it:

1. 🔍 **Scans** recursively from your root folder (never enters `node_modules`, finds nested projects).
2. 🧠 **Decides** which projects need fixing and shows you why.
3. ✅ **Confirms** with you before touching anything.
4. ⚙️ **Processes** each project one by one: delete `node_modules` → `pnpm install` → remove leftover locks.
5. 📊 **Summarizes** the results: done / failed / skipped.

A live panel shows a spinner, the current step, an elapsed timer, a progress bar,
and the real **pnpm** output streaming in — so you always know it's working.

### When is a project "fixed"?

A project is processed only when it **has `node_modules`** *and* matches at least
one enabled rule:

| Rule | Condition | Default |
| --- | --- | --- |
| Missing pnpm-lock | Has `node_modules` but no `pnpm-lock.yaml` | ✅ On |
| Has package-lock | Has `package-lock.json` (npm) — even if `pnpm-lock.yaml` exists | ✅ On |
| Has yarn.lock | Has `yarn.lock` (convert yarn → pnpm) | ⬜ Off |

Clean pnpm projects (have `node_modules` + `pnpm-lock.yaml`, no leftover locks)
are **skipped**. Folders without `node_modules` are **skipped**.

### ⚠️ Requirement

The tool runs **`pnpm install`**, so **pnpm must be installed** on your machine.
The downloaded binary bundles its own runtime (no Node.js needed), but it cannot
bundle your pnpm. If pnpm is missing, the tool tells you and exits.

> Install pnpm: https://pnpm.io/installation

### 📥 Download & run

Grab the latest binary for your platform from the
**[Releases page](https://github.com/binh-dev-k2/clean-npm-tool/releases/latest)**,
then double-click the matching launcher.

| Platform | Binary | One-click launcher |
| --- | --- | --- |
| Windows | `clean-pnpm-windows-x64.exe` | `run-windows.bat` |
| macOS (Apple Silicon) | `clean-pnpm-macos-arm64` | `run-macos.command` |
| macOS (Intel) | `clean-pnpm-macos-x64` | `run-macos.command` |
| Linux (x64) | `clean-pnpm-linux-x64` | `run-linux.sh` |
| Linux (arm64) | `clean-pnpm-linux-arm64` | `run-linux.sh` |

**How to run:**

- **Windows** — put `run-windows.bat` next to the `.exe`, double-click it. It
  requests Administrator rights (so it can delete locked `node_modules`), then asks
  for the folder to scan. Paste the path (drag-and-drop is blocked in elevated windows).
- **macOS** — put `run-macos.command` next to the binary, double-click in Finder.
  It clears the download quarantine and runs with `sudo`. (First time: right-click → Open.)
- **Linux** — `chmod +x run-linux.sh && ./run-linux.sh`. It runs with `sudo`.

Or run the binary directly with a folder argument:

```bash
./clean-pnpm-linux-x64 /path/to/your/projects
```

### 🎮 Usage flow

1. **Folder** — type or paste the root folder to scan (or pass it as an argument).
2. **Options** — toggle scan rules with <kbd>Space</kbd>, press <kbd>Enter</kbd>.
3. **Review** — see the table of projects that will be processed and why.
4. **Confirm** — press <kbd>y</kbd> to proceed, <kbd>n</kbd> to cancel.
5. **Watch** — live progress for each project.
6. **Summary** — done / failed / skipped, with failure reasons.

#### Options

- **Process projects missing `pnpm-lock.yaml`**
- **Process projects with `package-lock.json`**
- **Process projects with `yarn.lock`**
- **Delete leftover lock files** after install
- **Dry-run** — list what would happen, change nothing (great for a first look)

### 🛟 Failure handling

If `pnpm install` fails for a project, it's marked **failed**, its leftover lock
files are **kept**, and the tool **continues** to the next project. Because
`node_modules` was already removed, a failed project is left in a "node_modules
removed, install incomplete" state — the summary flags it so you can fix it by hand.

### 🧑‍💻 Build from source

Requires [Node.js](https://nodejs.org) ≥ 18 and [pnpm](https://pnpm.io).
[Bun](https://bun.sh) is only needed to compile native binaries.

```bash
pnpm install        # install dependencies
pnpm test           # run the test suite
pnpm build          # type-check + bundle to dist/clean-pnpm.mjs
pnpm start <folder> # run the bundle
pnpm compile        # build standalone binaries into ./release (needs Bun)
```

`pnpm build` produces a single self-contained `dist/clean-pnpm.mjs` (needs only
Node ≥ 18). `pnpm compile` turns that into native binaries for every platform.

### 🤖 Releases & CI

- **CI** runs tests and the build on every push and pull request.
- **Release** triggers when a `v*` tag is pushed: it builds binaries for all
  platforms, generates `SHA256SUMS.txt`, and publishes them to a GitHub Release.

```bash
git tag v1.0.0
git push origin v1.0.0   # → binaries appear on the Releases page automatically
```

### 📄 License

MIT.

---

<a name="tiếng-việt"></a>

## 🇻🇳 Tiếng Việt

### Tool này làm gì

Khi bạn dùng lẫn lộn nhiều trình quản lý gói giữa các dự án, `node_modules` và các
file lock bị lộn xộn. **clean-pnpm** quét một thư mục gốc bạn chỉ định, tìm mọi dự
án Node, và chuẩn hóa những dự án cần thiết:

1. 🔍 **Quét** đệ quy từ thư mục gốc (không chui vào `node_modules`, tìm cả dự án lồng nhau).
2. 🧠 **Phân tích** dự án nào cần xử lý và nêu rõ lý do.
3. ✅ **Xác nhận** với bạn trước khi đụng vào bất cứ thứ gì.
4. ⚙️ **Xử lý** từng dự án một: xóa `node_modules` → `pnpm install` → xóa lock thừa.
5. 📊 **Tổng kết**: xong / thất bại / bỏ qua.

Một bảng động hiển thị spinner xoay, bước đang chạy, đồng hồ đếm giây, thanh tiến
trình, và **log thật của pnpm** chạy lên theo thời gian thực — để bạn luôn biết nó
đang chạy chứ không bị treo.

### Khi nào một dự án bị "xử lý"?

Một dự án chỉ bị xử lý khi nó **có `node_modules`** *và* khớp ít nhất một quy tắc
đang bật:

| Quy tắc | Điều kiện | Mặc định |
| --- | --- | --- |
| Thiếu pnpm-lock | Có `node_modules` nhưng không có `pnpm-lock.yaml` | ✅ Bật |
| Có package-lock | Có `package-lock.json` (npm) — kể cả khi đã có `pnpm-lock.yaml` | ✅ Bật |
| Có yarn.lock | Có `yarn.lock` (chuyển yarn → pnpm) | ⬜ Tắt |

Dự án pnpm sạch (có `node_modules` + `pnpm-lock.yaml`, không có lock thừa) sẽ được
**bỏ qua**. Thư mục không có `node_modules` cũng **bỏ qua**.

### ⚠️ Yêu cầu

Tool chạy lệnh **`pnpm install`**, nên máy bạn **phải cài sẵn pnpm**. File tải về
đã nhúng sẵn runtime (không cần cài Node.js), nhưng không thể nhúng pnpm của bạn.
Nếu thiếu pnpm, tool sẽ báo lỗi rõ ràng và thoát.

> Cài pnpm: https://pnpm.io/installation

### 📥 Tải về & chạy

Tải file phù hợp với hệ điều hành của bạn từ
**[trang Releases](https://github.com/binh-dev-k2/clean-npm-tool/releases/latest)**,
rồi bấm đúp vào file launcher tương ứng.

| Hệ điều hành | File chạy | Launcher bấm-1-nút |
| --- | --- | --- |
| Windows | `clean-pnpm-windows-x64.exe` | `run-windows.bat` |
| macOS (Apple Silicon) | `clean-pnpm-macos-arm64` | `run-macos.command` |
| macOS (Intel) | `clean-pnpm-macos-x64` | `run-macos.command` |
| Linux (x64) | `clean-pnpm-linux-x64` | `run-linux.sh` |
| Linux (arm64) | `clean-pnpm-linux-arm64` | `run-linux.sh` |

**Cách chạy:**

- **Windows** — để `run-windows.bat` cạnh file `.exe`, bấm đúp. Nó tự xin quyền
  Administrator (để xóa được `node_modules` bị khóa), rồi hỏi thư mục cần quét. Hãy
  **dán** đường dẫn (cửa sổ quyền admin chặn kéo-thả).
- **macOS** — để `run-macos.command` cạnh file binary, bấm đúp trong Finder. Nó tự
  gỡ cách ly tải về và chạy bằng `sudo`. (Lần đầu: chuột phải → Open.)
- **Linux** — `chmod +x run-linux.sh && ./run-linux.sh`. Chạy bằng `sudo`.

Hoặc chạy trực tiếp binary kèm đường dẫn thư mục:

```bash
./clean-pnpm-linux-x64 /duong/dan/toi/du-an
```

### 🎮 Các bước sử dụng

1. **Thư mục** — gõ hoặc dán đường dẫn thư mục gốc (hoặc truyền qua tham số).
2. **Tùy chọn** — bật/tắt quy tắc quét bằng <kbd>Space</kbd>, bấm <kbd>Enter</kbd>.
3. **Xem lại** — bảng các dự án sẽ bị xử lý kèm lý do.
4. **Xác nhận** — bấm <kbd>y</kbd> để chạy, <kbd>n</kbd> để hủy.
5. **Theo dõi** — tiến trình trực tiếp cho từng dự án.
6. **Tổng kết** — xong / thất bại / bỏ qua, kèm lý do thất bại.

#### Các tùy chọn

- **Xử lý dự án thiếu `pnpm-lock.yaml`**
- **Xử lý dự án có `package-lock.json`**
- **Xử lý dự án có `yarn.lock`**
- **Xóa các file lock thừa** sau khi cài
- **Dry-run** — chỉ liệt kê, không thay đổi gì (rất hợp để xem trước)

### 🛟 Xử lý khi lỗi

Nếu `pnpm install` lỗi ở một dự án, dự án đó bị đánh dấu **thất bại**, các file lock
thừa được **giữ nguyên**, và tool **chạy tiếp** dự án kế tiếp. Vì `node_modules` đã
bị xóa trước đó, dự án lỗi sẽ ở trạng thái "đã xóa node_modules, cài chưa xong" —
bảng tổng kết sẽ ghi rõ để bạn xử lý tay.

### 🧑‍💻 Build từ mã nguồn

Cần [Node.js](https://nodejs.org) ≥ 18 và [pnpm](https://pnpm.io).
[Bun](https://bun.sh) chỉ cần khi muốn đóng gói ra binary.

```bash
pnpm install        # cài dependencies
pnpm test           # chạy bộ test
pnpm build          # type-check + gom thành dist/clean-pnpm.mjs
pnpm start <folder> # chạy bản bundle
pnpm compile        # đóng gói binary vào ./release (cần Bun)
```

`pnpm build` tạo ra một file độc lập `dist/clean-pnpm.mjs` (chỉ cần Node ≥ 18).
`pnpm compile` biến file đó thành binary cho mọi nền tảng.

### 🤖 Phát hành & CI

- **CI** chạy test và build ở mỗi lần push hoặc pull request.
- **Release** kích hoạt khi push một tag dạng `v*`: tự build binary cho mọi nền
  tảng, tạo `SHA256SUMS.txt`, và đăng lên GitHub Release.

```bash
git tag v1.0.0
git push origin v1.0.0   # → binary tự xuất hiện trên trang Releases
```

### 📄 Giấy phép

MIT.
