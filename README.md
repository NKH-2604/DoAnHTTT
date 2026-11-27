# Hệ thống quản lý thời gian học tập cho sinh viên

Node.js + Express + MySQL. Đăng ký / đăng nhập thật, dữ liệu mỗi tài khoản lưu trong các bảng MySQL riêng.

## Cách chạy
1. Mở Laragon → **Start All**.
2. Mở Cmder, gõ từng dòng:
   ```
   cd F:\laragon\www\studymanage
   copy .env.example .env
   npm install
   npm start
   ```
   (`copy` và `npm install` chỉ cần chạy lần đầu)
3. Mở http://localhost:3000 (không mở qua `localhost/studymanage/public`).

Lần sau chỉ cần `cd F:\laragon\www\studymanage` rồi `npm start`. Muốn dừng: Ctrl + C.

Lần chạy đầu server tự tạo database `studymanage` và các bảng từ `schema.sql`. Dữ liệu cũ (nếu có bảng `user_data`) được tự chuyển sang bảng mới, bản gốc giữ ở `user_data_old`.

## Cơ sở dữ liệu (xem `schema.sql`)
| Bảng | Nội dung |
|---|---|
| `users` | Tài khoản (mật khẩu băm bcrypt) |
| `courses` | Môn học, tín chỉ, điểm |
| `exams` | Kỳ thi |
| `events` | Sự kiện trong lịch (lịch ôn tập gắn với `exams`) |
| `tasks` | Nhiệm vụ, hạn chót, mức ưu tiên |
| `notes` | Ghi chú nhanh |
| `documents` | Tài liệu học phần |
| `study_sessions` | Các phiên học (thống kê) |
| `activity_logs` | Lịch sử thao tác |
| `day_colors` | Màu từng ngày trong tuần |
| `settings` | Cài đặt (giao diện, mục tiêu tuần, nhắc nhở) |

Mọi bảng đều có khóa ngoại `user_id → users.id` (xóa tài khoản thì xóa luôn dữ liệu). `events.review_for → exams.id`.

## Các file chính
- `server.js`: máy chủ, đăng ký / đăng nhập, tạo bảng
- `store.js`: chuyển dữ liệu giữa giao diện và các bảng
- `schema.sql`: cấu trúc các bảng
- `public/StudyManage.html`, `public/styles.css`, `public/app.js`: giao diện
- `.env`: cấu hình MySQL (Laragon mặc định: root, mật khẩu trống)
